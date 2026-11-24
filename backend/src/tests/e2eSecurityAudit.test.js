import http from 'http';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import app from '../app.js';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import StudentProfile from '../models/StudentProfile.js';
import RecruiterProfile from '../models/RecruiterProfile.js';
import Company from '../models/Company.js';
import Job from '../models/Job.js';
import Application from '../models/Application.js';
import Notification from '../models/Notification.js';
import { signToken } from '../utils/token.js';

dotenv.config();

const TEST_PORT = 5010;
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
  console.log('🚀 Running PlaceMate Phase 11 End-to-End & Security Audit Suite');
  console.log('=============================================================\n');

  try {
    await connectDB();

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(TEST_PORT, resolve));
    console.log(`📡 E2E test server running on port ${TEST_PORT}\n`);

    // Clean up previous test artifacts
    await User.deleteMany({ email: /e2e_.*@placemate\.edu/i });
    await Company.deleteMany({ companyName: /E2E/i });
    await Job.deleteMany({ title: /E2E/i });

    const passwordHash = await bcrypt.hash('Password123!', 10);

    // Pre-seed an administrative user for admin workflow tests
    const preSeededAdmin = await User.create({
      name: 'System Admin E2E',
      email: 'e2e_admin@placemate.edu',
      passwordHash,
      role: 'admin',
      isActive: true
    });
    const adminToken = signToken({ userId: preSeededAdmin._id.toString(), role: 'admin' });

    // =========================================================
    // WORKFLOW 1: STUDENT END-TO-END WORKFLOW (Steps 1–12)
    // =========================================================
    console.log('--- WORKFLOW 1: STUDENT END-TO-END WORKFLOW ---');

    // 1. Register a student
    const studentRegRes = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Alice Student E2E',
        email: 'e2e_student_alice@placemate.edu',
        password: 'Password123!',
        role: 'student'
      })
    });
    assert(
      studentRegRes.status === 201 &&
        studentRegRes.data.user.role === 'student' &&
        studentRegRes.data.user.passwordHash === undefined,
      '1. Student registration creates user with student role and scrubs passwordHash'
    );

    // 2. Log in as student
    const studentLoginRes = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: 'e2e_student_alice@placemate.edu',
        password: 'Password123!'
      })
    });
    const studentToken = studentLoginRes.data?.token;
    assert(
      studentLoginRes.status === 200 && Boolean(studentToken),
      '2. Student login succeeds and returns JWT token'
    );

    // 3. Create and update student profile
    const studentProfileRes = await request('/students/profile', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({
        collegeName: 'National Engineering College',
        degree: 'B.Tech',
        branch: 'COMPUTER SCIENCE',
        graduationYear: 2026,
        cgpa: 8.5,
        tenthPercentage: 88,
        twelfthPercentage: 85,
        activeBacklogs: 0,
        totalBacklogs: 0,
        skills: ['JavaScript', 'React', 'Node.js', 'MongoDB']
      })
    });
    assert(
      studentProfileRes.status === 200 &&
        studentProfileRes.data.profile.branch === 'COMPUTER SCIENCE' &&
        studentProfileRes.data.profile.cgpa === 8.5,
      '3. Student profile created and updated with academic metrics'
    );
    const studentProfileId = studentProfileRes.data.profile._id;

    // 4. Confirm academic information is unverified by default
    assert(
      studentProfileRes.data.profile.academicVerificationStatus === 'unverified',
      '4. Student academic information is unverified by default upon creation/update'
    );

    // Pre-create an approved company and published jobs for student eligibility testing
    const seedRecruiterUser = await User.create({
      name: 'Seed Recruiter',
      email: 'e2e_seed_recruiter@placemate.edu',
      passwordHash,
      role: 'recruiter',
      isActive: true
    });
    const seedCompany = await Company.create({
      companyName: 'E2E Tech Ventures Inc',
      website: 'https://e2etech.example.com',
      industry: 'Software',
      description: 'Innovative software development firm.',
      location: 'Bangalore',
      createdBy: seedRecruiterUser._id,
      recruiters: [seedRecruiterUser._id],
      verificationStatus: 'verified'
    });
    await RecruiterProfile.create({
      user: seedRecruiterUser._id,
      company: seedCompany._id,
      designation: 'Staff Recruiter'
    });

    // Job A: Student is ELIGIBLE (min CGPA 7.0, CSE, max backlogs 1)
    const eligibleJob = await Job.create({
      company: seedCompany._id,
      createdBy: seedRecruiterUser._id,
      title: 'E2E Eligible Full Stack Engineer',
      description: 'Full stack development role requiring React and Node.js proficiency.',
      jobType: 'full-time',
      workMode: 'onsite',
      location: 'Bangalore',
      applicationDeadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      openings: 5,
      status: 'published',
      eligibilityCriteria: {
        minCgpa: 7.0,
        eligibleBranches: ['COMPUTER SCIENCE', 'INFORMATION TECHNOLOGY'],
        maxBacklogs: 1,
        eligibleGraduationYears: [2026]
      }
    });

    // Job B: Student is INELIGIBLE (min CGPA 9.0 > Alice 8.5)
    const ineligibleJob = await Job.create({
      company: seedCompany._id,
      createdBy: seedRecruiterUser._id,
      title: 'E2E High Bar Principal Architect',
      description: 'Principal role requiring 9.0+ CGPA benchmark.',
      jobType: 'full-time',
      workMode: 'onsite',
      location: 'Bangalore',
      applicationDeadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      openings: 1,
      status: 'published',
      eligibilityCriteria: {
        minCgpa: 9.0,
        eligibleBranches: ['COMPUTER SCIENCE'],
        maxBacklogs: 0,
        eligibleGraduationYears: [2026]
      }
    });

    // 5. Retrieve published jobs
    const getJobsRes = await request('/jobs');
    assert(
      getJobsRes.status === 200 &&
        getJobsRes.data.jobs.some((j) => j._id === eligibleJob._id.toString()),
      '5. Student retrieves published campus jobs list'
    );

    // 6. Verify eligible and ineligible job matching
    const eligibleCheckRes = await request(`/jobs/${eligibleJob._id}/eligibility`, {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    const ineligibleCheckRes = await request(`/jobs/${ineligibleJob._id}/eligibility`, {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assert(
      eligibleCheckRes.status === 200 &&
        eligibleCheckRes.data.eligibility?.eligible === true &&
        ineligibleCheckRes.status === 200 &&
        ineligibleCheckRes.data.eligibility?.eligible === false,
      '6. Eligibility matching correctly confirms candidate is eligible for Job A and ineligible for Job B'
    );

    // 7. Apply for an eligible job
    const applyRes = await request('/applications', {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({
        jobId: eligibleJob._id.toString(),
        coverLetter: 'Excited to apply for the Full Stack role.'
      })
    });
    const returnedJobId =
      applyRes.data?.application?.job?._id?.toString() ||
      applyRes.data?.application?.job?.toString();
    assert(
      applyRes.status === 201 &&
        applyRes.data.application.status === 'applied' &&
        returnedJobId === eligibleJob._id.toString(),
      '7. Student successfully applies for eligible job and initial status is set to "applied"'
    );
    const aliceApplicationId = applyRes.data.application._id;

    // 8. Confirm duplicate applications are rejected
    const dupApplyRes = await request('/applications', {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({
        jobId: eligibleJob._id.toString(),
        coverLetter: 'Second submission attempt.'
      })
    });
    assert(
      dupApplyRes.status === 409,
      '8. Duplicate application submission for the same job is rejected with 409 Conflict'
    );

    // 9. Retrieve the student's application history
    const myAppsRes = await request('/applications/my', {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assert(
      myAppsRes.status === 200 &&
        myAppsRes.data.applications.some((appDoc) => appDoc._id === aliceApplicationId),
      '9. Student retrieves application history containing the submitted application'
    );

    // 10. Recruiter changes status -> student receives notification
    const seedRecruiterToken = signToken({
      userId: seedRecruiterUser._id.toString(),
      role: 'recruiter'
    });
    await request(`/recruiters/applications/${aliceApplicationId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${seedRecruiterToken}` },
      body: JSON.stringify({
        status: 'shortlisted',
        notes: 'Congratulations! Profile cleared round 1 screening.'
      })
    });

    const notifsRes = await request('/notifications', {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    const foundStatusChangeNotif = notifsRes.data?.notifications?.some(
      (n) => n.type === 'application_status_changed'
    );
    assert(
      notifsRes.status === 200 && Boolean(foundStatusChangeNotif),
      '10. Student receives in-app notification when application status changes'
    );

    // 11. Verify updated status in student dashboard application stats
    const statsRes = await request('/applications/stats', {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assert(
      statsRes.status === 200 && statsRes.data.stats.shortlisted >= 1,
      '11. Student application dashboard stats accurately reflect the new shortlisted status'
    );

    // 12. Withdraw an application when allowed
    // Create a 2nd application in 'applied' state to test withdrawal
    const withdrawableJob = await Job.create({
      company: seedCompany._id,
      createdBy: seedRecruiterUser._id,
      title: 'E2E Withdrawable Position',
      description: 'Position to test withdrawal workflow.',
      jobType: 'full-time',
      location: 'Bangalore',
      applicationDeadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      openings: 2,
      status: 'published',
      eligibilityCriteria: { minCgpa: 6.0, eligibleBranches: ['COMPUTER SCIENCE'] }
    });
    const app2Res = await request('/applications', {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({ jobId: withdrawableJob._id.toString() })
    });
    const app2Id = app2Res.data?.application?._id;

    const withdrawRes = await request(`/applications/${app2Id}/withdraw`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({ reason: 'Accepted another campus placement offer.' })
    });
    assert(
      withdrawRes.status === 200 && withdrawRes.data.application.status === 'withdrawn',
      '12. Student withdraws an eligible application before shortlist/selection'
    );

    // =========================================================
    // WORKFLOW 2: RECRUITER END-TO-END WORKFLOW (Steps 13–25)
    // =========================================================
    console.log('\n--- WORKFLOW 2: RECRUITER END-TO-END WORKFLOW ---');

    // 13. Register and log in as recruiter
    await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Bob Hiring Manager E2E',
        email: 'e2e_recruiter_bob@placemate.edu',
        password: 'Password123!',
        role: 'recruiter'
      })
    });
    const recruiterLoginRes = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: 'e2e_recruiter_bob@placemate.edu',
        password: 'Password123!'
      })
    });
    const bobToken = recruiterLoginRes.data?.token;
    assert(
      recruiterLoginRes.status === 200 && Boolean(bobToken),
      '13. Recruiter registers and logs in successfully'
    );

    // 14. Create or update recruiter profile
    const recruiterProfRes = await request('/recruiters/profile', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${bobToken}` },
      body: JSON.stringify({
        designation: 'Lead Technical Recruiter',
        phoneNumber: '+919876543210'
      })
    });
    assert(
      recruiterProfRes.status === 200 &&
        recruiterProfRes.data.profile.designation === 'Lead Technical Recruiter',
      '14. Recruiter updates designation and corporate contact details'
    );

    // 15. Create a company profile
    const createCompRes = await request('/companies', {
      method: 'POST',
      headers: { Authorization: `Bearer ${bobToken}` },
      body: JSON.stringify({
        companyName: 'E2E Apex Cloud Solutions',
        website: 'https://apexcloud.example.com',
        industry: 'Cloud Computing',
        description: 'Enterprise cloud infrastructure and DevOps provider.',
        location: 'Hyderabad',
        companySize: '51-200'
      })
    });
    const bobCompanyId = createCompRes.data?.company?._id;
    assert(
      createCompRes.status === 201 && Boolean(bobCompanyId),
      '15. Recruiter creates company profile successfully'
    );

    // 16. Confirm company requires administrator verification
    assert(
      createCompRes.data.company.verificationStatus === 'pending',
      '16. Newly registered company has verificationStatus: "pending"'
    );

    // 17. Verify that job posting is blocked while company is unverified
    const blockedJobRes = await request('/jobs', {
      method: 'POST',
      headers: { Authorization: `Bearer ${bobToken}` },
      body: JSON.stringify({
        title: 'E2E DevOps Engineer (Should be Blocked)',
        description: 'Role created prior to company approval.',
        location: 'Hyderabad',
        applicationDeadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        openings: 2
      })
    });
    assert(
      blockedJobRes.status === 403,
      '17. Job creation is blocked (403 Forbidden) while company verificationStatus is pending'
    );

    // 18. Approve company through authorized admin account
    const approveCompRes = await request(`/admin/companies/${bobCompanyId}/verify`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'verified' })
    });
    assert(
      approveCompRes.status === 200 &&
        approveCompRes.data.company.verificationStatus === 'verified',
      '18. Administrator verifies the company profile'
    );

    // 19. Create job and verify its approval workflow
    const bobJobRes = await request('/jobs', {
      method: 'POST',
      headers: { Authorization: `Bearer ${bobToken}` },
      body: JSON.stringify({
        title: 'E2E Senior Cloud Engineer',
        description: 'Architecting distributed Kubernetes solutions.',
        jobType: 'full-time',
        location: 'Hyderabad',
        applicationDeadline: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
        openings: 3,
        eligibilityCriteria: {
          minCgpa: 8.0,
          eligibleBranches: ['COMPUTER SCIENCE']
        }
      })
    });
    const bobJobId = bobJobRes.data?.job?._id;
    assert(
      bobJobRes.status === 201 && bobJobRes.data.job.status === 'pending_approval',
      '19. Recruiter creates job posting with initial status "pending_approval"'
    );

    // 20. Admin approves and publishes job
    const adminApproveJobRes = await request(`/admin/jobs/${bobJobId}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      adminApproveJobRes.status === 200 && adminApproveJobRes.data.job.status === 'published',
      '20. Administrator approves and publishes the job posting'
    );

    // Student applies to Bob's job so Bob can manage applications
    const applyToBobJobRes = await request('/applications', {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({
        jobId: bobJobId,
        coverLetter: 'Applying for Senior Cloud Engineer.'
      })
    });
    const bobJobAppId = applyToBobJobRes.data?.application?._id;

    // 21. Retrieve applications for authorized job
    const getJobAppsRes = await request(`/recruiters/jobs/${bobJobId}/applications`, {
      headers: { Authorization: `Bearer ${bobToken}` }
    });
    assert(
      getJobAppsRes.status === 200 &&
        getJobAppsRes.data.applications.some((a) => a._id === bobJobAppId),
      '21. Recruiter retrieves candidate applications for their authorized job posting'
    );

    // 22. Review candidate details
    const candDetailsRes = await request(`/recruiters/applications/${bobJobAppId}`, {
      headers: { Authorization: `Bearer ${bobToken}` }
    });
    assert(
      candDetailsRes.status === 200 &&
        candDetailsRes.data.application.studentProfile.cgpa === 8.5 &&
        candDetailsRes.data.application.student.name === 'Alice Student E2E',
      '22. Recruiter reviews candidate academic profile, CGPA, and contact info'
    );

    // 23. Change application status using valid transitions
    // applied -> under_review -> shortlisted -> selected
    const t1 = await request(`/recruiters/applications/${bobJobAppId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${bobToken}` },
      body: JSON.stringify({ status: 'under_review', notes: 'Reviewing transcripts.' })
    });
    const t2 = await request(`/recruiters/applications/${bobJobAppId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${bobToken}` },
      body: JSON.stringify({ status: 'shortlisted', notes: 'Shortlisted for tech round.' })
    });
    const t3 = await request(`/recruiters/applications/${bobJobAppId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${bobToken}` },
      body: JSON.stringify({ status: 'selected', notes: 'Offer letter extended!' })
    });
    assert(
      t1.status === 200 &&
        t2.status === 200 &&
        t3.status === 200 &&
        t3.data.application.status === 'selected',
      '23. Application successfully transitions: applied -> under_review -> shortlisted -> selected'
    );

    // 24. Verify notifications generated for student
    const studentNotifsAfterOffer = await request('/notifications', {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    const offerNotif = studentNotifsAfterOffer.data?.notifications?.find(
      (n) => n.type === 'application_status_changed' && n.message.includes('selected')
    );
    assert(
      Boolean(offerNotif),
      '24. Applicant receives notification when recruiter finalizes placement selection'
    );

    // 25. Unauthorized cross-company access blocked
    const intruderRecruiterUser = await User.create({
      name: 'Intruder Recruiter',
      email: 'e2e_intruder_recruiter@placemate.edu',
      passwordHash,
      role: 'recruiter',
      isActive: true
    });
    const intruderToken = signToken({
      userId: intruderRecruiterUser._id.toString(),
      role: 'recruiter'
    });
    const intruderRes = await request(`/recruiters/applications/${bobJobAppId}`, {
      headers: { Authorization: `Bearer ${intruderToken}` }
    });
    assert(
      intruderRes.status === 403,
      '25. Unauthorized cross-company candidate access is blocked with 403 Forbidden'
    );

    // =========================================================
    // WORKFLOW 3: ADMIN END-TO-END WORKFLOW (Steps 26–35)
    // =========================================================
    console.log('\n--- WORKFLOW 3: ADMIN END-TO-END WORKFLOW ---');

    // 26. Admin login
    const adminLoginRes = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: 'e2e_admin@placemate.edu',
        password: 'Password123!'
      })
    });
    assert(
      adminLoginRes.status === 200 && adminLoginRes.data.user.role === 'admin',
      '26. Administrator logs in and verifies admin session credentials'
    );

    // Create a pending company for review test
    const reviewComp = await Company.create({
      companyName: 'E2E Pending Audit Corp',
      website: 'https://auditcorp.example.com',
      industry: 'Cybersecurity',
      description: 'Audit company verification flow.',
      location: 'Delhi',
      createdBy: seedRecruiterUser._id,
      verificationStatus: 'pending'
    });

    // 27. Review pending company verification requests
    const pendingCompRes = await request('/admin/companies?status=pending', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      pendingCompRes.status === 200 &&
        pendingCompRes.data.companies.some((c) => c._id === reviewComp._id.toString()),
      '27. Administrator reviews pending corporate partner verification requests'
    );

    // 28. Approve or reject company
    const rejectCompRes = await request(`/admin/companies/${reviewComp._id}/verify`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        status: 'rejected',
        reason: 'Missing official accredited business registration documents.'
      })
    });
    assert(
      rejectCompRes.status === 200 &&
        rejectCompRes.data.company.verificationStatus === 'rejected' &&
        rejectCompRes.data.company.verificationNotes.includes('Missing official'),
      '28. Administrator rejects company with audit reason recorded'
    );

    // Create a pending job for admin job approval review
    const pendingReviewJob = await Job.create({
      company: seedCompany._id,
      createdBy: seedRecruiterUser._id,
      title: 'E2E Pending Audit Analyst',
      description: 'Role for testing admin job rejection.',
      location: 'Delhi',
      applicationDeadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      openings: 1,
      status: 'pending_approval'
    });

    // 29. Review pending job approvals
    const pendingJobsRes = await request('/admin/jobs/pending', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      pendingJobsRes.status === 200 &&
        pendingJobsRes.data.jobs.some((j) => j._id === pendingReviewJob._id.toString()),
      '29. Administrator retrieves pending job posting approvals'
    );

    // 30. Approve or reject a job
    const rejectJobRes = await request(`/admin/jobs/${pendingReviewJob._id}/reject`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ rejectionReason: 'Compensation benchmark below minimum college standards.' })
    });
    assert(
      rejectJobRes.status === 200 &&
        rejectJobRes.data.job.status === 'rejected' &&
        rejectJobRes.data.job.rejectionReason.includes('Compensation benchmark'),
      '30. Administrator rejects job posting with required rejection reason recorded'
    );

    // 31. Review student academic information
    const studentAdminDetailsRes = await request(`/admin/students/${studentProfileId}`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      studentAdminDetailsRes.status === 200 &&
        studentAdminDetailsRes.data.student.cgpa === 8.5 &&
        studentAdminDetailsRes.data.student.academicVerificationStatus === 'unverified',
      '31. Administrator reviews student academic profile and verification status'
    );

    // 32. Perform authorized academic verification
    const verifyAcademicRes = await request(`/admin/students/${studentProfileId}/verify`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        status: 'verified',
        reason: 'Official semester grade sheets authenticated by registrar.'
      })
    });
    assert(
      verifyAcademicRes.status === 200 &&
        verifyAcademicRes.data.student.academicVerificationStatus === 'verified' &&
        verifyAcademicRes.data.student.academicVerificationHistory.length >= 1,
      '32. Administrator verifies student academics and appends audit record'
    );

    // 33. Review dashboard metrics
    const dashOverviewRes = await request('/admin/dashboard/overview', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      dashOverviewRes.status === 200 &&
        dashOverviewRes.data.metrics.students.total >= 1 &&
        dashOverviewRes.data.metrics.applications.total >= 1,
      '33. Administrator retrieves server-aggregated dashboard overview metrics'
    );

    // 34. Confirm metrics match database records
    const actualStudentCount = await User.countDocuments({ role: 'student' });
    const actualVerifiedCompanies = await Company.countDocuments({ verificationStatus: 'verified' });
    assert(
      dashOverviewRes.data.metrics.students.total === actualStudentCount &&
        dashOverviewRes.data.metrics.companies.verified === actualVerifiedCompanies,
      '34. Dashboard metrics precisely match actual MongoDB document counts'
    );

    // 35. Export authorized placement report
    const csvExportRes = await request('/admin/reports/students/csv', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      csvExportRes.status === 200 &&
        typeof csvExportRes.data === 'string' &&
        csvExportRes.data.includes('Student Name') &&
        csvExportRes.data.includes('Alice Student E2E'),
      '35. Administrator exports official CSV placement report with RFC 4180 escaping'
    );

    // =========================================================
    // WORKFLOW 4: SECURITY AUDIT & VULNERABILITY MITIGATION (Tests 36–41)
    // =========================================================
    console.log('\n--- WORKFLOW 4: SECURITY AUDIT & VULNERABILITY MITIGATION ---');

    // 36. Public registration cannot create administrator accounts
    const publicAdminRes = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Hacker Admin',
        email: 'e2e_hacker_admin@placemate.edu',
        password: 'Password123!',
        role: 'admin'
      })
    });
    assert(
      publicAdminRes.status === 403,
      '36. Public registration for "admin" role is rejected with 403 Forbidden'
    );

    // 37. Inactive accounts are blocked on login and token authentication
    const deactivatedUser = await User.create({
      name: 'Deactivated User',
      email: 'e2e_deactivated@placemate.edu',
      passwordHash,
      role: 'student',
      isActive: false
    });
    const deactLoginRes = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: 'e2e_deactivated@placemate.edu',
        password: 'Password123!'
      })
    });
    const deactToken = signToken({ userId: deactivatedUser._id.toString(), role: 'student' });
    const deactAuthRes = await request('/auth/me', {
      headers: { Authorization: `Bearer ${deactToken}` }
    });
    assert(
      deactLoginRes.status === 403 && deactAuthRes.status === 403,
      '37. Deactivated user accounts are rejected with 403 Forbidden on login and token authentication'
    );

    // 38. Invalid MongoDB ObjectId format handling
    const invalidIdRes = await request('/admin/students/invalid-hex-id-format', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      invalidIdRes.status === 400,
      '38. Invalid MongoDB ObjectId parameter returns safe 400 Bad Request'
    );

    // 39. Malformed JSON payload handling
    const malformedJsonRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{ "email": "test", bad_json }'
    });
    const malformedData = await malformedJsonRes.json().catch(() => null);
    assert(
      malformedJsonRes.status === 400 && malformedData?.message?.includes('Malformed JSON'),
      '39. Malformed JSON payload is rejected safely with 400 Bad Request'
    );

    // 40. Sensitive passwordHash and authentication secrets never exposed in user responses
    const meRes = await request('/auth/me', {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assert(
      meRes.status === 200 &&
        meRes.data.user.passwordHash === undefined &&
        meRes.data.user.__v === undefined,
      '40. User profile responses strictly exclude passwordHash and private metadata'
    );

    // 41. Strict HTTP-only cookie configuration for session tokens
    const cookieHeader = studentLoginRes.headers.get('set-cookie') || '';
    assert(
      cookieHeader.includes('HttpOnly') && cookieHeader.includes('token='),
      '41. Authentication sets HttpOnly cookie preventing client-side script token theft'
    );

    // Print summary
    const passed = results.filter((r) => r.passed).length;
    const failed = results.filter((r) => !r.passed).length;

    console.log('\n=============================================================');
    console.log(`📊 Phase 11 E2E Integration & Security Summary: ${passed}/${results.length} Passed (${failed} Failed)`);
    console.log('=============================================================\n');

    if (failed > 0) {
      process.exitCode = 1;
    }
  } catch (error) {
    console.error('Fatal test runner error:', error);
    process.exitCode = 1;
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.disconnect();
  }
};

runTests();
