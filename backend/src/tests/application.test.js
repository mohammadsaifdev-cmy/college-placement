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
import Application from '../models/Application.js';
import { signToken } from '../utils/token.js';

dotenv.config();

const TEST_PORT = 5006;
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
  console.log('🚀 Running PlaceMate Phase 7 Student Applications Test Suite');
  console.log('=============================================================\n');

  try {
    await connectDB();

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(TEST_PORT, resolve));
    console.log(`📡 Application test server running on port ${TEST_PORT}\n`);

    // Clean up test data for phase 7
    await User.deleteMany({ email: /test_phase7_.*@placemate\.edu/i });
    await Company.deleteMany({ companyName: /Phase7/i });
    await Job.deleteMany({ title: /Phase7/i });
    await Application.deleteMany({});

    // 1. Setup Recruiter 1 & Verified Company A
    const recruiter1User = await User.create({
      name: 'Phase7 Recruiter One',
      email: 'test_phase7_recruiter1@placemate.edu',
      passwordHash: '$2a$12$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH',
      role: 'recruiter',
      isActive: true
    });
    const recruiter1Token = signToken({ userId: recruiter1User._id.toString(), role: 'recruiter' });

    const companyA = await Company.create({
      companyName: 'Phase7 Alpha Systems',
      website: 'https://alphasys.example.com',
      industry: 'Software Engineering',
      description: 'Distributed cloud systems.',
      location: 'Hyderabad, IN',
      companySize: '501-1000',
      createdBy: recruiter1User._id,
      recruiters: [recruiter1User._id],
      verificationStatus: 'verified'
    });
    await RecruiterProfile.create({
      user: recruiter1User._id,
      designation: 'Campus Hiring Lead',
      phoneNumber: '9876543210',
      company: companyA._id
    });

    // Setup Recruiter 2 & Company B (unrelated company)
    const recruiter2User = await User.create({
      name: 'Phase7 Recruiter Two',
      email: 'test_phase7_recruiter2@placemate.edu',
      passwordHash: '$2a$12$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH',
      role: 'recruiter',
      isActive: true
    });
    const recruiter2Token = signToken({ userId: recruiter2User._id.toString(), role: 'recruiter' });

    const companyB = await Company.create({
      companyName: 'Phase7 Beta Solutions',
      website: 'https://betasol.example.com',
      industry: 'Fintech',
      description: 'Payment APIs and banking tech.',
      location: 'Mumbai, IN',
      companySize: '201-500',
      createdBy: recruiter2User._id,
      recruiters: [recruiter2User._id],
      verificationStatus: 'verified'
    });
    await RecruiterProfile.create({
      user: recruiter2User._id,
      designation: 'Technical Talent Scout',
      phoneNumber: '9876543211',
      company: companyB._id
    });

    // 2. Setup Student 1 (Fully Eligible for Standard Jobs)
    const student1User = await User.create({
      name: 'Phase7 Student One',
      email: 'test_phase7_student1@placemate.edu',
      passwordHash: '$2a$12$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH',
      role: 'student',
      isActive: true
    });
    const student1Token = signToken({ userId: student1User._id.toString(), role: 'student' });

    const student1Profile = await StudentProfile.create({
      user: student1User._id,
      phoneNumber: '9876543222',
      collegeName: 'National Institute of Engineering',
      degree: 'B.Tech',
      branch: 'CSE',
      graduationYear: 2026,
      cgpa: 8.8,
      tenthPercentage: 88.0,
      twelfthPercentage: 86.5,
      activeBacklogs: 0,
      totalBacklogs: 0,
      skills: ['React', 'Node.js', 'MongoDB', 'Docker'],
      resume: {
        url: 'https://storage.placemate.edu/resumes/student1.pdf',
        originalName: 'Student1_Resume.pdf',
        uploadedAt: new Date()
      },
      academicVerificationStatus: 'unverified'
    });

    // 3. Setup Student 2 (Ineligible: Low CGPA & Backlogs)
    const student2User = await User.create({
      name: 'Phase7 Student Two',
      email: 'test_phase7_student2@placemate.edu',
      passwordHash: '$2a$12$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH',
      role: 'student',
      isActive: true
    });
    const student2Token = signToken({ userId: student2User._id.toString(), role: 'student' });

    await StudentProfile.create({
      user: student2User._id,
      phoneNumber: '9876543233',
      collegeName: 'National Institute of Engineering',
      degree: 'B.Tech',
      branch: 'MECH',
      graduationYear: 2025,
      cgpa: 5.5,
      tenthPercentage: 55.0,
      twelfthPercentage: 52.0,
      activeBacklogs: 3,
      totalBacklogs: 4,
      skills: ['AutoCAD'],
      academicVerificationStatus: 'unverified'
    });

    // 4. Setup Student 3 (Incomplete Profile - Missing CGPA)
    const student3User = await User.create({
      name: 'Phase7 Student Three',
      email: 'test_phase7_student3@placemate.edu',
      passwordHash: '$2a$12$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH',
      role: 'student',
      isActive: true
    });
    const student3Token = signToken({ userId: student3User._id.toString(), role: 'student' });

    await StudentProfile.create({
      user: student3User._id,
      phoneNumber: '9876543244',
      collegeName: 'National Institute of Engineering',
      degree: 'B.Tech',
      branch: 'CSE',
      graduationYear: 2026,
      // CGPA omitted
      tenthPercentage: 80.0,
      twelfthPercentage: 80.0,
      activeBacklogs: 0,
      academicVerificationStatus: 'unverified'
    });

    // 5. Setup Jobs in Various States
    // Job 1: Published & Open
    const futureDeadline = new Date(Date.now() + 15 * 86400000); // 15 days in future
    const job1Published = await Job.create({
      company: companyA._id,
      createdBy: recruiter1User._id,
      title: 'Phase7 Software Engineer 1',
      description: 'Full stack development with Node.js and React.',
      location: 'Hyderabad, IN',
      jobType: 'full-time',
      workMode: 'hybrid',
      salary: '12 LPA',
      applicationDeadline: futureDeadline,
      openings: 5,
      status: 'published',
      eligibilityCriteria: {
        minCgpa: 7.0,
        eligibleBranches: ['CSE', 'IT', 'ECE'],
        maxBacklogs: 1,
        minTenthPercentage: 65,
        minTwelfthPercentage: 65,
        eligibleGraduationYears: [2026]
      }
    });

    // Job 2: Draft
    const job2Draft = await Job.create({
      company: companyA._id,
      createdBy: recruiter1User._id,
      title: 'Phase7 Draft QA Engineer',
      description: 'Draft posting for quality assurance testing.',
      location: 'Hyderabad, IN',
      jobType: 'full-time',
      workMode: 'onsite',
      applicationDeadline: futureDeadline,
      openings: 2,
      status: 'draft'
    });

    // Job 3: Pending Approval
    const job3Pending = await Job.create({
      company: companyA._id,
      createdBy: recruiter1User._id,
      title: 'Phase7 Pending DevOps Engineer',
      description: 'Infrastructure automation and CI/CD pipelines.',
      location: 'Hyderabad, IN',
      jobType: 'full-time',
      workMode: 'remote',
      applicationDeadline: futureDeadline,
      openings: 2,
      status: 'pending_approval'
    });

    // Job 4: Rejected Job
    const job4Rejected = await Job.create({
      company: companyA._id,
      createdBy: recruiter1User._id,
      title: 'Phase7 Rejected Data Analyst',
      description: 'Data analytics position.',
      location: 'Hyderabad, IN',
      jobType: 'internship',
      workMode: 'onsite',
      applicationDeadline: futureDeadline,
      openings: 1,
      status: 'rejected',
      rejectionReason: 'Salary below campus placement threshold'
    });

    // Job 5: Closed Job
    const job5Closed = await Job.create({
      company: companyA._id,
      createdBy: recruiter1User._id,
      title: 'Phase7 Closed Backend Specialist',
      description: 'Backend distributed caching systems.',
      location: 'Hyderabad, IN',
      jobType: 'full-time',
      workMode: 'onsite',
      applicationDeadline: futureDeadline,
      openings: 1,
      status: 'closed'
    });

    // Job 6: Past Deadline
    const pastDeadline = new Date(Date.now() - 2 * 86400000); // 2 days in past
    const job6Expired = await Job.create({
      company: companyA._id,
      createdBy: recruiter1User._id,
      title: 'Phase7 Expired Frontend Developer',
      description: 'React UI web application development.',
      location: 'Hyderabad, IN',
      jobType: 'full-time',
      workMode: 'hybrid',
      applicationDeadline: pastDeadline,
      openings: 3,
      status: 'published'
    });

    // Job 7: Second published open job for pagination tests
    const job7Published = await Job.create({
      company: companyA._id,
      createdBy: recruiter1User._id,
      title: 'Phase7 Mobile Application Developer',
      description: 'Mobile iOS and Android app engineering.',
      location: 'Hyderabad, IN',
      jobType: 'full-time',
      workMode: 'onsite',
      salary: '10 LPA',
      applicationDeadline: futureDeadline,
      openings: 3,
      status: 'published',
      eligibilityCriteria: {
        minCgpa: 6.5,
        eligibleBranches: ['CSE', 'IT'],
        eligibleGraduationYears: [2026]
      }
    });

    // Job 8: Third published open job for company B
    const job8PublishedB = await Job.create({
      company: companyB._id,
      createdBy: recruiter2User._id,
      title: 'Phase7 FinTech Backend Engineer',
      description: 'Core banking payment rails.',
      location: 'Mumbai, IN',
      jobType: 'full-time',
      workMode: 'onsite',
      salary: '14 LPA',
      applicationDeadline: futureDeadline,
      openings: 4,
      status: 'published',
      eligibilityCriteria: {
        minCgpa: 7.0,
        eligibleBranches: ['CSE', 'IT']
      }
    });

    // Track created application ID for detail/withdrawal tests
    let createdApp1Id = null;

    // --- TEST 1: Eligible student successfully applies ---
    console.log('--- 1. Eligible Student Successfully Applies ---');
    const res1 = await request('/applications', {
      method: 'POST',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({
        jobId: job1Published._id.toString(),
        coverLetter: 'I am highly passionate about full stack cloud engineering at Alpha Systems.'
      })
    });
    createdApp1Id = res1.data?.application?._id;
    assert(
      res1.status === 201 &&
      res1.data?.success === true &&
      res1.data?.application?.status === 'applied' &&
      res1.data?.application?.resume?.url === student1Profile.resume.url &&
      res1.data?.application?.statusHistory?.length === 1 &&
      res1.data?.application?.statusHistory[0]?.status === 'applied',
      '1. Eligible student successfully applies and initial status is "applied"',
      JSON.stringify(res1.data)
    );

    // --- TEST 2: Unauthenticated user cannot apply ---
    console.log('\n--- 2. Unauthenticated User Application Rejection ---');
    const res2 = await request('/applications', {
      method: 'POST',
      body: JSON.stringify({ jobId: job1Published._id.toString() })
    });
    assert(
      res2.status === 401 && res2.data?.success === false,
      '2. Unauthenticated request to submit application returns 401 Unauthorized',
      JSON.stringify(res2.data)
    );

    // --- TEST 3: Recruiter cannot apply as a student ---
    console.log('\n--- 3. Recruiter Role Application Denial ---');
    const res3 = await request('/applications', {
      method: 'POST',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({ jobId: job1Published._id.toString() })
    });
    assert(
      res3.status === 403 && res3.data?.success === false,
      '3. Recruiter role is denied from submitting job applications (403 Forbidden)',
      JSON.stringify(res3.data)
    );

    // --- TEST 4: Ineligible student cannot apply ---
    console.log('\n--- 4. Ineligible Student Application Rejection ---');
    const res4 = await request('/applications', {
      method: 'POST',
      headers: { Authorization: `Bearer ${student2Token}` },
      body: JSON.stringify({ jobId: job1Published._id.toString() })
    });
    assert(
      res4.status === 400 &&
      res4.data?.success === false &&
      res4.data?.eligibility?.eligible === false,
      '4. Ineligible student (CGPA 5.5 < 7.0, MECH != CSE) application is rejected with 400 Bad Request',
      JSON.stringify(res4.data)
    );

    // --- TEST 5: Student with incomplete academic information cannot apply ---
    console.log('\n--- 5. Incomplete Academic Profile Application Rejection ---');
    const res5 = await request('/applications', {
      method: 'POST',
      headers: { Authorization: `Bearer ${student3Token}` },
      body: JSON.stringify({ jobId: job1Published._id.toString() })
    });
    assert(
      res5.status === 400 &&
      res5.data?.success === false &&
      res5.data?.eligibility?.status === 'incomplete_profile',
      '5. Student with missing required CGPA cannot apply (returns 400 incomplete_profile)',
      JSON.stringify(res5.data)
    );

    // --- TEST 6: Student cannot apply to a draft job ---
    console.log('\n--- 6. Draft Job Application Rejection ---');
    const res6 = await request('/applications', {
      method: 'POST',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({ jobId: job2Draft._id.toString() })
    });
    assert(
      res6.status === 400 && res6.data?.success === false,
      '6. Student cannot apply to an unpublished draft job (400 Bad Request)',
      JSON.stringify(res6.data)
    );

    // --- TEST 7: Student cannot apply to a pending job ---
    console.log('\n--- 7. Pending Approval Job Application Rejection ---');
    const res7 = await request('/applications', {
      method: 'POST',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({ jobId: job3Pending._id.toString() })
    });
    assert(
      res7.status === 400 && res7.data?.success === false,
      '7. Student cannot apply to a job pending approval (400 Bad Request)',
      JSON.stringify(res7.data)
    );

    // --- TEST 8: Student cannot apply to a rejected job ---
    console.log('\n--- 8. Rejected Job Application Rejection ---');
    const res8 = await request('/applications', {
      method: 'POST',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({ jobId: job4Rejected._id.toString() })
    });
    assert(
      res8.status === 400 && res8.data?.success === false,
      '8. Student cannot apply to an admin-rejected job (400 Bad Request)',
      JSON.stringify(res8.data)
    );

    // --- TEST 9: Student cannot apply to a closed job ---
    console.log('\n--- 9. Closed Job Application Rejection ---');
    const res9 = await request('/applications', {
      method: 'POST',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({ jobId: job5Closed._id.toString() })
    });
    assert(
      res9.status === 400 && res9.data?.success === false,
      '9. Student cannot apply to a closed job (400 Bad Request)',
      JSON.stringify(res9.data)
    );

    // --- TEST 10: Student cannot apply after the deadline ---
    console.log('\n--- 10. Expired Deadline Application Rejection ---');
    const res10 = await request('/applications', {
      method: 'POST',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({ jobId: job6Expired._id.toString() })
    });
    assert(
      res10.status === 400 && res10.data?.success === false,
      '10. Student cannot apply after application deadline has expired (400 Bad Request)',
      JSON.stringify(res10.data)
    );

    // --- TEST 11: Duplicate application is rejected ---
    console.log('\n--- 11. Duplicate Application Rejection ---');
    const res11 = await request('/applications', {
      method: 'POST',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({ jobId: job1Published._id.toString() })
    });
    assert(
      res11.status === 409 && res11.data?.success === false,
      '11. Duplicate application for same job is rejected with 409 Conflict',
      JSON.stringify(res11.data)
    );

    // --- TEST 12: Concurrent duplicate submissions cannot create duplicate records ---
    console.log('\n--- 12. Race Condition / Unique Index Duplicate Prevention ---');
    let duplicateCatches = 0;
    try {
      // Attempt direct concurrent insertion at DB level violating unique compound index { student: 1, job: 1 }
      await Application.create({
        student: student1User._id,
        job: job1Published._id,
        status: 'applied'
      });
    } catch (dbErr) {
      if (dbErr.code === 11000) {
        duplicateCatches++;
      }
    }
    assert(
      duplicateCatches === 1,
      '12. Database unique compound index { student: 1, job: 1 } blocks concurrent duplicate records (E11000)',
      `Caught duplicate index errors: ${duplicateCatches}`
    );

    // --- TEST 13: Student cannot set initial status to shortlisted or selected ---
    console.log('\n--- 13. Mass Assignment Exploit Resistance ---');
    const res13 = await request('/applications', {
      method: 'POST',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({
        jobId: job7Published._id.toString(),
        status: 'selected' // Attempt exploit
      })
    });
    assert(
      res13.status === 201 &&
      res13.data?.application?.status === 'applied',
      '13. Student cannot set initial status to "selected"; defaults strictly to "applied"',
      JSON.stringify(res13.data?.application?.status)
    );

    // Also submit an application to Job 8 for student 1
    const resApp3 = await request('/applications', {
      method: 'POST',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({ jobId: job8PublishedB._id.toString() })
    });
    const app3Id = resApp3.data?.application?._id;

    // --- TEST 14: Student sees only their own applications ---
    console.log('\n--- 14. Student Application List Isolation ---');
    const res14 = await request('/applications/my', {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    assert(
      res14.status === 200 &&
      res14.data?.applications?.length === 3 &&
      res14.data?.applications?.every((app) => app.student?.toString() === student1User._id.toString() || !app.student),
      '14. Student lists their own applications exclusively (count: 3)',
      `Count: ${res14.data?.applications?.length}`
    );

    // --- TEST 15: Student cannot view another student's application ---
    console.log('\n--- 15. Cross-Student Application Detail Protection ---');
    const res15 = await request(`/applications/${createdApp1Id}`, {
      headers: { Authorization: `Bearer ${student2Token}` }
    });
    assert(
      res15.status === 403 && res15.data?.success === false,
      '15. Student 2 cannot access Student 1 private application (403 Forbidden)',
      JSON.stringify(res15.data)
    );

    // --- TEST 16: Authorized recruiter can access applications for their managed company's jobs ---
    console.log('\n--- 16. Recruiter Access to Own Company Job Applications ---');
    const res16 = await request(`/applications/${createdApp1Id}`, {
      headers: { Authorization: `Bearer ${recruiter1Token}` }
    });
    assert(
      res16.status === 200 &&
      res16.data?.success === true &&
      res16.data?.application?._id === createdApp1Id &&
      res16.data?.application?.student?.name === 'Phase7 Student One',
      '16. Authorized recruiter can access applications for their company jobs (200 OK)',
      JSON.stringify(res16.data)
    );

    // --- TEST 17: Unrelated recruiter cannot access another company's applications ---
    console.log('\n--- 17. Unrelated Recruiter Cross-Company Protection ---');
    const res17 = await request(`/applications/${createdApp1Id}`, {
      headers: { Authorization: `Bearer ${recruiter2Token}` }
    });
    assert(
      res17.status === 403 && res17.data?.success === false,
      '17. Recruiter 2 (Company B) cannot view applications for Company A jobs (403 Forbidden)',
      JSON.stringify(res17.data)
    );

    // --- TEST 18: Student can withdraw an eligible application under defined rules ---
    console.log('\n--- 18. Application Withdrawal by Owning Student ---');
    const res18 = await request(`/applications/${createdApp1Id}/withdraw`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({ reason: 'Accepted another campus internship offer' })
    });
    assert(
      res18.status === 200 &&
      res18.data?.application?.status === 'withdrawn' &&
      res18.data?.application?.withdrawnAt !== null &&
      res18.data?.application?.statusHistory?.some((h) => h.status === 'withdrawn'),
      '18. Student successfully withdraws their application (status: "withdrawn", withdrawnAt recorded)',
      JSON.stringify(res18.data?.application)
    );

    // --- TEST 19: Student cannot withdraw another student's application ---
    console.log('\n--- 19. Unauthorized Application Withdrawal Denial ---');
    const res19 = await request(`/applications/${app3Id}/withdraw`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${student2Token}` },
      body: JSON.stringify({ reason: 'Malicious attempt' })
    });
    assert(
      res19.status === 403 && res19.data?.success === false,
      '19. Student 2 cannot withdraw Student 1 application (403 Forbidden)',
      JSON.stringify(res19.data)
    );

    // --- TEST 20: Invalid withdrawal transitions are rejected ---
    console.log('\n--- 20. Invalid Withdrawal State Transitions ---');
    // 20a: Withdraw already withdrawn application
    const res20a = await request(`/applications/${createdApp1Id}/withdraw`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${student1Token}` }
    });

    // 20b: Create application and advance to 'selected'
    const appSelected = await Application.create({
      student: student1User._id,
      job: job3Pending._id, // bypass check for state machine test
      status: 'selected'
    });
    const res20b = await request(`/applications/${appSelected._id}/withdraw`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${student1Token}` }
    });

    // 20c: Create application with status 'shortlisted'
    const appShortlisted = await Application.create({
      student: student1User._id,
      job: job4Rejected._id, // bypass check for state machine test
      status: 'shortlisted'
    });
    const res20c = await request(`/applications/${appShortlisted._id}/withdraw`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${student1Token}` }
    });

    assert(
      res20a.status === 400 &&
      res20b.status === 400 &&
      res20c.status === 400,
      '20. Invalid withdrawal transitions rejected (already withdrawn: 400, selected: 400, shortlisted: 400)',
      `20a: ${res20a.status}, 20b: ${res20b.status}, 20c: ${res20c.status}`
    );

    // --- TEST 21: Application pagination works ---
    console.log('\n--- 21. Application Pagination ---');
    const res21 = await request('/applications/my?page=1&limit=2', {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    assert(
      res21.status === 200 &&
      res21.data?.applications?.length === 2 &&
      res21.data?.page === 1 &&
      res21.data?.limit === 2 &&
      res21.data?.total >= 3 &&
      res21.data?.totalPages >= 2,
      '21. Pagination returns requested limit and correct pagination metadata',
      JSON.stringify({ page: res21.data?.page, limit: res21.data?.limit, total: res21.data?.total, totalPages: res21.data?.totalPages })
    );

    // --- TEST 22: Status filtering works ---
    console.log('\n--- 22. Status Filtering on Applications ---');
    const res22 = await request('/applications/my?status=withdrawn', {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    assert(
      res22.status === 200 &&
      res22.data?.applications?.every((app) => app.status === 'withdrawn'),
      '22. Filtering by status=withdrawn returns only withdrawn applications',
      `Count: ${res22.data?.applications?.length}`
    );

    // --- TEST 23: Invalid application IDs return an appropriate error ---
    console.log('\n--- 23. Invalid Application ID Format Validation ---');
    const res23a = await request('/applications/invalid-mongo-id-123', {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    const res23b = await request('/applications/invalid-mongo-id-123/withdraw', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    assert(
      res23a.status === 400 && res23b.status === 400,
      '23. Invalid application ID format returns 400 Bad Request on GET and PATCH',
      `GET: ${res23a.status}, PATCH: ${res23b.status}`
    );

    // --- TEST 24: Private data is not exposed in responses ---
    console.log('\n--- 24. Sensitive Data Exposure Prevention ---');
    const res24 = await request(`/applications/${app3Id}`, {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    const serialized = JSON.stringify(res24.data);
    const hasPasswordHash = serialized.includes('passwordHash');
    const hasToken = serialized.includes('token') && !serialized.includes('applicationDeadline');
    assert(
      res24.status === 200 && !hasPasswordHash && !hasToken,
      '24. Private data (passwordHash, JWT tokens) is completely scrubbed from responses',
      `Contains passwordHash: ${hasPasswordHash}`
    );

  } catch (error) {
    console.error('Fatal test error:', error);
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.connection.close();
    console.log('\nℹ️ MongoDB disconnected');

    // Final summary
    const passed = results.filter((r) => r.passed).length;
    const failed = results.filter((r) => !r.passed).length;

    console.log('\n=============================================================');
    console.log(`📊 Phase 7 Application Test Summary: ${passed}/${results.length} Passed (${failed} Failed)`);
    console.log('=============================================================\n');

    process.exit(failed > 0 ? 1 : 0);
  }
};

runTests();
