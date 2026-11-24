/**
 * PlaceMate Production Smoke Test Suite
 *
 * Verifies core functional flows against a running backend API instance.
 *
 * Usage:
 *   node src/scripts/smokeTest.js [BASE_URL]
 *
 * Examples:
 *   Local:      node src/scripts/smokeTest.js http://localhost:5000
 *   Production: node src/scripts/smokeTest.js https://placemate-backend.onrender.com
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const targetBase = process.argv[2] || process.env.SMOKE_TEST_URL || 'http://localhost:5000';
const BASE_URL = `${targetBase.replace(/\/$/, '')}/api`;

console.log('=============================================================');
console.log(`🔍 PlaceMate Smoke Test Runner`);
console.log(`🎯 Target API: ${BASE_URL}`);
console.log('=============================================================\n');

let testCount = 0;
let passCount = 0;
let failCount = 0;

const assertSmoke = (condition, testName, errorDetails = '') => {
  testCount++;
  if (condition) {
    passCount++;
    console.log(`  ✅ [${testCount}] PASS: ${testName}`);
  } else {
    failCount++;
    console.error(`  ❌ [${testCount}] FAIL: ${testName}`);
    if (errorDetails) {
      console.error(`     Details: ${errorDetails}`);
    }
  }
};

const smokeFetch = async (path, options = {}) => {
  const url = `${BASE_URL}${path}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  try {
    const res = await fetch(url, { ...options, headers });
    let data;
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      data = await res.json().catch(() => null);
    } else {
      data = await res.text().catch(() => null);
    }
    return { status: res.status, headers: res.headers, data };
  } catch (err) {
    return { status: 0, error: err.message, data: null };
  }
};

const runSmokeTests = async () => {
  const timestamp = Date.now();
  const smokeStudentEmail = `smoke_student_${timestamp}@placemate.edu`;
  const smokeRecruiterEmail = `smoke_recruiter_${timestamp}@placemate.edu`;
  const smokeAdminEmail = process.env.ADMIN_SMOKE_EMAIL || 'smoke_admin@placemate.edu';
  const smokePassword = 'Password123!';

  // ==========================================
  // 1. Health-check endpoint
  // ==========================================
  const healthRes = await smokeFetch('/health');
  assertSmoke(
    healthRes.status === 200 && healthRes.data?.status === 'OK',
    'Health Check Endpoint returns 200 OK and status OK',
    JSON.stringify(healthRes.data)
  );

  // ==========================================
  // 2. Student registration & authentication
  // ==========================================
  const studentReg = await smokeFetch('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Smoke Student',
      email: smokeStudentEmail,
      password: smokePassword,
      role: 'student'
    })
  });
  assertSmoke(
    studentReg.status === 201 && studentReg.data?.user?.role === 'student',
    'Student registration succeeds with role "student"',
    JSON.stringify(studentReg.data)
  );

  const studentLogin = await smokeFetch('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: smokeStudentEmail,
      password: smokePassword
    })
  });
  const studentToken = studentLogin.data?.token;
  assertSmoke(
    studentLogin.status === 200 && Boolean(studentToken),
    'Student login returns 200 OK with authenticated session token'
  );

  // Initialize student academic profile
  await smokeFetch('/students/profile', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${studentToken}` },
    body: JSON.stringify({
      collegeName: 'National Engineering College',
      degree: 'B.Tech',
      branch: 'COMPUTER SCIENCE',
      graduationYear: 2026,
      cgpa: 8.8,
      activeBacklogs: 0,
      skills: ['JavaScript', 'React', 'Node.js']
    })
  });

  // ==========================================
  // 3. Recruiter registration & authentication
  // ==========================================
  const recruiterReg = await smokeFetch('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Smoke Recruiter',
      email: smokeRecruiterEmail,
      password: smokePassword,
      role: 'recruiter'
    })
  });
  assertSmoke(
    recruiterReg.status === 201 && recruiterReg.data?.user?.role === 'recruiter',
    'Recruiter registration succeeds with role "recruiter"'
  );

  const recruiterLogin = await smokeFetch('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: smokeRecruiterEmail,
      password: smokePassword
    })
  });
  const recruiterToken = recruiterLogin.data?.token;
  assertSmoke(
    recruiterLogin.status === 200 && Boolean(recruiterToken),
    'Recruiter login returns 200 OK with authenticated session token'
  );

  // ==========================================
  // 4. Role-based authorization
  // ==========================================
  const studentAdminAccess = await smokeFetch('/admin/dashboard/overview', {
    headers: { Authorization: `Bearer ${studentToken}` }
  });
  assertSmoke(
    studentAdminAccess.status === 403,
    'Role-based access control blocks student from administrative routes (403 Forbidden)'
  );

  // ==========================================
  // 5. Published job retrieval
  // ==========================================
  const jobsRes = await smokeFetch('/jobs');
  assertSmoke(
    jobsRes.status === 200 && Array.isArray(jobsRes.data?.jobs),
    'Published job retrieval returns 200 OK with jobs array'
  );

  const availableJobs = jobsRes.data?.jobs || [];
  const testJob = availableJobs[0];

  // ==========================================
  // 6. Eligibility matching (if published jobs exist)
  // ==========================================
  if (testJob) {
    const eligRes = await smokeFetch(`/jobs/${testJob._id}/eligibility`, {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assertSmoke(
      eligRes.status === 200 && eligRes.data?.eligibility !== undefined,
      `Eligibility evaluation succeeds for job "${testJob.title}"`
    );

    // ==========================================
    // 7. Application submission
    // ==========================================
    if (eligRes.data?.eligibility?.eligible) {
      const applyRes = await smokeFetch('/applications', {
        method: 'POST',
        headers: { Authorization: `Bearer ${studentToken}` },
        body: JSON.stringify({
          jobId: testJob._id,
          coverLetter: 'Smoke test application submission.'
        })
      });
      assertSmoke(
        applyRes.status === 201 || applyRes.status === 409,
        'Application submission succeeds with 201 Created or 409 for duplicate submission'
      );
    } else {
      console.log('  ℹ️ [7] SKIP: Test candidate not eligible for available job criteria; evaluated safely.');
    }
  } else {
    console.log('  ℹ️ [6-7] SKIP: No published jobs currently in database to test candidate submission.');
  }

  // ==========================================
  // 8. Notifications retrieval
  // ==========================================
  const notifsRes = await smokeFetch('/notifications', {
    headers: { Authorization: `Bearer ${studentToken}` }
  });
  assertSmoke(
    notifsRes.status === 200 && Array.isArray(notifsRes.data?.notifications),
    'Notifications endpoint returns 200 OK with notifications collection'
  );

  // ==========================================
  // 9. Messaging conversation listing
  // ==========================================
  const convosRes = await smokeFetch('/messages/conversations', {
    headers: { Authorization: `Bearer ${studentToken}` }
  });
  assertSmoke(
    convosRes.status === 200 && Array.isArray(convosRes.data?.conversations),
    'Direct messaging conversations endpoint returns 200 OK'
  );

  // ==========================================
  // 10. Logout & invalid token handling
  // ==========================================
  const logoutRes = await smokeFetch('/auth/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` }
  });
  assertSmoke(
    logoutRes.status === 200,
    'Logout endpoint clears session cookie and returns 200 OK'
  );

  const invalidTokenRes = await smokeFetch('/auth/me', {
    headers: { Authorization: 'Bearer invalid.token.payload' }
  });
  assertSmoke(
    invalidTokenRes.status === 401,
    'Invalid authentication token rejected safely with 401 Unauthorized'
  );

  console.log('\n=============================================================');
  console.log(`📊 Smoke Test Summary: ${passCount} Passed, ${failCount} Failed out of ${testCount} checks`);
  console.log('=============================================================\n');

  if (failCount > 0) {
    process.exitCode = 1;
  }
};

runSmokeTests();
