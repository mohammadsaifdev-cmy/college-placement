import http from 'http';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import app from '../app.js';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import StudentProfile from '../models/StudentProfile.js';
import RecruiterProfile from '../models/RecruiterProfile.js';
import Company from '../models/Company.js';
import Job from '../models/Job.js';
import { signToken } from '../utils/token.js';

dotenv.config();

const TEST_PORT = 5005;
const BASE_URL = `http://localhost:${TEST_PORT}/api`;

let server;

// Helper to make fetch requests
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

// Results tracker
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
  console.log('\n=============================================================');
  console.log('🚀 Running PlaceMate Phase 6 Eligibility & Matching Test Suite');
  console.log('=============================================================\n');

  try {
    await connectDB();

    // Start HTTP test server
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(TEST_PORT, resolve));
    console.log(`📡 Eligibility test server running on port ${TEST_PORT}\n`);

    // Clean up test data for phase 6
    await User.deleteMany({ email: /test_phase6_.*@placemate\.edu/i });
    await Company.deleteMany({ companyName: /Phase6/i });
    await Job.deleteMany({ title: /Phase6/i });

    // 1. Setup Recruiter and Verified Company
    const recruiterUser = await User.create({
      name: 'Phase6 Recruiter',
      email: 'test_phase6_recruiter@placemate.edu',
      passwordHash: '$2a$12$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH',
      role: 'recruiter',
      isActive: true
    });
    const recruiterToken = signToken({ userId: recruiterUser._id.toString(), role: 'recruiter' });

    const company = await Company.create({
      companyName: 'Phase6 Tech Global',
      website: 'https://techglobal.example.com',
      industry: 'Software',
      description: 'Enterprise cloud systems and AI solutions.',
      location: 'Bangalore, IN',
      companySize: '501-1000',
      createdBy: recruiterUser._id,
      recruiters: [recruiterUser._id],
      verificationStatus: 'verified'
    });
    await RecruiterProfile.create({
      user: recruiterUser._id,
      company: company._id,
      designation: 'Staff Recruiter'
    });

    // 2. Setup Student Users
    // Student 1: Perfect candidate (all criteria satisfied)
    const student1User = await User.create({
      name: 'Phase6 Perfect Student',
      email: 'test_phase6_s1@placemate.edu',
      passwordHash: '$2a$12$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH',
      role: 'student',
      isActive: true
    });
    const student1Token = signToken({ userId: student1User._id.toString(), role: 'student' });

    const student1Profile = await StudentProfile.create({
      user: student1User._id,
      collegeName: 'National Institute of Technology',
      degree: 'B.Tech',
      branch: 'CSE',
      graduationYear: 2026,
      cgpa: 8.5,
      tenthPercentage: 88,
      twelfthPercentage: 86,
      activeBacklogs: 0,
      totalBacklogs: 0,
      skills: ['React', 'Node.js', 'MongoDB'],
      academicVerificationStatus: 'unverified'
    });

    // Student 2: Incomplete profile (missing CGPA and 12th %)
    const student2User = await User.create({
      name: 'Phase6 Incomplete Student',
      email: 'test_phase6_s2@placemate.edu',
      passwordHash: '$2a$12$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH',
      role: 'student',
      isActive: true
    });
    const student2Token = signToken({ userId: student2User._id.toString(), role: 'student' });

    await StudentProfile.create({
      user: student2User._id,
      collegeName: 'National Institute of Technology',
      degree: 'B.Tech',
      branch: 'IT',
      graduationYear: 2026,
      // cgpa missing
      tenthPercentage: 80,
      // twelfthPercentage missing
      activeBacklogs: 0,
      academicVerificationStatus: 'unverified'
    });

    // Student 3: No profile created yet
    const student3User = await User.create({
      name: 'Phase6 NoProfile Student',
      email: 'test_phase6_s3@placemate.edu',
      passwordHash: '$2a$12$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH',
      role: 'student',
      isActive: true
    });
    const student3Token = signToken({ userId: student3User._id.toString(), role: 'student' });

    // Admin user
    const adminUser = await User.create({
      name: 'Phase6 Admin',
      email: 'test_phase6_admin@placemate.edu',
      passwordHash: '$2a$12$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH',
      role: 'admin',
      isActive: true
    });
    const adminToken = signToken({ userId: adminUser._id.toString(), role: 'admin' });

    // Future deadline helper
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 30);

    // 3. Setup Test Jobs
    // Job 1: Standard comprehensive criteria
    const job1 = await Job.create({
      company: company._id,
      createdBy: recruiterUser._id,
      title: 'Phase6 Standard Graduate Engineer',
      description: 'Seeking software developers who meet rigorous campus academic standards.',
      location: 'Bangalore, IN',
      jobType: 'full-time',
      workMode: 'onsite',
      applicationDeadline: futureDate,
      openings: 10,
      status: 'published',
      eligibilityCriteria: {
        minCgpa: 7.5,
        eligibleBranches: ['CSE', 'IT'],
        maxBacklogs: 1,
        minTenthPercentage: 70,
        minTwelfthPercentage: 70,
        eligibleGraduationYears: [2026, 2027]
      }
    });

    // Job 2: No configured academic criteria
    const job2 = await Job.create({
      company: company._id,
      createdBy: recruiterUser._id,
      title: 'Phase6 Open Associate Position',
      description: 'Open to all candidates from any department or academic background.',
      location: 'Remote',
      jobType: 'full-time',
      workMode: 'remote',
      applicationDeadline: futureDate,
      openings: 5,
      status: 'published',
      eligibilityCriteria: {
        minCgpa: 0,
        eligibleBranches: [],
        maxBacklogs: null,
        minTenthPercentage: 0,
        minTwelfthPercentage: 0,
        eligibleGraduationYears: []
      }
    });

    // Job 3: Draft job
    const draftJob = await Job.create({
      company: company._id,
      createdBy: recruiterUser._id,
      title: 'Phase6 Draft Tech Role',
      description: 'Draft role not yet reviewed.',
      location: 'Bangalore, IN',
      applicationDeadline: futureDate,
      openings: 2,
      status: 'draft',
      eligibilityCriteria: { minCgpa: 6.0 }
    });

    // Job 4: Rejected job
    const rejectedJob = await Job.create({
      company: company._id,
      createdBy: recruiterUser._id,
      title: 'Phase6 Rejected Job Posting',
      description: 'Role rejected by placement faculty.',
      location: 'Bangalore, IN',
      applicationDeadline: futureDate,
      openings: 1,
      status: 'rejected',
      rejectionReason: 'Vague responsibilities.'
    });

    // Job 5: Expired job
    const expiredJob = await Job.create({
      company: company._id,
      createdBy: recruiterUser._id,
      title: 'Phase6 Expired Placement Opening',
      description: 'Applications closed in the past.',
      location: 'Bangalore, IN',
      applicationDeadline: new Date('2024-01-01'),
      openings: 1,
      status: 'published'
    });

    // --- TEST 1: Student meets all configured criteria ---
    console.log('--- 1. Student Meets All Configured Criteria ---');
    const res1 = await request(`/jobs/${job1._id}/eligibility`, {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    assert(
      res1.status === 200 &&
        res1.data?.eligibility?.eligible === true &&
        res1.data?.eligibility?.status === 'eligible' &&
        res1.data?.eligibility?.checks?.every((c) => c.passed),
      '1. Student meets all configured criteria (eligible: true, status: eligible)',
      JSON.stringify(res1.data?.eligibility)
    );

    // --- TEST 2: CGPA below the minimum ---
    console.log('\n--- 2. CGPA Below the Minimum ---');
    await StudentProfile.findByIdAndUpdate(student1Profile._id, { cgpa: 7.0 }); // Required: 7.5
    const res2 = await request(`/jobs/${job1._id}/eligibility`, {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    const cgpaCheck2 = res2.data?.eligibility?.checks?.find((c) => c.criterion === 'minCgpa');
    assert(
      res2.status === 200 &&
        res2.data?.eligibility?.eligible === false &&
        res2.data?.eligibility?.status === 'not_eligible' &&
        cgpaCheck2?.passed === false &&
        cgpaCheck2?.actual === 7.0,
      '2. CGPA below minimum returns eligible: false and failed criterion check',
      JSON.stringify(cgpaCheck2)
    );

    // --- TEST 3: CGPA exactly equals the minimum ---
    console.log('\n--- 3. CGPA Exactly Equals Minimum ---');
    await StudentProfile.findByIdAndUpdate(student1Profile._id, { cgpa: 7.5 }); // Required: 7.5
    const res3 = await request(`/jobs/${job1._id}/eligibility`, {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    const cgpaCheck3 = res3.data?.eligibility?.checks?.find((c) => c.criterion === 'minCgpa');
    assert(
      res3.status === 200 && cgpaCheck3?.passed === true && cgpaCheck3?.actual === 7.5,
      '3. CGPA exactly equal to required minimum satisfies requirement (passed: true)',
      JSON.stringify(cgpaCheck3)
    );

    // --- TEST 4: Ineligible branch ---
    console.log('\n--- 4. Ineligible Branch ---');
    await StudentProfile.findByIdAndUpdate(student1Profile._id, { branch: 'ME' }); // Required: CSE, IT
    const res4 = await request(`/jobs/${job1._id}/eligibility`, {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    const branchCheck4 = res4.data?.eligibility?.checks?.find((c) => c.criterion === 'eligibleBranches');
    assert(
      res4.status === 200 &&
        res4.data?.eligibility?.eligible === false &&
        res4.data?.eligibility?.status === 'not_eligible' &&
        branchCheck4?.passed === false,
      '4. Ineligible branch returns eligible: false and branch check failure',
      JSON.stringify(branchCheck4)
    );

    // --- TEST 5: Branch matching is case-insensitive ---
    console.log('\n--- 5. Case-Insensitive Branch Matching ---');
    await StudentProfile.findByIdAndUpdate(student1Profile._id, { branch: 'cse' }); // Job has 'CSE'
    const res5 = await request(`/jobs/${job1._id}/eligibility`, {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    const branchCheck5 = res5.data?.eligibility?.checks?.find((c) => c.criterion === 'eligibleBranches');
    assert(
      res5.status === 200 && branchCheck5?.passed === true,
      '5. Branch comparison is case-insensitive (e.g. "cse" matches "CSE")',
      JSON.stringify(branchCheck5)
    );

    // Restore branch
    await StudentProfile.findByIdAndUpdate(student1Profile._id, { branch: 'CSE' });

    // --- TEST 6: Backlogs exceed the maximum ---
    console.log('\n--- 6. Backlogs Exceed Maximum ---');
    await StudentProfile.findByIdAndUpdate(student1Profile._id, { activeBacklogs: 2 }); // Job max: 1
    const res6 = await request(`/jobs/${job1._id}/eligibility`, {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    const backlogCheck6 = res6.data?.eligibility?.checks?.find((c) => c.criterion === 'maxBacklogs');
    assert(
      res6.status === 200 &&
        res6.data?.eligibility?.eligible === false &&
        backlogCheck6?.passed === false &&
        backlogCheck6?.actual === 2,
      '6. Backlogs exceeding configured limit cause eligibility check failure',
      JSON.stringify(backlogCheck6)
    );

    // --- TEST 7: Backlogs equal the permitted maximum ---
    console.log('\n--- 7. Backlogs Equal Permitted Maximum ---');
    await StudentProfile.findByIdAndUpdate(student1Profile._id, { activeBacklogs: 1 }); // Job max: 1
    const res7 = await request(`/jobs/${job1._id}/eligibility`, {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    const backlogCheck7 = res7.data?.eligibility?.checks?.find((c) => c.criterion === 'maxBacklogs');
    assert(
      res7.status === 200 && backlogCheck7?.passed === true && backlogCheck7?.actual === 1,
      '7. Backlog count exactly equal to permitted maximum passes requirement',
      JSON.stringify(backlogCheck7)
    );

    // Restore backlogs
    await StudentProfile.findByIdAndUpdate(student1Profile._id, { activeBacklogs: 0 });

    // --- TEST 8: Class 10 percentage below requirement ---
    console.log('\n--- 8. Class 10th Percentage Below Requirement ---');
    await StudentProfile.findByIdAndUpdate(student1Profile._id, { tenthPercentage: 65 }); // Job min: 70
    const res8 = await request(`/jobs/${job1._id}/eligibility`, {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    const tenthCheck8 = res8.data?.eligibility?.checks?.find((c) => c.criterion === 'minTenthPercentage');
    assert(
      res8.status === 200 &&
        res8.data?.eligibility?.eligible === false &&
        tenthCheck8?.passed === false &&
        tenthCheck8?.actual === 65,
      '8. Class 10th percentage below required minimum fails check',
      JSON.stringify(tenthCheck8)
    );
    // Restore 10th
    await StudentProfile.findByIdAndUpdate(student1Profile._id, { tenthPercentage: 88 });

    // --- TEST 9: Class 12 percentage below requirement ---
    console.log('\n--- 9. Class 12th Percentage Below Requirement ---');
    await StudentProfile.findByIdAndUpdate(student1Profile._id, { twelfthPercentage: 62 }); // Job min: 70
    const res9 = await request(`/jobs/${job1._id}/eligibility`, {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    const twelfthCheck9 = res9.data?.eligibility?.checks?.find((c) => c.criterion === 'minTwelfthPercentage');
    assert(
      res9.status === 200 &&
        res9.data?.eligibility?.eligible === false &&
        twelfthCheck9?.passed === false &&
        twelfthCheck9?.actual === 62,
      '9. Class 12th percentage below required minimum fails check',
      JSON.stringify(twelfthCheck9)
    );
    // Restore 12th
    await StudentProfile.findByIdAndUpdate(student1Profile._id, { twelfthPercentage: 86 });

    // --- TEST 10: Graduation year mismatch ---
    console.log('\n--- 10. Graduation Year Mismatch ---');
    await StudentProfile.findByIdAndUpdate(student1Profile._id, { graduationYear: 2029 }); // Job allows [2026, 2027]
    const res10 = await request(`/jobs/${job1._id}/eligibility`, {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    const yearCheck10 = res10.data?.eligibility?.checks?.find((c) => c.criterion === 'eligibleGraduationYears');
    assert(
      res10.status === 200 &&
        res10.data?.eligibility?.eligible === false &&
        yearCheck10?.passed === false,
      '10. Graduation year not in eligible batches fails check',
      JSON.stringify(yearCheck10)
    );
    // Restore graduation year
    await StudentProfile.findByIdAndUpdate(student1Profile._id, { graduationYear: 2026 });

    // --- TEST 11: Job with no configured academic criteria ---
    console.log('\n--- 11. Job with No Configured Academic Criteria ---');
    const res11 = await request(`/jobs/${job2._id}/eligibility`, {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    assert(
      res11.status === 200 &&
        res11.data?.eligibility?.eligible === true &&
        res11.data?.eligibility?.status === 'eligible' &&
        res11.data?.eligibility?.checks?.every((c) => c.passed),
      '11. Job with no configured academic criteria marks candidate as eligible',
      JSON.stringify(res11.data?.eligibility)
    );

    // --- TEST 12: Missing student profile ---
    console.log('\n--- 12. Missing Student Profile ---');
    const res12 = await request(`/jobs/${job1._id}/eligibility`, {
      headers: { Authorization: `Bearer ${student3Token}` } // Student 3 has no profile
    });
    assert(
      res12.status === 200 &&
        res12.data?.eligibility?.eligible === false &&
        res12.data?.eligibility?.status === 'incomplete_profile' &&
        res12.data?.eligibility?.missingFields?.length > 0,
      '12. Student with missing profile returns incomplete_profile and missing fields',
      JSON.stringify(res12.data?.eligibility)
    );

    // --- TEST 13: Incomplete academic profile ---
    console.log('\n--- 13. Incomplete Academic Profile ---');
    const res13 = await request(`/jobs/${job1._id}/eligibility`, {
      headers: { Authorization: `Bearer ${student2Token}` } // Student 2 is missing cgpa and twelfthPercentage
    });
    assert(
      res13.status === 200 &&
        res13.data?.eligibility?.eligible === false &&
        res13.data?.eligibility?.status === 'incomplete_profile' &&
        res13.data?.eligibility?.missingFields?.includes('cgpa') &&
        res13.data?.eligibility?.missingFields?.includes('twelfthPercentage'),
      '13. Incomplete academic profile identifies specific missing required criteria fields',
      JSON.stringify(res13.data?.eligibility?.missingFields)
    );

    // --- TEST 14: Academic verification pending ---
    console.log('\n--- 14. Academic Verification Status Indicator ---');
    const res14 = await request(`/jobs/${job1._id}/eligibility`, {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    assert(
      res14.status === 200 &&
        res14.data?.eligibility?.academicVerificationStatus === 'unverified' &&
        res14.data?.eligibility?.isVerified === false &&
        res14.data?.eligibility?.verificationMessage?.includes('provisional'),
      '14. Distinguishes provisional evaluation when academicVerificationStatus is unverified',
      JSON.stringify({
        verificationStatus: res14.data?.eligibility?.academicVerificationStatus,
        message: res14.data?.eligibility?.verificationMessage
      })
    );

    // --- TEST 15: Unauthenticated access ---
    console.log('\n--- 15. Unauthenticated Access Denial ---');
    const res15 = await request(`/jobs/${job1._id}/eligibility`);
    assert(
      res15.status === 401 && res15.data?.success === false,
      '15. Unauthenticated requests to eligibility endpoint return 401 Unauthorized',
      JSON.stringify(res15.data)
    );

    // --- TEST 16: Non-student access to eligibility endpoint ---
    console.log('\n--- 16. Non-Student Role Denial ---');
    const res16a = await request(`/jobs/${job1._id}/eligibility`, {
      headers: { Authorization: `Bearer ${recruiterToken}` }
    });
    const res16b = await request(`/jobs/eligible`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      res16a.status === 403 && res16b.status === 403,
      '16. Non-student roles (recruiter, admin) are forbidden from student eligibility endpoints (403)',
      `Recruiter: ${res16a.status}, Admin: ${res16b.status}`
    );

    // --- TEST 17: Attempts to evaluate another student's profile ---
    console.log('\n--- 17. Security: Student Identity Bound to Authenticated Session ---');
    // Student 1 sends Student 2's ID in query params attempting to evaluate another student
    const res17 = await request(`/jobs/${job1._id}/eligibility?studentId=${student2User._id}&userId=${student2User._id}`, {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    // Should still evaluate Student 1's profile (which has cgpa 7.5, not Student 2's missing cgpa)
    assert(
      res17.status === 200 &&
        res17.data?.eligibility?.status === 'eligible' &&
        res17.data?.eligibility?.checks?.find((c) => c.criterion === 'minCgpa')?.actual === 7.5,
      '17. Client-supplied student ID is ignored; profile is derived strictly from req.user._id',
      JSON.stringify(res17.data?.eligibility)
    );

    // --- TEST 18: Draft and pending jobs cannot be evaluated ---
    console.log('\n--- 18. Unpublished Draft Job Evaluation Rejection ---');
    const res18 = await request(`/jobs/${draftJob._id}/eligibility`, {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    assert(
      res18.status === 404 && res18.data?.success === false,
      '18. Draft job cannot be evaluated through student endpoint (returns 404)',
      JSON.stringify(res18.data)
    );

    // --- TEST 19: Rejected jobs cannot be evaluated ---
    console.log('\n--- 19. Rejected Job Evaluation Rejection ---');
    const res19 = await request(`/jobs/${rejectedJob._id}/eligibility`, {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    assert(
      res19.status === 404 && res19.data?.success === false,
      '19. Rejected job cannot be evaluated through student endpoint (returns 404)',
      JSON.stringify(res19.data)
    );

    // --- TEST 20: Expired jobs cannot be evaluated ---
    console.log('\n--- 20. Expired Job Evaluation Rejection ---');
    const res20 = await request(`/jobs/${expiredJob._id}/eligibility`, {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    assert(
      res20.status === 404 && res20.data?.success === false,
      '20. Expired job past deadline cannot be evaluated through student endpoint (returns 404)',
      JSON.stringify(res20.data)
    );

    // --- TEST 21: Eligible-jobs endpoint returns only matching jobs ---
    console.log('\n--- 21. Eligible Jobs Endpoint Matching Filtering ---');
    // Student 1 satisfies both Job 1 (Standard) and Job 2 (Open)
    const res21a = await request('/jobs/eligible', {
      headers: { Authorization: `Bearer ${student1Token}` }
    });

    // Student 2 is missing CGPA and 12th %, so must NOT get Job 1
    const res21b = await request('/jobs/eligible', {
      headers: { Authorization: `Bearer ${student2Token}` }
    });
    const s2ContainsJob1 = res21b.data?.jobs?.some((j) => j._id === job1._id.toString());

    // Student 3 has no profile created, must get 0 eligible jobs
    const res21c = await request('/jobs/eligible', {
      headers: { Authorization: `Bearer ${student3Token}` }
    });

    assert(
      res21a.status === 200 &&
        Array.isArray(res21a.data?.jobs) &&
        res21a.data.jobs.length >= 2 &&
        res21a.data.jobs.every((j) => j.eligibility?.eligible === true) &&
        res21b.status === 200 &&
        s2ContainsJob1 === false &&
        res21c.status === 200 &&
        res21c.data?.jobs?.length === 0,
      '21. Eligible jobs endpoint returns only jobs matching student criteria and excludes non-matching/incomplete',
      `Student1 count: ${res21a.data?.jobs?.length}, Student2 has Job1: ${s2ContainsJob1}, Student3 count: ${res21c.data?.jobs?.length}`
    );

    // --- TEST 22: Pagination works correctly on eligible jobs ---
    console.log('\n--- 22. Pagination on Eligible Jobs ---');
    const res22 = await request('/jobs/eligible?page=1&limit=1', {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    assert(
      res22.status === 200 &&
        res22.data?.jobs?.length === 1 &&
        res22.data?.page === 1 &&
        res22.data?.limit === 1 &&
        res22.data?.total >= 2 &&
        res22.data?.totalPages >= 2,
      '22. Pagination works correctly on eligible jobs list (page, limit, total, totalPages)',
      JSON.stringify({ page: res22.data?.page, limit: res22.data?.limit, total: res22.data?.total, totalPages: res22.data?.totalPages })
    );

    // Clean up created records
    await User.deleteMany({ email: /test_phase6_.*@placemate\.edu/i });
    await Company.deleteMany({ companyName: /Phase6/i });
    await Job.deleteMany({ title: /Phase6/i });

    // Print summary
    console.log('\n=============================================================');
    const passed = results.filter((r) => r.passed).length;
    const failed = results.filter((r) => !r.passed).length;
    console.log(`📊 Phase 6 Eligibility Test Summary: ${passed}/${results.length} Passed (${failed} Failed)`);
    console.log('=============================================================\n');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (error) {
    console.error('💥 Test suite runner crashed:', error);
    process.exit(1);
  } finally {
    if (server) {
      server.close();
    }
    await mongoose.connection.close();
  }
};

runTests();
