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

const TEST_PORT = 5007;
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
  console.log('🚀 Running PlaceMate Phase 8 Recruiter Applications Test Suite');
  console.log('=============================================================\n');

  try {
    await connectDB();

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(TEST_PORT, resolve));
    console.log(`📡 Recruiter Applications test server running on port ${TEST_PORT}\n`);

    // Clean up test data for phase 8
    await User.deleteMany({ email: /test_phase8_.*@placemate\.edu/i });
    await Company.deleteMany({ companyName: /Phase8/i });
    await Job.deleteMany({ title: /Phase8/i });
    await Application.deleteMany({});

    // 1. Setup Recruiter 1 & Company A (Apex Cloud Corp)
    const recruiter1User = await User.create({
      name: 'Phase8 Recruiter One',
      email: 'test_phase8_recruiter1@placemate.edu',
      passwordHash: '$2a$12$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH',
      role: 'recruiter',
      isActive: true
    });
    const recruiter1Token = signToken({ userId: recruiter1User._id.toString(), role: 'recruiter' });

    const companyA = await Company.create({
      companyName: 'Phase8 Apex Cloud Corp',
      website: 'https://apexcloud.example.com',
      industry: 'Cloud Infrastructure',
      description: 'Distributed cloud storage & computing systems.',
      location: 'Hyderabad, IN',
      companySize: '501-1000',
      createdBy: recruiter1User._id,
      recruiters: [recruiter1User._id],
      verificationStatus: 'verified'
    });
    await RecruiterProfile.create({
      user: recruiter1User._id,
      designation: 'Director of Campus Hiring',
      phoneNumber: '9876543210',
      company: companyA._id
    });

    // 2. Setup Recruiter 2 & Company B (Beacon Media Labs) - Unrelated company
    const recruiter2User = await User.create({
      name: 'Phase8 Recruiter Two',
      email: 'test_phase8_recruiter2@placemate.edu',
      passwordHash: '$2a$12$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH',
      role: 'recruiter',
      isActive: true
    });
    const recruiter2Token = signToken({ userId: recruiter2User._id.toString(), role: 'recruiter' });

    const companyB = await Company.create({
      companyName: 'Phase8 Beacon Media Labs',
      website: 'https://beaconmedia.example.com',
      industry: 'Media & Entertainment',
      description: 'Digital streaming architecture.',
      location: 'Mumbai, IN',
      companySize: '201-500',
      createdBy: recruiter2User._id,
      recruiters: [recruiter2User._id],
      verificationStatus: 'verified'
    });
    await RecruiterProfile.create({
      user: recruiter2User._id,
      designation: 'Talent Acquisition Partner',
      phoneNumber: '9876543211',
      company: companyB._id
    });

    // 3. Setup Students
    // Student 1: John Doe
    const student1User = await User.create({
      name: 'Phase8 John Doe',
      email: 'test_phase8_johndoe@placemate.edu',
      passwordHash: '$2a$12$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH',
      role: 'student',
      isActive: true
    });
    const student1Token = signToken({ userId: student1User._id.toString(), role: 'student' });
    const student1Profile = await StudentProfile.create({
      user: student1User._id,
      phoneNumber: '9876543221',
      collegeName: 'National Institute of Engineering',
      degree: 'B.Tech',
      branch: 'CSE',
      graduationYear: 2026,
      cgpa: 8.9,
      tenthPercentage: 89.0,
      twelfthPercentage: 87.5,
      activeBacklogs: 0,
      skills: ['React', 'Node.js', 'PostgreSQL', 'Docker'],
      projects: [
        {
          title: 'Distributed File Store',
          description: 'High throughput chunk-based storage service',
          techStack: ['Node.js', 'Go']
        }
      ],
      resume: {
        url: 'https://storage.placemate.edu/resumes/john_doe.pdf',
        originalName: 'JohnDoe_CV.pdf',
        uploadedAt: new Date()
      },
      academicVerificationStatus: 'verified'
    });

    // Student 2: Jane Smith
    const student2User = await User.create({
      name: 'Phase8 Jane Smith',
      email: 'test_phase8_janesmith@placemate.edu',
      passwordHash: '$2a$12$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH',
      role: 'student',
      isActive: true
    });
    const student2Token = signToken({ userId: student2User._id.toString(), role: 'student' });
    const student2Profile = await StudentProfile.create({
      user: student2User._id,
      phoneNumber: '9876543222',
      collegeName: 'National Institute of Engineering',
      degree: 'B.Tech',
      branch: 'IT',
      graduationYear: 2026,
      cgpa: 8.2,
      tenthPercentage: 82.0,
      twelfthPercentage: 81.0,
      activeBacklogs: 0,
      skills: ['Python', 'AWS', 'Kubernetes'],
      academicVerificationStatus: 'unverified'
    });

    // Student 3: Bob Martin
    const student3User = await User.create({
      name: 'Phase8 Bob Martin',
      email: 'test_phase8_bobmartin@placemate.edu',
      passwordHash: '$2a$12$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH',
      role: 'student',
      isActive: true
    });
    const student3Profile = await StudentProfile.create({
      user: student3User._id,
      phoneNumber: '9876543223',
      collegeName: 'National Institute of Engineering',
      degree: 'B.Tech',
      branch: 'ECE',
      graduationYear: 2026,
      cgpa: 7.8,
      tenthPercentage: 78.0,
      twelfthPercentage: 76.0,
      activeBacklogs: 0,
      skills: ['Embedded C', 'RTOS', 'Python'],
      academicVerificationStatus: 'unverified'
    });

    // 4. Setup Jobs
    // Job 1 (Company A)
    const futureDeadline = new Date(Date.now() + 20 * 86400000);
    const jobA = await Job.create({
      company: companyA._id,
      createdBy: recruiter1User._id,
      title: 'Phase8 Cloud Platform Engineer',
      description: 'Build fault-tolerant distributed infrastructure services.',
      location: 'Hyderabad, IN',
      jobType: 'full-time',
      workMode: 'hybrid',
      salary: '16 LPA',
      applicationDeadline: futureDeadline,
      openings: 3,
      status: 'published',
      eligibilityCriteria: {
        minCgpa: 7.5,
        eligibleBranches: ['CSE', 'IT', 'ECE'],
        maxBacklogs: 0,
        eligibleGraduationYears: [2026]
      }
    });

    // Job 2 (Company B)
    const jobB = await Job.create({
      company: companyB._id,
      createdBy: recruiter2User._id,
      title: 'Phase8 Streaming Video Engineer',
      description: 'HLS video pipelines and low latency codecs.',
      location: 'Mumbai, IN',
      jobType: 'full-time',
      workMode: 'onsite',
      salary: '15 LPA',
      applicationDeadline: futureDeadline,
      openings: 2,
      status: 'published',
      eligibilityCriteria: {
        minCgpa: 7.0,
        eligibleBranches: ['CSE', 'IT']
      }
    });

    // 5. Seed Applications for Job A
    // Application 1: Student 1 for Job A (status: applied)
    const app1 = await Application.create({
      student: student1User._id,
      studentProfile: student1Profile._id,
      job: jobA._id,
      status: 'applied',
      appliedAt: new Date(Date.now() - 3600000),
      resume: {
        url: student1Profile.resume.url,
        originalName: student1Profile.resume.originalName
      },
      coverLetter: 'I would love to contribute to Apex Cloud infrastructure.',
      statusHistory: [
        {
          previousStatus: null,
          status: 'applied',
          changedBy: student1User._id,
          changedAt: new Date(Date.now() - 3600000),
          reason: 'Application submitted by candidate'
        }
      ]
    });

    // Application 2: Student 2 for Job A (status: applied)
    const app2 = await Application.create({
      student: student2User._id,
      studentProfile: student2Profile._id,
      job: jobA._id,
      status: 'applied',
      appliedAt: new Date(Date.now() - 1800000),
      coverLetter: 'Interested in cloud operations.',
      statusHistory: [
        {
          previousStatus: null,
          status: 'applied',
          changedBy: student2User._id,
          changedAt: new Date(Date.now() - 1800000),
          reason: 'Application submitted by candidate'
        }
      ]
    });

    // Application 3: Student 3 for Job A (status: applied)
    const app3 = await Application.create({
      student: student3User._id,
      studentProfile: student3Profile._id,
      job: jobA._id,
      status: 'applied',
      appliedAt: new Date(),
      statusHistory: [
        {
          previousStatus: null,
          status: 'applied',
          changedBy: student3User._id,
          changedAt: new Date(),
          reason: 'Application submitted by candidate'
        }
      ]
    });

    // Application 4: Student 1 for Job B (Company B)
    const app4 = await Application.create({
      student: student1User._id,
      studentProfile: student1Profile._id,
      job: jobB._id,
      status: 'applied',
      appliedAt: new Date(),
      statusHistory: [
        {
          previousStatus: null,
          status: 'applied',
          changedBy: student1User._id,
          changedAt: new Date(),
          reason: 'Application submitted by candidate'
        }
      ]
    });

    // --- TEST 1: Authorized recruiter retrieves applications for their job ---
    console.log('--- 1. Authorized Recruiter Job Applications Retrieval ---');
    const res1 = await request(`/recruiters/jobs/${jobA._id}/applications`, {
      headers: { Authorization: `Bearer ${recruiter1Token}` }
    });
    assert(
      res1.status === 200 &&
      res1.data?.success === true &&
      res1.data?.applications?.length === 3 &&
      res1.data?.total === 3,
      '1. Authorized recruiter retrieves applications for their job (count: 3)',
      JSON.stringify({ total: res1.data?.total, appsLength: res1.data?.applications?.length })
    );

    // --- TEST 2: Recruiter cannot access applications for another company's job ---
    console.log('\n--- 2. Cross-Company Job Applications Access Denial ---');
    const res2 = await request(`/recruiters/jobs/${jobB._id}/applications`, {
      headers: { Authorization: `Bearer ${recruiter1Token}` }
    });
    assert(
      res2.status === 403 && res2.data?.success === false,
      '2. Recruiter 1 cannot access applications for Company B job (403 Forbidden)',
      JSON.stringify(res2.data)
    );

    // --- TEST 3: Unauthenticated access is rejected ---
    console.log('\n--- 3. Unauthenticated Access Rejection ---');
    const res3 = await request(`/recruiters/jobs/${jobA._id}/applications`);
    assert(
      res3.status === 401 && res3.data?.success === false,
      '3. Unauthenticated access returns 401 Unauthorized',
      JSON.stringify(res3.data)
    );

    // --- TEST 4: Student cannot access recruiter application-management endpoints ---
    console.log('\n--- 4. Student Role Access Denial ---');
    const res4 = await request(`/recruiters/jobs/${jobA._id}/applications`, {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    assert(
      res4.status === 403 && res4.data?.success === false,
      '4. Student role is forbidden from recruiter application-management endpoints (403)',
      JSON.stringify(res4.data)
    );

    // --- TEST 5: Recruiter can retrieve an authorized candidate's details ---
    console.log('\n--- 5. Candidate Details Retrieval by Authorized Recruiter ---');
    const res5 = await request(`/recruiters/applications/${app1._id}`, {
      headers: { Authorization: `Bearer ${recruiter1Token}` }
    });
    assert(
      res5.status === 200 &&
      res5.data?.success === true &&
      res5.data?.application?.student?.name === 'Phase8 John Doe' &&
      res5.data?.application?.studentProfile?.branch === 'CSE' &&
      res5.data?.application?.resume?.url === student1Profile.resume.url,
      '5. Recruiter can retrieve authorized candidate details (academics, skills, resume)',
      JSON.stringify(res5.data?.application?.student)
    );

    // --- TEST 6: Unauthorized recruiter cannot retrieve another company's candidate details ---
    console.log('\n--- 6. Cross-Company Candidate Details Access Denial ---');
    const res6 = await request(`/recruiters/applications/${app4._id}`, {
      headers: { Authorization: `Bearer ${recruiter1Token}` }
    });
    assert(
      res6.status === 403 && res6.data?.success === false,
      '6. Recruiter 1 cannot retrieve candidate details for Company B job application (403)',
      JSON.stringify(res6.data)
    );

    // --- TEST 7: Recruiter can transition applied to under_review ---
    console.log('\n--- 7. Transition: applied -> under_review ---');
    const res7 = await request(`/recruiters/applications/${app1._id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({ status: 'under_review' })
    });
    assert(
      res7.status === 200 &&
      res7.data?.application?.status === 'under_review' &&
      res7.data?.application?.statusHistory?.some((h) => h.status === 'under_review' && h.previousStatus === 'applied'),
      '7. Recruiter successfully transitions application from "applied" to "under_review"',
      JSON.stringify(res7.data?.application?.status)
    );

    // --- TEST 8: Recruiter can shortlist an eligible application from an allowed status ---
    console.log('\n--- 8. Transition: under_review -> shortlisted ---');
    const res8 = await request(`/recruiters/applications/${app1._id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({ status: 'shortlisted', reason: 'Strong project portfolio and CGPA' })
    });
    assert(
      res8.status === 200 &&
      res8.data?.application?.status === 'shortlisted' &&
      res8.data?.application?.statusHistory?.some((h) => h.status === 'shortlisted' && h.previousStatus === 'under_review'),
      '8. Recruiter successfully shortlists application from "under_review" to "shortlisted"',
      JSON.stringify(res8.data?.application?.status)
    );

    // Also test direct shortlisting from 'applied' on app2
    const res8b = await request(`/recruiters/applications/${app2._id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({ status: 'shortlisted' })
    });
    assert(
      res8b.status === 200 && res8b.data?.application?.status === 'shortlisted',
      '8b. Recruiter successfully shortlists directly from "applied" to "shortlisted"',
      JSON.stringify(res8b.data?.application?.status)
    );

    // --- TEST 9: Recruiter can reject an application with a reason ---
    console.log('\n--- 9. Transition: shortlisted -> rejected with Reason ---');
    const rejectionReasonText = 'Candidate did not meet required technical stack threshold';
    const res9 = await request(`/recruiters/applications/${app2._id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({
        status: 'rejected',
        reason: rejectionReasonText
      })
    });
    assert(
      res9.status === 200 &&
      res9.data?.application?.status === 'rejected' &&
      res9.data?.application?.statusHistory?.some((h) => h.status === 'rejected' && h.reason === rejectionReasonText),
      '9. Recruiter rejects application with mandatory/optional audit reason',
      JSON.stringify(res9.data?.application?.status)
    );

    // --- TEST 10: Recruiter can select a shortlisted candidate ---
    console.log('\n--- 10. Transition: shortlisted -> selected ---');
    const res10 = await request(`/recruiters/applications/${app1._id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({ status: 'selected', reason: 'Cleared all rounds and accepted offer' })
    });
    assert(
      res10.status === 200 &&
      res10.data?.application?.status === 'selected' &&
      res10.data?.application?.statusHistory?.some((h) => h.status === 'selected' && h.previousStatus === 'shortlisted'),
      '10. Recruiter successfully transitions shortlisted candidate to "selected" (final offer)',
      JSON.stringify(res10.data?.application?.status)
    );

    // --- TEST 11: Invalid status transitions are rejected ---
    console.log('\n--- 11. Invalid Status Transition Rejections ---');
    // 11a: Attempting to select directly from 'applied' (app3 is still 'applied')
    const res11a = await request(`/recruiters/applications/${app3._id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({ status: 'selected' })
    });

    // 11b: Attempting to revert from 'selected' (terminal status) to 'applied' or 'shortlisted'
    const res11b = await request(`/recruiters/applications/${app1._id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({ status: 'shortlisted' })
    });

    // 11c: Attempting to revert from 'rejected' (terminal status)
    const res11c = await request(`/recruiters/applications/${app2._id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({ status: 'under_review' })
    });

    // 11d: Recruiter attempting to transition to 'withdrawn'
    const res11d = await request(`/recruiters/applications/${app3._id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({ status: 'withdrawn' })
    });

    assert(
      res11a.status === 400 &&
      res11b.status === 400 &&
      res11c.status === 400 &&
      res11d.status === 400,
      '11. Invalid status transitions rejected (applied->selected: 400, terminal->shortlisted: 400, to withdrawn: 400)',
      `11a: ${res11a.status}, 11b: ${res11b.status}, 11c: ${res11c.status}, 11d: ${res11d.status}`
    );

    // --- TEST 12: Student cannot change their application status ---
    console.log('\n--- 12. Student Decision Endpoint Access Denial ---');
    const res12 = await request(`/recruiters/applications/${app3._id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({ status: 'shortlisted' })
    });
    assert(
      res12.status === 403 && res12.data?.success === false,
      '12. Student role cannot access status update decision endpoint (403 Forbidden)',
      JSON.stringify(res12.data)
    );

    // --- TEST 13: Recruiter cannot manipulate student or job references (Mass assignment) ---
    console.log('\n--- 13. Mass-Assignment Tamper Resistance ---');
    const fakeStudentId = new mongoose.Types.ObjectId().toString();
    const fakeJobId = new mongoose.Types.ObjectId().toString();
    const res13 = await request(`/recruiters/applications/${app3._id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({
        status: 'under_review',
        student: fakeStudentId,
        job: fakeJobId,
        appliedAt: new Date(2020, 1, 1)
      })
    });
    const refreshedApp3 = await Application.findById(app3._id);
    assert(
      res13.status === 200 &&
      refreshedApp3.student.toString() === student3User._id.toString() &&
      refreshedApp3.job.toString() === jobA._id.toString(),
      '13. Recruiter cannot manipulate immutable student or job references via mass assignment',
      `Student unchanged: ${refreshedApp3.student.toString() === student3User._id.toString()}`
    );

    // --- TEST 14: Rejection reason and status history are stored correctly ---
    console.log('\n--- 14. Status History & Rejection Reason Audit Verification ---');
    const recheckedApp2 = await Application.findById(app2._id).populate('statusHistory.changedBy', 'name role');
    const rejectHistoryEntry = recheckedApp2.statusHistory.find((h) => h.status === 'rejected');
    assert(
      recheckedApp2.rejectionReason === rejectionReasonText &&
      rejectHistoryEntry !== undefined &&
      rejectHistoryEntry.previousStatus === 'shortlisted' &&
      rejectHistoryEntry.changedBy?.role === 'recruiter',
      '14. Audit history verifies previousStatus, newStatus, timestamp, authorized actor, and reason',
      JSON.stringify(rejectHistoryEntry)
    );

    // --- TEST 15: Application summary counts are accurate ---
    console.log('\n--- 15. Aggregated Application Summary Verification ---');
    const res15 = await request(`/recruiters/jobs/${jobA._id}/application-summary`, {
      headers: { Authorization: `Bearer ${recruiter1Token}` }
    });
    // app1 is selected, app2 is rejected, app3 is under_review
    assert(
      res15.status === 200 &&
      res15.data?.summary?.total === 3 &&
      res15.data?.summary?.selected === 1 &&
      res15.data?.summary?.rejected === 1 &&
      res15.data?.summary?.under_review === 1 &&
      res15.data?.summary?.applied === 0,
      '15. Aggregated summary counts match exact database records (total: 3, selected: 1, rejected: 1, under_review: 1)',
      JSON.stringify(res15.data?.summary)
    );

    // --- TEST 16: Pagination works correctly on recruiter applications ---
    console.log('\n--- 16. Recruiter Applications Pagination ---');
    const res16 = await request(`/recruiters/jobs/${jobA._id}/applications?page=1&limit=2`, {
      headers: { Authorization: `Bearer ${recruiter1Token}` }
    });
    assert(
      res16.status === 200 &&
      res16.data?.applications?.length === 2 &&
      res16.data?.page === 1 &&
      res16.data?.limit === 2 &&
      res16.data?.total === 3 &&
      res16.data?.totalPages === 2,
      '16. Pagination works correctly (limit: 2, total: 3, totalPages: 2)',
      JSON.stringify({ limit: res16.data?.limit, total: res16.data?.total, totalPages: res16.data?.totalPages })
    );

    // --- TEST 17: Status filtering works correctly ---
    console.log('\n--- 17. Status Filtering on Candidate Applications ---');
    const res17 = await request(`/recruiters/jobs/${jobA._id}/applications?status=selected`, {
      headers: { Authorization: `Bearer ${recruiter1Token}` }
    });
    assert(
      res17.status === 200 &&
      res17.data?.applications?.length === 1 &&
      res17.data?.applications[0]?.status === 'selected' &&
      res17.data?.applications[0]?.student?.name === 'Phase8 John Doe',
      '17. Status filtering (?status=selected) returns only matching selected applications',
      `Count: ${res17.data?.applications?.length}`
    );

    // --- TEST 18: Search returns only authorized results ---
    console.log('\n--- 18. Candidate Search for Authorized Job ---');
    const res18 = await request(`/recruiters/jobs/${jobA._id}/applications?search=Doe`, {
      headers: { Authorization: `Bearer ${recruiter1Token}` }
    });
    assert(
      res18.status === 200 &&
      res18.data?.applications?.length === 1 &&
      res18.data?.applications[0]?.student?.name === 'Phase8 John Doe',
      '18. Search by student name ("Doe") returns matching candidate for authorized job',
      `Found: ${res18.data?.applications[0]?.student?.name}`
    );

    // --- TEST 19: Sensitive information is excluded from API responses ---
    console.log('\n--- 19. Scrubbing of Sensitive Information ---');
    const res19 = await request(`/recruiters/applications/${app1._id}`, {
      headers: { Authorization: `Bearer ${recruiter1Token}` }
    });
    const serialized = JSON.stringify(res19.data);
    const containsPassword = serialized.includes('passwordHash');
    const containsToken = serialized.includes('token') && !serialized.includes('applicationDeadline');
    assert(
      res19.status === 200 && !containsPassword && !containsToken,
      '19. Responses completely scrub password hashes and authentication tokens',
      `containsPassword: ${containsPassword}`
    );

    // --- TEST 20: Invalid application IDs return appropriate errors ---
    console.log('\n--- 20. Invalid ObjectId Format Handling ---');
    const res20a = await request('/recruiters/applications/invalid-id-xyz', {
      headers: { Authorization: `Bearer ${recruiter1Token}` }
    });
    const res20b = await request('/recruiters/applications/invalid-id-xyz/status', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({ status: 'shortlisted' })
    });
    assert(
      res20a.status === 400 && res20b.status === 400,
      '20. Invalid application ID format returns 400 Bad Request on GET and PATCH',
      `GET: ${res20a.status}, PATCH: ${res20b.status}`
    );

    // --- TEST 21: Student tracking reflects recruiter status changes ---
    console.log('\n--- 21. Real-time Synchronization with Student View ---');
    const res21 = await request(`/applications/${app1._id}`, {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    assert(
      res21.status === 200 &&
      res21.data?.application?.status === 'selected' &&
      res21.data?.application?.statusHistory?.length >= 3,
      '21. Student application tracking immediately reflects recruiter status change to "selected"',
      `Status in student view: ${res21.data?.application?.status}`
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
    console.log(`📊 Phase 8 Recruiter Applications Test Summary: ${passed}/${results.length} Passed (${failed} Failed)`);
    console.log('=============================================================\n');

    process.exit(failed > 0 ? 1 : 0);
  }
};

runTests();
