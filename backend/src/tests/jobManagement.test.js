import http from 'http';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import app from '../app.js';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import RecruiterProfile from '../models/RecruiterProfile.js';
import Company from '../models/Company.js';
import Job from '../models/Job.js';
import { signToken } from '../utils/token.js';

dotenv.config();

const TEST_PORT = 5004;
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
  console.log('🚀 Running PlaceMate Phase 5 Job Posting & Management Test Suite');
  console.log('=============================================================\n');

  try {
    await connectDB();

    // Start HTTP test server
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(TEST_PORT, resolve));
    console.log(`📡 Job management test server running on port ${TEST_PORT}\n`);

    // Clean up test data for phase 5
    await User.deleteMany({ email: /test_phase5_.*@placemate\.edu/i });
    await Company.deleteMany({ companyName: /Phase5/i });
    await Job.deleteMany({ title: /Phase5/i });

    // 1. Create Test Users
    // Student
    const studentUser = await User.create({
      name: 'Phase5 Student',
      email: 'test_phase5_student@placemate.edu',
      passwordHash: '$2a$12$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH',
      role: 'student',
      isActive: true
    });
    const studentToken = signToken({ userId: studentUser._id.toString(), role: 'student' });

    // Recruiter 1 (with verified company)
    const recruiter1User = await User.create({
      name: 'Phase5 Recruiter One',
      email: 'test_phase5_rec1@placemate.edu',
      passwordHash: '$2a$12$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH',
      role: 'recruiter',
      isActive: true
    });
    const recruiter1Token = signToken({ userId: recruiter1User._id.toString(), role: 'recruiter' });

    // Recruiter 2 (without company)
    const recruiter2User = await User.create({
      name: 'Phase5 Recruiter Two',
      email: 'test_phase5_rec2@placemate.edu',
      passwordHash: '$2a$12$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH',
      role: 'recruiter',
      isActive: true
    });
    const recruiter2Token = signToken({ userId: recruiter2User._id.toString(), role: 'recruiter' });

    // Recruiter 3 (with pending unverified company)
    const recruiter3User = await User.create({
      name: 'Phase5 Recruiter Three',
      email: 'test_phase5_rec3@placemate.edu',
      passwordHash: '$2a$12$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH',
      role: 'recruiter',
      isActive: true
    });
    const recruiter3Token = signToken({ userId: recruiter3User._id.toString(), role: 'recruiter' });

    // Recruiter 4 (belonging to different verified company)
    const recruiter4User = await User.create({
      name: 'Phase5 Recruiter Four',
      email: 'test_phase5_rec4@placemate.edu',
      passwordHash: '$2a$12$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH',
      role: 'recruiter',
      isActive: true
    });
    const recruiter4Token = signToken({ userId: recruiter4User._id.toString(), role: 'recruiter' });

    // Admin user
    const adminUser = await User.create({
      name: 'Phase5 Faculty Admin',
      email: 'test_phase5_admin@placemate.edu',
      passwordHash: '$2a$12$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH',
      role: 'admin',
      isActive: true
    });
    const adminToken = signToken({ userId: adminUser._id.toString(), role: 'admin' });

    // 2. Setup Companies
    // Verified Company 1 for Recruiter 1
    const company1 = await Company.create({
      companyName: 'Phase5 Alpha Cloud Tech',
      website: 'https://alphacloud.example.com',
      industry: 'Cloud Computing',
      description: 'Next-gen distributed cloud solutions and serverless systems.',
      location: 'San Jose, CA',
      companySize: '501-1000',
      createdBy: recruiter1User._id,
      recruiters: [recruiter1User._id],
      verificationStatus: 'verified'
    });
    await RecruiterProfile.create({
      user: recruiter1User._id,
      company: company1._id,
      designation: 'Head of Campus Recruiting'
    });

    // Pending Company for Recruiter 3
    const company3 = await Company.create({
      companyName: 'Phase5 Beta Stealth Innovations',
      website: 'https://stealthinnovations.example.com',
      industry: 'AI Research',
      description: 'Stealth AI startup building LLM agents.',
      location: 'Palo Alto, CA',
      companySize: '11-50',
      createdBy: recruiter3User._id,
      recruiters: [recruiter3User._id],
      verificationStatus: 'pending'
    });
    await RecruiterProfile.create({
      user: recruiter3User._id,
      company: company3._id,
      designation: 'Co-founder & Talent Lead'
    });

    // Verified Company 2 for Recruiter 4
    const company4 = await Company.create({
      companyName: 'Phase5 Gamma Security Systems',
      website: 'https://gammasec.example.com',
      industry: 'Cybersecurity',
      description: 'Zero-trust enterprise security platforms.',
      location: 'Austin, TX',
      companySize: '201-500',
      createdBy: recruiter4User._id,
      recruiters: [recruiter4User._id],
      verificationStatus: 'verified'
    });
    await RecruiterProfile.create({
      user: recruiter4User._id,
      company: company4._id,
      designation: 'Talent Partner'
    });

    // Future deadline helper
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 30);

    let job1Id;
    let jobDraftId;

    // --- TEST 1: Recruiter creates job for verified company ---
    console.log('--- 1. Recruiter Creates Job for Verified Company ---');
    const jobPayload1 = {
      title: 'Phase5 Full Stack Software Engineer',
      description: 'We are seeking passionate new-grad full stack engineers to build next-generation scalable cloud services.',
      responsibilities: [
        'Develop frontend interfaces using React and Tailwind',
        'Build and maintain resilient Node.js microservices',
        'Collaborate with agile cross-functional product teams'
      ],
      jobType: 'full-time',
      workMode: 'remote',
      location: 'San Jose, CA',
      salary: '$110,000 - $130,000',
      requiredSkills: ['React', 'Node.js', 'MongoDB', 'Docker'],
      eligibilityCriteria: {
        minCgpa: 7.5,
        eligibleBranches: ['CSE', 'IT', 'ECE'],
        maxBacklogs: 0,
        minTenthPercentage: 70,
        minTwelfthPercentage: 70,
        eligibleGraduationYears: [2026, 2027]
      },
      applicationDeadline: futureDate.toISOString(),
      openings: 5
    };

    const res1 = await request('/jobs', {
      method: 'POST',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify(jobPayload1)
    });

    job1Id = res1.data?.job?._id;
    assert(
      res1.status === 201 &&
        res1.data?.job?.status === 'pending_approval' &&
        res1.data?.job?.openings === 5 &&
        res1.data?.job?.company === company1._id.toString(),
      '1. Recruiter creates job for verified company with default status pending_approval',
      JSON.stringify(res1.data)
    );

    // --- TEST 2: Recruiter creates job as draft ---
    console.log('\n--- 2. Recruiter Creates Job as Draft ---');
    const res2 = await request('/jobs', {
      method: 'POST',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({
        ...jobPayload1,
        title: 'Phase5 Cloud DevOps Intern',
        jobType: 'internship',
        workMode: 'onsite',
        status: 'draft'
      })
    });
    jobDraftId = res2.data?.job?._id;
    assert(
      res2.status === 201 && res2.data?.job?.status === 'draft',
      '2. Recruiter creates job explicitly as draft',
      JSON.stringify(res2.data)
    );

    // --- TEST 3: Recruiter without company cannot create job ---
    console.log('\n--- 3. Recruiter Without Company Rejection ---');
    const res3 = await request('/jobs', {
      method: 'POST',
      headers: { Authorization: `Bearer ${recruiter2Token}` },
      body: JSON.stringify(jobPayload1)
    });
    assert(
      res3.status === 400 && res3.data?.success === false,
      '3. Recruiter without associated company cannot create job (400)',
      JSON.stringify(res3.data)
    );

    // --- TEST 4: Recruiter with pending/rejected company cannot create job ---
    console.log('\n--- 4. Recruiter With Pending Company Rejection ---');
    const res4 = await request('/jobs', {
      method: 'POST',
      headers: { Authorization: `Bearer ${recruiter3Token}` },
      body: JSON.stringify(jobPayload1)
    });
    assert(
      res4.status === 403 && res4.data?.message?.includes('verified'),
      '4. Recruiter with unverified/pending company is forbidden from posting jobs (403)',
      JSON.stringify(res4.data)
    );

    // --- TEST 5: Job creation validation: missing fields ---
    console.log('\n--- 5. Job Creation Validation: Missing Fields ---');
    const res5 = await request('/jobs', {
      method: 'POST',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({
        title: 'Phase5 Incomplete',
        description: 'Short'
      })
    });
    assert(
      res5.status === 400 && res5.data?.success === false,
      '5. Missing required fields or short descriptions return 400 Bad Request',
      JSON.stringify(res5.data)
    );

    // --- TEST 6: Job creation validation: past applicationDeadline ---
    console.log('\n--- 6. Job Creation Validation: Past Deadline ---');
    const pastDate = new Date('2020-01-01');
    const res6 = await request('/jobs', {
      method: 'POST',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({
        ...jobPayload1,
        title: 'Phase5 Past Deadline Job',
        applicationDeadline: pastDate.toISOString()
      })
    });
    assert(
      res6.status === 400 && res6.data?.message?.includes('future'),
      '6. Past application deadline is rejected with 400 Bad Request',
      JSON.stringify(res6.data)
    );

    // --- TEST 7: Job creation validation: invalid eligibility criteria ---
    console.log('\n--- 7. Job Creation Validation: Invalid Criteria ---');
    const res7 = await request('/jobs', {
      method: 'POST',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({
        ...jobPayload1,
        title: 'Phase5 Invalid Criteria',
        eligibilityCriteria: {
          minCgpa: 12.5, // Invalid: > 10
          maxBacklogs: -2
        }
      })
    });
    assert(
      res7.status === 400 && res7.data?.success === false,
      '7. Out-of-bounds eligibility criteria (CGPA > 10, backlogs < 0) return 400',
      JSON.stringify(res7.data)
    );

    // --- TEST 8: Recruiter cannot directly set status to 'published' on creation ---
    console.log('\n--- 8. Security: Prevent Direct Status Override to Published ---');
    const res8 = await request('/jobs', {
      method: 'POST',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({
        ...jobPayload1,
        title: 'Phase5 Tampered Status Job',
        status: 'published'
      })
    });
    assert(
      res8.status === 201 && res8.data?.job?.status === 'pending_approval',
      '8. Recruiter attempting to pass status="published" defaults securely to pending_approval',
      JSON.stringify(res8.data)
    );

    // --- TEST 9: Recruiter gets their company's jobs with pagination ---
    console.log('\n--- 9. Recruiter Retrieves Company Jobs ---');
    const res9 = await request('/recruiters/jobs?status=pending_approval&page=1&limit=10', {
      headers: { Authorization: `Bearer ${recruiter1Token}` }
    });
    assert(
      res9.status === 200 &&
        Array.isArray(res9.data?.jobs) &&
        res9.data.jobs.length >= 2 &&
        res9.data.total >= 2 &&
        res9.data.page === 1,
      '9. Recruiter can list jobs for their company with status filtering and pagination',
      JSON.stringify(res9.data)
    );

    // --- TEST 10: Recruiter can update their job ---
    console.log('\n--- 10. Recruiter Updates Job ---');
    const res10 = await request(`/jobs/${job1Id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({
        title: 'Phase5 Senior Full Stack Engineer',
        salary: '$120,000 - $145,000',
        requiredSkills: ['React', 'Node.js', 'MongoDB', 'AWS', 'Docker']
      })
    });
    assert(
      res10.status === 200 &&
        res10.data?.job?.title === 'Phase5 Senior Full Stack Engineer' &&
        res10.data?.job?.requiredSkills?.includes('AWS'),
      '10. Recruiter successfully updates their job details',
      JSON.stringify(res10.data)
    );

    // --- TEST 11: Security: Updating published job reverts to pending_approval ---
    console.log('\n--- 11. Security: Modifying Published Job Reverts to Pending ---');
    // First, let admin approve job1
    const approveRes = await request(`/admin/jobs/${job1Id}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      approveRes.status === 200 && approveRes.data?.job?.status === 'published',
      '11a. Admin successfully approved job1 to published status',
      JSON.stringify(approveRes.data)
    );

    // Now, recruiter updates published job's title and description
    const modifyPublishedRes = await request(`/jobs/${job1Id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({
        title: 'Phase5 Principal Cloud Architect',
        salary: '$160,000 - $185,000'
      })
    });
    assert(
      modifyPublishedRes.status === 200 &&
        modifyPublishedRes.data?.job?.status === 'pending_approval' &&
        modifyPublishedRes.data?.job?.reviewedBy === null,
      '11. Modifying core details of a published job automatically reverts status to pending_approval',
      JSON.stringify(modifyPublishedRes.data)
    );

    // --- TEST 12: Recruiter cannot update another recruiter's job from a different company ---
    console.log('\n--- 12. Security: Cross-Company Update Protection ---');
    const res12 = await request(`/jobs/${job1Id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${recruiter4Token}` },
      body: JSON.stringify({ title: 'Phase5 Malicious Takeover Title' })
    });
    assert(
      res12.status === 403 && res12.data?.success === false,
      '12. Recruiter from different company is forbidden from modifying another company job (403)',
      JSON.stringify(res12.data)
    );

    // --- TEST 13: Recruiter can close their job ---
    console.log('\n--- 13. Recruiter Closes Job ---');
    const res13 = await request(`/jobs/${job1Id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({ status: 'closed' })
    });
    assert(
      res13.status === 200 && res13.data?.job?.status === 'closed',
      '13. Recruiter can transition job status to closed',
      JSON.stringify(res13.data)
    );

    // --- TEST 14: Recruiter can delete draft or closed job ---
    console.log('\n--- 14. Recruiter Deletes Job ---');
    const res14 = await request(`/jobs/${jobDraftId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${recruiter1Token}` }
    });
    const checkDeleted = await Job.findById(jobDraftId);
    assert(
      res14.status === 200 && checkDeleted === null,
      '14. Recruiter can delete their job successfully',
      JSON.stringify(res14.data)
    );

    // --- TEST 15: Student cannot create job ---
    console.log('\n--- 15. Student Job Creation Denial ---');
    const res15 = await request('/jobs', {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify(jobPayload1)
    });
    assert(
      res15.status === 403,
      '15. Student role is forbidden from creating job postings (403)',
      JSON.stringify(res15.data)
    );

    // --- TEST 16: Student cannot update or delete job ---
    console.log('\n--- 16. Student Job Update/Delete Denial ---');
    const res16a = await request(`/jobs/${job1Id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({ title: 'Hacked by Student' })
    });
    const res16b = await request(`/jobs/${job1Id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assert(
      res16a.status === 403 && res16b.status === 403,
      '16. Student role is forbidden from updating or deleting jobs (403)',
      `PUT: ${res16a.status}, DELETE: ${res16b.status}`
    );

    // Re-open job1 to pending for approval testing
    await Job.findByIdAndUpdate(job1Id, { status: 'pending_approval' });

    // --- TEST 17: Admin gets pending jobs list ---
    console.log('\n--- 17. Admin Pending Jobs Retrieval ---');
    const res17 = await request('/admin/jobs/pending', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      res17.status === 200 &&
        Array.isArray(res17.data?.jobs) &&
        res17.data.jobs.some((j) => j._id === job1Id) &&
        res17.data.jobs[0].company?.companyName !== undefined,
      '17. Admin retrieves pending jobs with populated company and recruiter info',
      JSON.stringify(res17.data)
    );

    // --- TEST 18: Admin approves pending job ---
    console.log('\n--- 18. Admin Approves Job ---');
    const res18 = await request(`/admin/jobs/${job1Id}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      res18.status === 200 &&
        res18.data?.job?.status === 'published' &&
        res18.data?.job?.reviewedBy === adminUser._id.toString() &&
        res18.data?.job?.reviewedAt !== null,
      '18. Admin approves job posting, setting status to published and audit metadata',
      JSON.stringify(res18.data)
    );

    // --- TEST 19: Admin cannot approve job if company is not verified ---
    console.log('\n--- 19. Admin Approval Company Verification Safeguard ---');
    // Create job linked to pending company3
    const unverifiedJob = await Job.create({
      company: company3._id,
      createdBy: recruiter3User._id,
      title: 'Phase5 Stealth AI Researcher',
      description: 'Building autonomous coding intelligence models from scratch.',
      location: 'Palo Alto, CA',
      applicationDeadline: futureDate,
      openings: 2,
      status: 'pending_approval'
    });
    const res19 = await request(`/admin/jobs/${unverifiedJob._id}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      res19.status === 400 && res19.data?.message?.includes('not verified'),
      '19. Admin cannot approve job whose associated company is not verified (400)',
      JSON.stringify(res19.data)
    );

    // --- TEST 20: Admin rejects job without rejectionReason ---
    console.log('\n--- 20. Admin Rejection Reason Requirement ---');
    const res20 = await request(`/admin/jobs/${unverifiedJob._id}/reject`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ rejectionReason: '   ' })
    });
    assert(
      res20.status === 400 && res20.data?.message?.includes('reason is required'),
      '20. Admin cannot reject job without providing non-empty rejectionReason (400)',
      JSON.stringify(res20.data)
    );

    // --- TEST 21: Admin rejects job with rejectionReason ---
    console.log('\n--- 21. Admin Rejects Job with Reason ---');
    const res21 = await request(`/admin/jobs/${unverifiedJob._id}/reject`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ rejectionReason: 'Company documents incomplete and job description vague.' })
    });
    assert(
      res21.status === 200 &&
        res21.data?.job?.status === 'rejected' &&
        res21.data?.job?.rejectionReason === 'Company documents incomplete and job description vague.',
      '21. Admin rejects job with mandatory reason recorded',
      JSON.stringify(res21.data)
    );

    // --- TEST 22: Non-admin cannot approve or reject jobs ---
    console.log('\n--- 22. Non-Admin Review Access Denial ---');
    const res22a = await request(`/admin/jobs/${job1Id}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${recruiter1Token}` }
    });
    const res22b = await request(`/admin/jobs/${job1Id}/reject`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({ rejectionReason: 'Hacker reject' })
    });
    assert(
      res22a.status === 403 && res22b.status === 403,
      '22. Non-admins (recruiters, students) are forbidden from approving or rejecting jobs (403)',
      `Recruiter: ${res22a.status}, Student: ${res22b.status}`
    );

    // Setup additional jobs for public query, filtering & pagination testing
    const futureDate2 = new Date();
    futureDate2.setDate(futureDate2.getDate() + 45);

    const publishedJob2 = await Job.create({
      company: company4._id,
      createdBy: recruiter4User._id,
      title: 'Phase5 Cybersecurity Analyst',
      description: 'Defend enterprise infrastructure and conduct penetration testing.',
      jobType: 'full-time',
      workMode: 'hybrid',
      location: 'Austin, TX',
      salary: '$95,000 - $115,000',
      requiredSkills: ['Python', 'Wireshark', 'Linux', 'Network Security'],
      eligibilityCriteria: {
        minCgpa: 6.5,
        eligibleBranches: ['CSE', 'IT', 'Cybersecurity'],
        maxBacklogs: 1,
        minTenthPercentage: 60,
        minTwelfthPercentage: 60,
        eligibleGraduationYears: [2026]
      },
      applicationDeadline: futureDate2,
      openings: 3,
      status: 'published'
    });

    const publishedJob3 = await Job.create({
      company: company1._id,
      createdBy: recruiter1User._id,
      title: 'Phase5 Frontend UI Developer Intern',
      description: 'Build responsive web apps using React, Tailwind CSS, and TypeScript.',
      jobType: 'internship',
      workMode: 'remote',
      location: 'San Jose, CA',
      stipend: '$35/hour',
      requiredSkills: ['React', 'TypeScript', 'Tailwind', 'CSS'],
      eligibilityCriteria: {
        minCgpa: 7.0,
        eligibleBranches: ['CSE', 'IT'],
        maxBacklogs: 0,
        minTenthPercentage: 65,
        minTwelfthPercentage: 65,
        eligibleGraduationYears: [2026, 2027]
      },
      applicationDeadline: futureDate2,
      openings: 2,
      status: 'published'
    });

    // --- TEST 23: Public/Student listing returns only published jobs ---
    console.log('\n--- 23. Public Listing Status Isolation ---');
    const res23 = await request('/jobs');
    const allPublished = res23.data?.jobs?.every((j) => j.status === 'published');
    const containsDraftOrRejected = res23.data?.jobs?.some(
      (j) => j.status === 'draft' || j.status === 'rejected' || j.status === 'pending_approval' || j.status === 'closed'
    );
    assert(
      res23.status === 200 && allPublished === true && containsDraftOrRejected === false,
      '23. Public/Student job listings exclusively return published jobs',
      JSON.stringify(res23.data?.jobs?.map((j) => ({ title: j.title, status: j.status })))
    );

    // --- TEST 24: Public/Student listing excludes jobs with expired deadlines ---
    console.log('\n--- 24. Public Listing Excludes Expired Deadlines ---');
    const expiredJob = await Job.create({
      company: company1._id,
      createdBy: recruiter1User._id,
      title: 'Phase5 Expired Software Tester',
      description: 'Legacy QA job that closed in the past.',
      location: 'San Jose, CA',
      applicationDeadline: new Date('2024-01-01'), // Expired
      openings: 1,
      status: 'published'
    });
    const res24 = await request('/jobs');
    const containsExpired = res24.data?.jobs?.some((j) => j._id === expiredJob._id.toString());
    assert(
      res24.status === 200 && containsExpired === false,
      '24. Public listings automatically exclude jobs past their application deadline',
      `Found expired in listings: ${containsExpired}`
    );

    // --- TEST 25: Public/Student listing search by keyword/skill ---
    console.log('\n--- 25. Public Listing Keyword/Skill Search ---');
    const res25 = await request('/jobs?search=Cybersecurity');
    assert(
      res25.status === 200 &&
        res25.data?.jobs?.length >= 1 &&
        res25.data.jobs.some((j) => j.title.includes('Cybersecurity')),
      '25. Public search query accurately filters jobs by keyword / title / skills',
      JSON.stringify(res25.data?.jobs?.map((j) => j.title))
    );

    // --- TEST 26: Public/Student listing filter by jobType & workMode ---
    console.log('\n--- 26. Public Listing JobType & WorkMode Filter ---');
    const res26 = await request('/jobs?jobType=internship&workMode=remote');
    assert(
      res26.status === 200 &&
        res26.data?.jobs?.every((j) => j.jobType === 'internship' && j.workMode === 'remote') &&
        res26.data.jobs.length >= 1,
      '26. Public listings accurately filter by jobType and workMode',
      JSON.stringify(res26.data?.jobs?.map((j) => ({ title: j.title, type: j.jobType, mode: j.workMode })))
    );

    // --- TEST 27: Public/Student listing pagination ---
    console.log('\n--- 27. Public Listing Pagination ---');
    const res27 = await request('/jobs?page=1&limit=2');
    assert(
      res27.status === 200 &&
        res27.data?.jobs?.length <= 2 &&
        res27.data?.page === 1 &&
        res27.data?.limit === 2 &&
        res27.data?.total >= 3 &&
        res27.data?.totalPages >= 2,
      '27. Public listings calculate pagination metadata correctly (page, limit, total, totalPages)',
      JSON.stringify({ page: res27.data?.page, limit: res27.data?.limit, total: res27.data?.total, totalPages: res27.data?.totalPages })
    );

    // --- TEST 28: Job detail endpoint authorization ---
    console.log('\n--- 28. Job Detail Authorization & Data Scrubbing ---');
    // Public/student accesses published job
    const res28a = await request(`/jobs/${publishedJob2._id}`, {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    // Public/student accesses rejected job
    const res28b = await request(`/jobs/${unverifiedJob._id}`, {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    // Recruiter 3 accesses their own rejected job
    const res28c = await request(`/jobs/${unverifiedJob._id}`, {
      headers: { Authorization: `Bearer ${recruiter3Token}` }
    });
    // Admin accesses rejected job
    const res28d = await request(`/jobs/${unverifiedJob._id}`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });

    assert(
      res28a.status === 200 &&
        res28a.data?.job?.reviewedBy === undefined && // scrubbed
        res28a.data?.job?.rejectionReason === undefined && // scrubbed
        res28b.status === 403 && // denied student for rejected job
        res28c.status === 200 && // allowed owning recruiter
        res28c.data?.job?.rejectionReason !== undefined && // visible to recruiter
        res28d.status === 200 && // allowed admin
        res28d.data?.job?.rejectionReason !== undefined,
      '28. Job detail enforces strict role authorization and sensitive field scrubbing',
      `28a: ${res28a.status}, 28b: ${res28b.status}, 28c: ${res28c.status}, 28d: ${res28d.status}`
    );

    // Clean up created records
    await User.deleteMany({ email: /test_phase5_.*@placemate\.edu/i });
    await Company.deleteMany({ companyName: /Phase5/i });
    await Job.deleteMany({ title: /Phase5/i });

    // Print summary
    console.log('\n=============================================================');
    const passed = results.filter((r) => r.passed).length;
    const failed = results.filter((r) => !r.passed).length;
    console.log(`📊 Phase 5 Job Test Summary: ${passed}/${results.length} Passed (${failed} Failed)`);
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
