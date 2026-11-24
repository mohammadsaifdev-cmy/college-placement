import http from 'http';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import app from '../app.js';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import StudentProfile from '../models/StudentProfile.js';

dotenv.config();

const TEST_PORT = 5002;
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

  return {
    status: response.status,
    headers: response.headers,
    data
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
  console.log('🚀 Running PlaceMate Phase 3 Student Profile Test Suite');
  console.log('======================================================\n');

  try {
    await connectDB();

    // Start HTTP test server
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(TEST_PORT, resolve));
    console.log(`📡 Profile test server running on port ${TEST_PORT}\n`);

    // Clean up test data
    await User.deleteMany({ email: /test_profile_.*@placemate\.edu/i });
    await StudentProfile.deleteMany({});

    // Register Student 1
    const regRes1 = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Alex Profile Tester',
        email: 'test_profile_student1@placemate.edu',
        password: 'Password123!',
        role: 'student'
      })
    });
    const student1Token = regRes1.data?.token;

    // Register Student 2
    const regRes2 = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Bob Profile Tester',
        email: 'test_profile_student2@placemate.edu',
        password: 'Password123!',
        role: 'student'
      })
    });
    const student2Token = regRes2.data?.token;

    // Register Recruiter
    const regRecruiter = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Recruiter Tester',
        email: 'test_profile_recruiter@placemate.edu',
        password: 'Password123!',
        role: 'recruiter'
      })
    });
    const recruiterToken = regRecruiter.data?.token;

    // 1. Creating a student profile
    console.log('--- 1. Creating a Student Profile ---');
    const initialProfileData = {
      phoneNumber: '+1-555-0199',
      collegeName: 'Apex Institute of Technology',
      degree: 'B.Tech',
      branch: 'CSE',
      graduationYear: 2026,
      cgpa: 8.75,
      tenthPercentage: 91.5,
      twelfthPercentage: 88.0,
      activeBacklogs: 0,
      totalBacklogs: 0,
      skills: ['JavaScript', 'React', 'Node.js', 'MongoDB'],
      projects: [
        {
          title: 'Campus Portal',
          description: 'A full-stack placement tracking system',
          techStack: ['React', 'Node.js'],
          githubUrl: 'https://github.com/example/campus-portal'
        }
      ],
      githubUrl: 'https://github.com/alextester',
      linkedinUrl: 'https://linkedin.com/in/alextester'
    };

    const res1 = await request('/students/profile', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify(initialProfileData)
    });

    assert(
      res1.status === 200 &&
        res1.data?.profile?.branch === 'CSE' &&
        res1.data?.profile?.cgpa === 8.75 &&
        res1.data?.profile?.academicVerificationStatus === 'unverified',
      '1. Creating a student profile returns 200 with saved academic data & unverified status',
      JSON.stringify(res1.data)
    );

    // 2. Updating a student profile
    console.log('\n--- 2. Updating a Student Profile ---');
    const updateRes = await request('/students/profile', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({
        cgpa: 9.1,
        skills: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'Docker', 'AWS']
      })
    });

    assert(
      updateRes.status === 200 &&
        updateRes.data?.profile?.cgpa === 9.1 &&
        updateRes.data?.profile?.skills?.length === 6,
      '2. Updating a student profile updates fields safely',
      JSON.stringify(updateRes.data)
    );

    // 3. Loading an existing profile
    console.log('\n--- 3. Loading an Existing Profile ---');
    const getRes = await request('/students/profile', {
      headers: { Authorization: `Bearer ${student1Token}` }
    });

    assert(
      getRes.status === 200 &&
        getRes.data?.profile?.collegeName === 'Apex Institute of Technology' &&
        getRes.data?.profile?.user?.name === 'Alex Profile Tester',
      '3. Loading an existing profile returns populated user info and profile data',
      JSON.stringify(getRes.data)
    );

    // 4. Rejecting unauthenticated requests
    console.log('\n--- 4. Rejecting Unauthenticated Requests ---');
    const unauthGet = await request('/students/profile');
    const unauthPut = await request('/students/profile', {
      method: 'PUT',
      body: JSON.stringify({ cgpa: 7.5 })
    });

    assert(
      unauthGet.status === 401 && unauthPut.status === 401,
      '4. Unauthenticated requests to student profile endpoints return 401',
      `Get: ${unauthGet.status}, Put: ${unauthPut.status}`
    );

    // 5. Rejecting recruiter access to student-only APIs
    console.log('\n--- 5. Rejecting Recruiter Access ---');
    const recruiterGet = await request('/students/profile', {
      headers: { Authorization: `Bearer ${recruiterToken}` }
    });

    assert(
      recruiterGet.status === 403,
      '5. Recruiter is denied access to student profile endpoints (403 Forbidden)',
      `Status: ${recruiterGet.status}`
    );

    // 6. Preventing access to another student's profile
    console.log('\n--- 6. Profile Isolation (Student 2 cannot see Student 1) ---');
    const student2Get = await request('/students/profile', {
      headers: { Authorization: `Bearer ${student2Token}` }
    });

    // Student 2 has not created a profile yet -> profile should be null
    assert(
      student2Get.status === 200 && student2Get.data?.profile === null,
      '6. Student 2 only accesses their own profile (which is null initially), not Student 1 profile',
      JSON.stringify(student2Get.data)
    );

    // 7. Validating CGPA and percentage ranges
    console.log('\n--- 7. Validating Range Boundaries ---');
    const invalidCgpa = await request('/students/profile', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({ cgpa: 11.5 })
    });

    const invalidPercentage = await request('/students/profile', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({ tenthPercentage: 105.0 })
    });

    const negativeBacklogs = await request('/students/profile', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({ activeBacklogs: -2 })
    });

    assert(
      invalidCgpa.status === 400 &&
        invalidPercentage.status === 400 &&
        negativeBacklogs.status === 400,
      '7. Out-of-range academic values (CGPA > 10, % > 100, backlogs < 0) return 400 Bad Request',
      `CGPA: ${invalidCgpa.status}, %: ${invalidPercentage.status}, Backlogs: ${negativeBacklogs.status}`
    );

    // 8. Rejecting attempts to modify verification status
    console.log('\n--- 8. Security: Verification Status Tamper Resistance ---');
    const tamperRes = await request('/students/profile', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({
        academicVerificationStatus: 'verified' // Attempt exploit
      })
    });

    assert(
      tamperRes.status === 200 &&
        tamperRes.data?.profile?.academicVerificationStatus === 'unverified',
      '8. Student cannot mark themselves verified; academicVerificationStatus stays "unverified"',
      JSON.stringify(tamperRes.data?.profile?.academicVerificationStatus)
    );

    // 9. Handling missing optional information
    console.log('\n--- 9. Handling Missing Optional Information ---');
    const minimalStudent = await request('/students/profile', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${student2Token}` },
      body: JSON.stringify({
        phoneNumber: '+1-555-0100',
        collegeName: 'Tech College',
        degree: 'B.Tech',
        branch: 'IT',
        graduationYear: 2025,
        cgpa: 8.0,
        tenthPercentage: 85.0,
        twelfthPercentage: 82.0,
        skills: ['Python']
        // No projects, no internships, no certifications, no links
      })
    });

    assert(
      minimalStudent.status === 200 &&
        Array.isArray(minimalStudent.data?.profile?.projects) &&
        minimalStudent.data?.profile?.projects.length === 0,
      '9. Missing optional sections (projects, internships, certifications) saved cleanly as empty arrays',
      JSON.stringify(minimalStudent.data)
    );

    // 10. Calculating profile completion correctly
    console.log('\n--- 10. Calculating Profile Completion Correctly ---');
    const completionRes = await request('/students/profile/completion', {
      headers: { Authorization: `Bearer ${student1Token}` }
    });

    const completion = completionRes.data?.completion;
    assert(
      completionRes.status === 200 &&
        typeof completion?.percentage === 'number' &&
        completion?.percentage >= 70 &&
        completion?.completedSections?.includes('Personal Information') &&
        completion?.completedSections?.includes('Academic Details'),
      '10. Profile completion calculated accurately with breakdown and percentage',
      JSON.stringify(completion)
    );

    // Summary
    console.log('\n======================================================');
    const totalTests = results.length;
    const passedTests = results.filter((r) => r.passed).length;
    const failedTests = totalTests - passedTests;
    console.log(`📊 Profile Test Summary: ${passedTests}/${totalTests} Passed (${failedTests} Failed)`);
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
