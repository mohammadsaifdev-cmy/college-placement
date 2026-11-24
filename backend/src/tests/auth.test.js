import http from 'http';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import app from '../app.js';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';

dotenv.config();

const TEST_PORT = 5001;
const BASE_URL = `http://localhost:${TEST_PORT}/api`;

let server;

// Helper to make requests
const request = async (path, options = {}) => {
  const url = `${BASE_URL}${path}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  const response = await fetch(url, {
    ...options,
    headers
  });

  let data;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  // Extract set-cookie header if present
  const setCookie = response.headers.get('set-cookie');

  return {
    status: response.status,
    headers: response.headers,
    data,
    setCookie
  };
};

// Test results tracker
const results = [];
const assert = (condition, testName, details = '') => {
  if (condition) {
    console.log(`  ✅ PASS: ${testName}`);
    results.push({ name: testName, passed: true });
  } else {
    console.error(`  ❌ FAIL: ${testName}`);
    if (details) console.error(`     Details: ${details}`);
    results.push({ name: testName, passed: false, details });
  }
};

const runTests = async () => {
  console.log('\n======================================================');
  console.log('🚀 Running PlaceMate Phase 2 Automated Auth Test Suite');
  console.log('======================================================\n');

  try {
    await connectDB();

    // Start HTTP test server
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(TEST_PORT, resolve));
    console.log(`📡 Test server running on port ${TEST_PORT}\n`);

    // Clean up any previous test accounts
    await User.deleteMany({ email: /test_.*@placemate\.edu/i });

    // Test Data
    const studentUser = {
      name: 'Test Student',
      email: 'test_student_auth@placemate.edu',
      password: 'StudentPassword123!',
      role: 'student'
    };

    const recruiterUser = {
      name: 'Test Recruiter',
      email: 'test_recruiter_auth@placemate.edu',
      password: 'RecruiterPassword123!',
      role: 'recruiter'
    };

    let studentToken = '';
    let recruiterToken = '';
    let studentCookie = '';

    // 1. Successful student registration
    console.log('--- 1. Student Registration ---');
    const res1 = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(studentUser)
    });
    assert(
      res1.status === 201 && res1.data?.user?.role === 'student' && !res1.data?.user?.passwordHash,
      '1. Successful student registration returns 201 with role "student" and no passwordHash',
      JSON.stringify(res1.data)
    );
    studentToken = res1.data?.token;
    studentCookie = res1.setCookie || '';

    // 2. Successful recruiter registration
    console.log('\n--- 2. Recruiter Registration ---');
    const res2 = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(recruiterUser)
    });
    assert(
      res2.status === 201 && res2.data?.user?.role === 'recruiter' && !res2.data?.user?.passwordHash,
      '2. Successful recruiter registration returns 201 with role "recruiter" and no passwordHash',
      JSON.stringify(res2.data)
    );
    recruiterToken = res2.data?.token;

    // 3. Rejection of public admin registration
    console.log('\n--- 3. Public Admin Registration Rejection ---');
    const res3 = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Evil Admin Attempt',
        email: 'test_admin_exploit@placemate.edu',
        password: 'AdminPassword123!',
        role: 'admin'
      })
    });
    assert(
      res3.status === 403,
      '3. Rejection of public admin registration returns 403 Forbidden',
      `Got status ${res3.status}`
    );

    // 4. Duplicate email registration
    console.log('\n--- 4. Duplicate Email Registration ---');
    const res4 = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(studentUser)
    });
    assert(
      res4.status === 409,
      '4. Duplicate email registration returns 409 Conflict',
      `Got status ${res4.status}`
    );

    // 5. Successful login
    console.log('\n--- 5. Successful Login ---');
    const res5 = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: studentUser.email,
        password: studentUser.password
      })
    });
    assert(
      res5.status === 200 && res5.data?.user?.email === studentUser.email && !res5.data?.user?.passwordHash,
      '5. Successful login returns 200 with user profile and token',
      JSON.stringify(res5.data)
    );
    studentToken = res5.data?.token || studentToken;

    // 6. Incorrect password
    console.log('\n--- 6. Incorrect Password ---');
    const res6 = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: studentUser.email,
        password: 'WrongPassword999!'
      })
    });
    assert(
      res6.status === 401 && res6.data?.message?.includes('Invalid email or password'),
      '6. Incorrect password returns 401 without revealing whether email exists',
      JSON.stringify(res6.data)
    );

    // 7. Missing token on protected route
    console.log('\n--- 7. Missing Token ---');
    const res7 = await request('/auth/me');
    assert(
      res7.status === 401,
      '7. Missing token returns 401 Unauthorized',
      `Got status ${res7.status}`
    );

    // 8. Invalid or expired token
    console.log('\n--- 8. Invalid or Expired Token ---');
    const res8 = await request('/auth/me', {
      headers: { Authorization: 'Bearer this.is.an.invalid.token' }
    });
    assert(
      res8.status === 401,
      '8. Invalid token returns 401 Unauthorized',
      `Got status ${res8.status}`
    );

    // 9. Student access to student-only routes
    console.log('\n--- 9. Student Access to Student Route ---');
    const res9 = await request('/test/student-only', {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assert(
      res9.status === 200 && res9.data?.role === 'student',
      '9. Student can access student-only route (200 OK)',
      JSON.stringify(res9.data)
    );

    // 10. Student denial on recruiter-only routes
    console.log('\n--- 10. Student Denial on Recruiter Route ---');
    const res10 = await request('/test/recruiter-only', {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assert(
      res10.status === 403,
      '10. Student is denied access to recruiter-only route (403 Forbidden)',
      `Got status ${res10.status}`
    );

    // 11. Recruiter denial on admin-only routes
    console.log('\n--- 11. Recruiter Denial on Admin Route ---');
    const res11 = await request('/test/admin-only', {
      headers: { Authorization: `Bearer ${recruiterToken}` }
    });
    assert(
      res11.status === 403,
      '11. Recruiter is denied access to admin-only route (403 Forbidden)',
      `Got status ${res11.status}`
    );

    // 12. Inactive account rejection
    console.log('\n--- 12. Inactive Account Rejection ---');
    // Deactivate student account directly in DB
    await User.updateOne({ email: studentUser.email }, { isActive: false });

    // Try logging in with deactivated account
    const res12Login = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: studentUser.email,
        password: studentUser.password
      })
    });

    // Try accessing protected route with deactivated account token
    const res12Access = await request('/auth/me', {
      headers: { Authorization: `Bearer ${studentToken}` }
    });

    assert(
      res12Login.status === 403 && res12Access.status === 403,
      '12. Inactive account is rejected on login and on token authentication (403 Forbidden)',
      `Login: ${res12Login.status}, Access: ${res12Access.status}`
    );

    // Reactivate for logout test
    await User.updateOne({ email: studentUser.email }, { isActive: true });

    // 13. Logout and subsequent authentication behavior
    console.log('\n--- 13. Logout & Cookie Cleared ---');
    // Login to get fresh cookie
    const freshLogin = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: studentUser.email,
        password: studentUser.password
      })
    });
    const freshCookie = freshLogin.setCookie;
    const cookieHeaderVal = freshCookie ? freshCookie.split(';')[0] : '';

    // Verify /auth/me works with cookie
    const resPreLogout = await request('/auth/me', {
      headers: { Cookie: cookieHeaderVal }
    });

    // Call logout endpoint
    const resLogout = await request('/auth/logout', {
      method: 'POST',
      headers: { Cookie: cookieHeaderVal }
    });

    // Verify clear-cookie was sent
    const clearedCookie = resLogout.setCookie || '';
    const isCookieCleared = clearedCookie.includes('token=;') || clearedCookie.includes('Max-Age=0') || clearedCookie.includes('Expires=');

    // Attempting access with no cookie or cleared cookie fails
    const resPostLogout = await request('/auth/me');

    assert(
      resPreLogout.status === 200 && resLogout.status === 200 && isCookieCleared && resPostLogout.status === 401,
      '13. Logout clears the authentication cookie and subsequent requests fail with 401',
      `Pre: ${resPreLogout.status}, Logout: ${resLogout.status}, Post: ${resPostLogout.status}, Cleared: ${isCookieCleared}`
    );

    // Summary
    console.log('\n======================================================');
    const totalTests = results.length;
    const passedTests = results.filter((r) => r.passed).length;
    const failedTests = totalTests - passedTests;
    console.log(`📊 Test Summary: ${passedTests}/${totalTests} Passed (${failedTests} Failed)`);
    console.log('======================================================\n');

    if (failedTests > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (err) {
    console.error('Fatal test error:', err);
    process.exit(1);
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.connection.close();
  }
};

runTests();
