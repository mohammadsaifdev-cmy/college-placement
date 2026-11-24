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
import Notification from '../models/Notification.js';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import { signToken } from '../utils/token.js';

dotenv.config();

const TEST_PORT = 5009;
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
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  } else {
    data = await response.text();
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
  console.log('🚀 Running PlaceMate Phase 10 Admin & Analytics Test Suite');
  console.log('=============================================================\n');

  try {
    await connectDB();

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(TEST_PORT, resolve));
    console.log(`📡 Admin & Analytics test server running on port ${TEST_PORT}\n`);

    // Clean up test data for phase 10
    await User.deleteMany({ email: /test_phase10_.*@placemate\.edu/i });
    await Company.deleteMany({ companyName: /Phase10/i });
    await Job.deleteMany({ title: /Phase10/i });
    await Application.deleteMany({});
    await Notification.deleteMany({});
    await Conversation.deleteMany({});
    await Message.deleteMany({});

    // 1. Setup Admin
    const adminUser = await User.create({
      name: 'Faculty Dean',
      email: 'test_phase10_admin@placemate.edu',
      passwordHash: '$2a$10$abcdefghijklmnopqrstuvwxyzABCDEF',
      role: 'admin',
      isActive: true
    });
    const adminToken = signToken({ userId: adminUser._id.toString(), role: 'admin' });

    // 2. Setup Recruiter & Company A
    const recruiterUser = await User.create({
      name: 'Tech Recruiter',
      email: 'test_phase10_recruiter@placemate.edu',
      passwordHash: '$2a$10$abcdefghijklmnopqrstuvwxyzABCDEF',
      role: 'recruiter',
      isActive: true
    });
    const recruiterToken = signToken({ userId: recruiterUser._id.toString(), role: 'recruiter' });

    const companyA = await Company.create({
      companyName: 'Phase10 Systems Corp',
      website: 'https://phase10systems.com',
      industry: 'Enterprise Software',
      description: 'Global cloud solutions',
      location: 'Bangalore, India',
      companySize: '51-200',
      recruiters: [recruiterUser._id],
      createdBy: recruiterUser._id,
      verificationStatus: 'verified'
    });

    await RecruiterProfile.create({
      user: recruiterUser._id,
      designation: 'Campus Hiring Lead',
      company: companyA._id
    });

    // 3. Setup Company B (Pending verification)
    const companyB = await Company.create({
      companyName: 'Phase10 Startups Inc',
      website: 'https://phase10startups.com',
      industry: 'FinTech',
      description: 'Seed stage fintech',
      location: 'Hyderabad, India',
      companySize: '1-10',
      recruiters: [recruiterUser._id],
      createdBy: recruiterUser._id,
      verificationStatus: 'pending'
    });

    // 4. Setup Students (Student 1, Student 2, Student 3)
    const student1User = await User.create({
      name: '=SUM(1+1) Alice', // intentionally testing formula injection in name
      email: 'test_phase10_student1@placemate.edu',
      passwordHash: '$2a$10$abcdefghijklmnopqrstuvwxyzABCDEF',
      role: 'student',
      isActive: true
    });
    const student1Token = signToken({ userId: student1User._id.toString(), role: 'student' });

    const student1Profile = await StudentProfile.create({
      user: student1User._id,
      phoneNumber: '+91 9111122221',
      collegeName: 'National Engineering College',
      degree: 'B.Tech',
      branch: 'COMPUTER SCIENCE',
      graduationYear: 2026,
      cgpa: 9.2,
      tenthPercentage: 90,
      twelfthPercentage: 88,
      activeBacklogs: 0,
      totalBacklogs: 0,
      academicVerificationStatus: 'unverified'
    });

    const student2User = await User.create({
      name: 'Bob Candidate',
      email: 'test_phase10_student2@placemate.edu',
      passwordHash: '$2a$10$abcdefghijklmnopqrstuvwxyzABCDEF',
      role: 'student',
      isActive: true
    });

    const student2Profile = await StudentProfile.create({
      user: student2User._id,
      phoneNumber: '+91 9111122222',
      collegeName: 'National Engineering College',
      degree: 'B.Tech',
      branch: 'ELECTRONICS',
      graduationYear: 2026,
      cgpa: 8.1,
      tenthPercentage: 84,
      twelfthPercentage: 82,
      activeBacklogs: 0,
      totalBacklogs: 1,
      academicVerificationStatus: 'verified'
    });

    // Student 3 (Inactive student)
    const student3User = await User.create({
      name: 'Charlie Deactivated',
      email: 'test_phase10_student3@placemate.edu',
      passwordHash: '$2a$10$abcdefghijklmnopqrstuvwxyzABCDEF',
      role: 'student',
      isActive: false
    });

    await StudentProfile.create({
      user: student3User._id,
      collegeName: 'National Engineering College',
      degree: 'B.Tech',
      branch: 'MECHANICAL',
      graduationYear: 2025,
      cgpa: 7.0,
      academicVerificationStatus: 'unverified'
    });

    // 5. Setup Jobs
    const jobA = await Job.create({
      company: companyA._id,
      createdBy: recruiterUser._id,
      title: 'Phase10 Backend Engineer',
      description: 'Distributed microservices development.',
      jobType: 'full-time',
      workMode: 'onsite',
      location: 'Bangalore, India',
      salary: '16 LPA',
      openings: 2,
      status: 'published',
      applicationDeadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
      eligibilityCriteria: { minCgpa: 7.0 }
    });

    const jobA2 = await Job.create({
      company: companyA._id,
      createdBy: recruiterUser._id,
      title: 'Phase10 DevOps Engineer',
      description: 'CI/CD and Kubernetes orchestration.',
      jobType: 'full-time',
      workMode: 'remote',
      location: 'Bangalore, India',
      salary: '18 LPA',
      openings: 1,
      status: 'published',
      applicationDeadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
      eligibilityCriteria: { minCgpa: 7.0 }
    });

    const jobPending = await Job.create({
      company: companyA._id,
      createdBy: recruiterUser._id,
      title: 'Phase10 QA Automation Engineer',
      description: 'Test automation and frameworks.',
      jobType: 'full-time',
      workMode: 'hybrid',
      location: 'Bangalore, India',
      salary: '12 LPA',
      openings: 1,
      status: 'pending_approval',
      applicationDeadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30)
    });

    // 6. Setup Applications (Student 1 has 2 selected applications to test non-double-counting of unique students!)
    await Application.create([
      {
        student: student1User._id,
        studentProfile: student1Profile._id,
        job: jobA._id,
        status: 'selected',
        appliedAt: new Date(Date.now() - 1000 * 60 * 60 * 48)
      },
      {
        student: student1User._id,
        studentProfile: student1Profile._id,
        job: jobA2._id,
        status: 'selected',
        appliedAt: new Date(Date.now() - 1000 * 60 * 60 * 24)
      },
      {
        student: student2User._id,
        studentProfile: student2Profile._id,
        job: jobA._id,
        status: 'under_review',
        appliedAt: new Date(Date.now() - 1000 * 60 * 60 * 12)
      }
    ]);

    // =========================================================
    // SECTION 1: ADMIN AUTHORIZATION
    // =========================================================
    console.log('--- 1. Unauthenticated Admin Endpoints Return 401 ---');
    const res1 = await request('/admin/dashboard/overview');
    assert(res1.status === 401, '1. Unauthenticated admin endpoint returns 401 Unauthorized');

    console.log('\n--- 2. Students Cannot Access Admin Endpoints ---');
    const res2 = await request('/admin/dashboard/overview', {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    assert(res2.status === 403, '2. Students cannot access admin endpoints (403 Forbidden)');

    console.log('\n--- 3. Recruiters Cannot Access Admin Endpoints ---');
    const res3 = await request('/admin/dashboard/overview', {
      headers: { Authorization: `Bearer ${recruiterToken}` }
    });
    assert(res3.status === 403, '3. Recruiters cannot access admin endpoints (403 Forbidden)');

    console.log('\n--- 4. Authorized Administrators Can Access Permitted Endpoints ---');
    const res4 = await request('/admin/dashboard/overview', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(res4.status === 200 && res4.data.success === true, '4. Authorized administrator accesses dashboard overview (200 OK)');

    // =========================================================
    // SECTION 2: STUDENT MANAGEMENT
    // =========================================================
    console.log('\n--- 5. Student Listing and Pagination ---');
    const res5 = await request('/admin/students?page=1&limit=2', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      res5.status === 200 &&
        res5.data.students.length === 2 &&
        res5.data.page === 1 &&
        res5.data.limit === 2 &&
        res5.data.totalPages >= 2,
      '5. Student listing and pagination work accurately',
      `Count: ${res5.data?.students?.length}, totalPages: ${res5.data?.totalPages}`
    );

    console.log('\n--- 6. Search and Filters Return Correct Records ---');
    const res6Search = await request('/admin/students?search=Bob%20Candidate', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const res6Filter = await request('/admin/students?branch=ELECTRONICS', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      res6Search.status === 200 &&
        res6Search.data.students.length === 1 &&
        res6Search.data.students[0].user?.name === 'Bob Candidate' &&
        res6Filter.status === 200 &&
        res6Filter.data.students.length >= 1 &&
        res6Filter.data.students.every((s) => s.branch === 'ELECTRONICS'),
      '6. Search by name and filter by branch return exact matching records'
    );

    console.log('\n--- 7. Admin Can Review Student Academic Information ---');
    const res7 = await request(`/admin/students/${student1Profile._id}`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      res7.status === 200 &&
        res7.data.student.cgpa === 9.2 &&
        res7.data.student.tenthPercentage === 90 &&
        res7.data.student.twelfthPercentage === 88 &&
        Array.isArray(res7.data.applications),
      '7. Admin can retrieve student profile and academic metrics for review',
      `CGPA: ${res7.data?.student?.cgpa}, Apps: ${res7.data?.applications?.length}`
    );

    console.log('\n--- 8. Authorized Academic Verification Records Audit Entry ---');
    const res8 = await request(`/admin/students/${student1Profile._id}/verify`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        status: 'verified',
        reason: 'Original grade sheets verified by placement cell'
      })
    });
    const updatedProfile1 = await StudentProfile.findById(student1Profile._id);
    const hasAuditEntry = updatedProfile1.academicVerificationHistory?.some(
      (h) => h.status === 'verified' && h.reason.includes('Original grade sheets')
    );
    assert(
      res8.status === 200 &&
        updatedProfile1.academicVerificationStatus === 'verified' &&
        hasAuditEntry,
      '8. Authorized academic verification updates status and records audit history',
      `Status: ${updatedProfile1.academicVerificationStatus}, Audit count: ${updatedProfile1.academicVerificationHistory?.length}`
    );

    console.log('\n--- 9. Unauthorized Users Cannot Verify Academic Information ---');
    const res9Student = await request(`/admin/students/${student1Profile._id}/verify`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({ status: 'verified' })
    });
    const res9Recruiter = await request(`/admin/students/${student1Profile._id}/verify`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${recruiterToken}` },
      body: JSON.stringify({ status: 'verified' })
    });
    assert(
      res9Student.status === 403 && res9Recruiter.status === 403,
      '9. Unauthorized users (students and recruiters) cannot verify academic records (403 Forbidden)'
    );

    console.log('\n--- 10. Verification History Preserved Through Ordinary Profile Updates ---');
    // Student 1 updates profile through ordinary endpoint PUT /api/students/profile
    const res10 = await request('/students/profile', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({ phoneNumber: '+91 9999988888' })
    });
    const profileAfterUpdate = await StudentProfile.findById(student1Profile._id);
    assert(
      res10.status === 200 &&
        profileAfterUpdate.academicVerificationStatus === 'unverified' &&
        profileAfterUpdate.academicVerificationHistory.length >= 1,
      '10. Verification history is preserved across ordinary student profile updates',
      `History count: ${profileAfterUpdate.academicVerificationHistory?.length}`
    );

    // =========================================================
    // SECTION 3: COMPANY MANAGEMENT
    // =========================================================
    console.log('\n--- 11. Admin Can Retrieve Companies With Filtering ---');
    const res11 = await request('/admin/companies?status=pending', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      res11.status === 200 &&
        res11.data.companies.some((c) => c._id.toString() === companyB._id.toString()) &&
        !res11.data.companies.some((c) => c._id.toString() === companyA._id.toString()),
      '11. Admin retrieves pending companies filtered by status',
      `Count: ${res11.data?.companies?.length}`
    );

    console.log('\n--- 12. Authorized Approval Updates Verification Status & Audit ---');
    const res12 = await request(`/admin/companies/${companyB._id}/verify`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        status: 'verified',
        reason: 'Incorporation certificates verified'
      })
    });
    const updatedCompanyB = await Company.findById(companyB._id);
    assert(
      res12.status === 200 &&
        updatedCompanyB.verificationStatus === 'verified' &&
        updatedCompanyB.verificationHistory.some((h) => h.status === 'verified'),
      '12. Authorized company verification sets status to verified and appends audit record'
    );

    console.log('\n--- 13. Rejection Requires a Non-Empty Reason ---');
    const res13Empty = await request(`/admin/companies/${companyB._id}/verify`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        status: 'rejected',
        reason: '   '
      })
    });
    assert(
      res13Empty.status === 400,
      '13. Rejection without a valid reason returns 400 Bad Request',
      `Status: ${res13Empty.status}`
    );

    console.log('\n--- 14. Recruiters Cannot Approve Their Own Company ---');
    const res14 = await request(`/admin/companies/${companyB._id}/verify`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${recruiterToken}` },
      body: JSON.stringify({ status: 'verified' })
    });
    assert(res14.status === 403, '14. Recruiters cannot approve their own company (403 Forbidden)');

    console.log('\n--- 15. Invalid Company IDs Handled Safely ---');
    const res15 = await request('/admin/companies/not-a-valid-id/verify', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'verified' })
    });
    assert(res15.status === 400, '15. Invalid company IDs return 400 Bad Request safely');

    // =========================================================
    // SECTION 4: JOB MANAGEMENT
    // =========================================================
    console.log('\n--- 16. Admin Can Retrieve Pending Job Approvals ---');
    const res16 = await request('/admin/jobs/pending', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      res16.status === 200 &&
        res16.data.jobs.some((j) => j._id.toString() === jobPending._id.toString()),
      '16. Admin retrieves pending job approvals',
      `Count: ${res16.data?.jobs?.length}`
    );

    console.log('\n--- 17. Authorized Job Approval Works ---');
    const res17 = await request(`/admin/jobs/${jobPending._id}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const approvedJob = await Job.findById(jobPending._id);
    assert(
      res17.status === 200 && approvedJob.status === 'published',
      '17. Authorized job approval transitions job to published',
      `Status: ${approvedJob?.status}`
    );

    console.log('\n--- 18. Rejection Requires a Reason ---');
    // Create another pending job to test rejection
    const jobPending2 = await Job.create({
      company: companyA._id,
      createdBy: recruiterUser._id,
      title: 'Phase10 Summer Intern',
      description: 'Internship role.',
      jobType: 'internship',
      workMode: 'onsite',
      location: 'Bangalore, India',
      openings: 1,
      status: 'pending_approval',
      applicationDeadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30)
    });

    const res18Empty = await request(`/admin/jobs/${jobPending2._id}/reject`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ rejectionReason: '  ' })
    });
    assert(
      res18Empty.status === 400,
      '18. Job rejection without a valid reason returns 400 Bad Request',
      `Status: ${res18Empty.status}`
    );

    console.log('\n--- 19. Unverified Companies Cannot Have Jobs Approved ---');
    // Create company with rejected status
    const unverifiedCompany = await Company.create({
      companyName: 'Phase10 Unverified Corp',
      website: 'https://unverified.example.com',
      industry: 'Unknown',
      description: 'Unverified company',
      location: 'Delhi, India',
      createdBy: recruiterUser._id,
      verificationStatus: 'rejected'
    });

    const jobWithUnverifiedCompany = await Job.create({
      company: unverifiedCompany._id,
      createdBy: recruiterUser._id,
      title: 'Phase10 Blocked Job',
      description: 'Job with unverified company.',
      jobType: 'full-time',
      workMode: 'onsite',
      location: 'Delhi, India',
      status: 'pending_approval',
      applicationDeadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30)
    });

    const res19 = await request(`/admin/jobs/${jobWithUnverifiedCompany._id}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      res19.status === 400,
      '19. Jobs belonging to unverified companies cannot be approved (400 Bad Request)',
      `Status: ${res19.status}`
    );

    console.log('\n--- 20. Recruiters Cannot Use Admin Job Approval Endpoints ---');
    const res20 = await request(`/admin/jobs/${jobPending2._id}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${recruiterToken}` }
    });
    assert(res20.status === 403, '20. Recruiters cannot use admin job approval endpoints (403 Forbidden)');

    // =========================================================
    // SECTION 5: ANALYTICS & METRICS
    // =========================================================
    console.log('\n--- 21. Dashboard Metrics Match Exact Database Records ---');
    const res21 = await request('/admin/dashboard/overview', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const metrics = res21.data?.metrics;
    const expectedTotalStudents = await User.countDocuments({ role: 'student' });
    const expectedActiveStudents = await User.countDocuments({ role: 'student', isActive: true });
    const expectedInactiveStudents = await User.countDocuments({ role: 'student', isActive: false });
    const expectedRecruiters = await User.countDocuments({ role: 'recruiter' });
    const expectedCompanies = await Company.countDocuments();

    assert(
      res21.status === 200 &&
        metrics?.students?.total === expectedTotalStudents &&
        metrics?.students?.active === expectedActiveStudents &&
        metrics?.students?.inactive === expectedInactiveStudents &&
        metrics?.recruiters?.total === expectedRecruiters &&
        metrics?.companies?.total === expectedCompanies,
      '21. Dashboard overview metrics match exact database records',
      `Students: ${metrics?.students?.total} (expected: ${expectedTotalStudents}), Active: ${metrics?.students?.active}, Inactive: ${metrics?.students?.inactive}`
    );

    console.log('\n--- 22. Application Status Totals Are Accurate ---');
    assert(
      metrics?.applications?.total === 3 &&
        metrics?.applications?.byStatus?.selected === 2 &&
        metrics?.applications?.byStatus?.under_review === 1 &&
        metrics?.applications?.byStatus?.applied === 0,
      '22. Application status breakdown matches exact database state',
      `Total: ${metrics?.applications?.total}, Selected: ${metrics?.applications?.byStatus?.selected}`
    );

    console.log('\n--- 23. Unique Selected-Student Counts Do Not Double Count ---');
    // Student 1 has 2 selected applications. uniqueSelectedStudents must be 1, totalSelectedApplications must be 2!
    assert(
      metrics?.applications?.uniqueSelectedStudents === 1 &&
        metrics?.applications?.totalSelectedApplications === 2,
      '23. Unique selected-student count correctly avoids double counting candidates with multiple offers',
      `Unique: ${metrics?.applications?.uniqueSelectedStudents}, Total Offers: ${metrics?.applications?.totalSelectedApplications}`
    );

    console.log('\n--- 24. Branch and Company Statistics Are Accurate ---');
    const res24 = await request('/admin/analytics', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const analytics = res24.data?.analytics;
    const csBranchStat = analytics?.selectionsByBranch?.find((b) => b.branch === 'COMPUTER SCIENCE');
    assert(
      res24.status === 200 &&
        csBranchStat?.selectedCount === 2 &&
        Array.isArray(analytics?.companyStats) &&
        analytics.companyStats.length >= 1,
      '24. Branch and company placement aggregations calculate accurate counts',
      `CS selections: ${csBranchStat?.selectedCount}, Companies: ${analytics?.companyStats?.length}`
    );

    console.log('\n--- 25. Empty Datasets Handled Safely ---');
    // Search analytics with empty matching criteria
    const res25Empty = await request('/admin/students?branch=ASTRONOMY', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      res25Empty.status === 200 &&
        res25Empty.data.students.length === 0 &&
        res25Empty.data.total === 0 &&
        res25Empty.data.totalPages === 0,
      '25. Empty datasets return safe zero-counts and empty arrays without exceptions'
    );

    console.log('\n--- 26. Unauthorized Analytics Requests Are Rejected ---');
    const res26 = await request('/admin/analytics', {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    assert(res26.status === 403, '26. Unauthorized analytics request returns 403 Forbidden');

    // =========================================================
    // SECTION 6: CSV EXPORT
    // =========================================================
    console.log('\n--- 27. CSV Export Requires Admin Authorization ---');
    const res27Unauth = await request('/admin/reports/students/csv');
    const res27Student = await request('/admin/reports/students/csv', {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    assert(
      res27Unauth.status === 401 && res27Student.status === 403,
      '27. Report CSV export strictly enforces admin authorization'
    );

    console.log('\n--- 28. Exported Records Follow Requested Filters ---');
    const res28 = await request('/admin/reports/students/csv?branch=ELECTRONICS', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const csvContent28 = String(res28.data);
    assert(
      res28.status === 200 &&
        csvContent28.includes('Bob Candidate') &&
        !csvContent28.includes('Charlie Deactivated') &&
        !csvContent28.includes('COMPUTER SCIENCE'),
      '28. Exported CSV records strictly follow query filters',
      `Contains matching student and excludes filtered-out branches`
    );

    console.log('\n--- 29. Sensitive Fields Are Excluded From Export ---');
    const res29 = await request('/admin/reports/students/csv', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const csvStr = String(res29.data);
    const hasHash = csvStr.includes('passwordHash') || csvStr.includes('$2a$10$');
    const hasToken = csvStr.includes('eyJ') || csvStr.includes('token');
    assert(
      res29.status === 200 && !hasHash && !hasToken,
      '29. CSV exports completely exclude password hashes and auth tokens',
      `hasHash: ${hasHash}, hasToken: ${hasToken}`
    );

    console.log('\n--- 30. Spreadsheet Formula Injection Handled Safely ---');
    // Student 1 name was set to '=SUM(1+1) Alice'. Check that cell is sanitized with leading single-quote!
    assert(
      csvStr.includes("''=SUM(1+1) Alice\"") || csvStr.includes("'=SUM(1+1) Alice"),
      '30. Cells starting with =, +, -, @ are sanitized against spreadsheet formula injection',
      `Found sanitized cell in export output`
    );

    console.log('\n--- 31. Invalid Report Types Are Rejected Appropriately ---');
    const res31 = await request('/admin/reports/unknown_report_type/csv', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      res31.status === 400,
      '31. Invalid report types return 400 Bad Request safely',
      `Status: ${res31.status}`
    );

    console.log('\n=============================================================');
    const passedCount = results.filter((r) => r.passed).length;
    const failedCount = results.filter((r) => !r.passed).length;
    console.log(`📊 Phase 10 Admin & Analytics Summary: ${passedCount}/${results.length} Passed (${failedCount} Failed)`);
    console.log('=============================================================\n');

    if (failedCount > 0) {
      process.exit(1);
    }
  } catch (error) {
    console.error('Fatal test error:', error);
    process.exit(1);
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.disconnect();
    console.log('ℹ️ MongoDB disconnected\n');
  }
};

runTests();
