import http from 'http';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import app from '../app.js';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import RecruiterProfile from '../models/RecruiterProfile.js';
import Company from '../models/Company.js';

dotenv.config();

const TEST_PORT = 5003;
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
  console.log('\n=============================================================');
  console.log('🚀 Running PlaceMate Phase 4 Recruiter & Company Test Suite');
  console.log('=============================================================\n');

  try {
    await connectDB();

    // Start HTTP test server
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(TEST_PORT, resolve));
    console.log(`📡 Recruiter & Company test server running on port ${TEST_PORT}\n`);

    // Clean up test data
    await User.deleteMany({ email: /test_phase4_.*@placemate\.edu/i });
    await Company.deleteMany({ companyName: /Phase4/i });
    await RecruiterProfile.deleteMany({});

    // Register Student
    const studentRes = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Phase4 Student',
        email: 'test_phase4_student@placemate.edu',
        password: 'Password123!',
        role: 'student'
      })
    });
    const studentToken = studentRes.data?.token;

    // Register Recruiter 1
    const recruiter1Res = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Sarah HR Lead',
        email: 'test_phase4_recruiter1@placemate.edu',
        password: 'Password123!',
        role: 'recruiter'
      })
    });
    const recruiter1Token = recruiter1Res.data?.token;

    // Register Recruiter 2
    const recruiter2Res = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'David Tech Recruiter',
        email: 'test_phase4_recruiter2@placemate.edu',
        password: 'Password123!',
        role: 'recruiter'
      })
    });
    const recruiter2Token = recruiter2Res.data?.token;

    // Create / fetch Admin user
    let admin = await User.findOne({ email: 'test_phase4_admin@placemate.edu' });
    if (!admin) {
      admin = await User.create({
        name: 'Faculty Placement Officer',
        email: 'test_phase4_admin@placemate.edu',
        passwordHash: '$2a$12$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH',
        role: 'admin',
        isActive: true
      });
    }

    // Login as admin to get token
    const adminLoginRes = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: 'admin@placemate.edu',
        password: 'SuperAdminPass2026!'
      })
    });
    const adminToken = adminLoginRes.data?.token;

    // 1. Recruiter profile creation and update
    console.log('--- 1. Recruiter Profile Creation & Update ---');
    const getRecProfileRes = await request('/recruiters/profile', {
      headers: { Authorization: `Bearer ${recruiter1Token}` }
    });

    const updateRecProfileRes = await request('/recruiters/profile', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({
        designation: 'Senior Talent Acquisition Lead',
        phoneNumber: '+1-555-987-6543'
      })
    });

    assert(
      getRecProfileRes.status === 200 &&
        updateRecProfileRes.status === 200 &&
        updateRecProfileRes.data?.profile?.designation === 'Senior Talent Acquisition Lead' &&
        updateRecProfileRes.data?.profile?.phoneNumber === '+1-555-987-6543',
      '1. Recruiter profile is automatically initialized and updated safely',
      JSON.stringify(updateRecProfileRes.data)
    );

    // 2. Company creation (sets status to 'pending', links recruiter)
    console.log('\n--- 2. Company Creation ---');
    const companyPayload = {
      companyName: 'Phase4 Nexus Systems',
      website: 'https://nexus.systems.example',
      industry: 'Software & Cloud Infrastructure',
      description: 'Building high-scale distributed systems and enterprise software.',
      location: 'San Francisco, CA',
      companySize: '501-1000'
    };

    const createCompanyRes = await request('/companies', {
      method: 'POST',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify(companyPayload)
    });

    const companyId = createCompanyRes.data?.company?._id;
    assert(
      createCompanyRes.status === 201 &&
        createCompanyRes.data?.company?.verificationStatus === 'pending' &&
        createCompanyRes.data?.company?.companyName === 'Phase4 Nexus Systems' &&
        createCompanyRes.data?.company?.recruiters?.length === 1,
      '2. Recruiter creates company with status "pending" and automatic recruiter association',
      JSON.stringify(createCompanyRes.data)
    );

    // Verify company is linked to recruiter's profile
    const checkRecProfile = await request('/recruiters/profile', {
      headers: { Authorization: `Bearer ${recruiter1Token}` }
    });
    assert(
      checkRecProfile.data?.profile?.company?._id === companyId,
      '2b. Recruiter profile is automatically linked to the newly created company',
      JSON.stringify(checkRecProfile.data?.profile?.company)
    );

    // 3. Duplicate company name submission rejection (409 Conflict)
    console.log('\n--- 3. Duplicate Company Registration ---');
    const duplicateRes = await request('/companies', {
      method: 'POST',
      headers: { Authorization: `Bearer ${recruiter2Token}` },
      body: JSON.stringify({
        companyName: 'phase4 nexus systems', // Lowercase test for case-insensitive match
        website: 'https://other-nexus.example',
        industry: 'IT',
        description: 'Duplicate attempt',
        location: 'New York, NY'
      })
    });

    assert(
      duplicateRes.status === 409,
      '3. Rejection of duplicate company name returns 409 Conflict',
      `Got status ${duplicateRes.status}`
    );

    // 4. Unauthenticated access rejection (401)
    console.log('\n--- 4. Unauthenticated Access Denial ---');
    const unauthRes1 = await request('/recruiters/profile');
    const unauthRes2 = await request('/companies/my');
    const unauthRes3 = await request('/admin/companies');

    assert(
      unauthRes1.status === 401 && unauthRes2.status === 401 && unauthRes3.status === 401,
      '4. Unauthenticated requests to recruiter and company routes return 401 Unauthorized',
      `Recruiter: ${unauthRes1.status}, Company: ${unauthRes2.status}, Admin: ${unauthRes3.status}`
    );

    // 5. Student access denial to recruiter & admin endpoints (403)
    console.log('\n--- 5. Student Role Access Denial ---');
    const studentToRecruiter = await request('/recruiters/profile', {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    const studentToCompanyCreate = await request('/companies', {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify(companyPayload)
    });
    const studentToAdmin = await request('/admin/companies', {
      headers: { Authorization: `Bearer ${studentToken}` }
    });

    assert(
      studentToRecruiter.status === 403 &&
        studentToCompanyCreate.status === 403 &&
        studentToAdmin.status === 403,
      '5. Student role is denied access to recruiter and admin company management endpoints (403 Forbidden)',
      `Recruiter: ${studentToRecruiter.status}, Create: ${studentToCompanyCreate.status}, Admin: ${studentToAdmin.status}`
    );

    // 6. Recruiter access denial to admin verification endpoint (403)
    console.log('\n--- 6. Recruiter Denial on Admin Endpoints ---');
    const recruiterToAdminList = await request('/admin/companies', {
      headers: { Authorization: `Bearer ${recruiter1Token}` }
    });
    const recruiterToVerify = await request(`/admin/companies/${companyId}/verify`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({ status: 'verified' })
    });

    assert(
      recruiterToAdminList.status === 403 && recruiterToVerify.status === 403,
      '6. Recruiter is denied access to admin company verification endpoints (403 Forbidden)',
      `List: ${recruiterToAdminList.status}, Verify: ${recruiterToVerify.status}`
    );

    // 7. Recruiter attempting to change company verification status directly
    console.log('\n--- 7. Mass Assignment Tamper Resistance ---');
    const tamperRes = await request('/companies/my', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({
        verificationStatus: 'verified', // Tamper attempt
        verificationNotes: 'Hacked verification'
      })
    });

    assert(
      tamperRes.status === 200 && tamperRes.data?.company?.verificationStatus === 'pending',
      '7. Direct attempts by recruiter to set verificationStatus to "verified" are blocked/ignored',
      JSON.stringify(tamperRes.data?.company?.verificationStatus)
    );

    // 8. Recruiter attempting to verify their own company (403)
    console.log('\n--- 8. Recruiter Self-Verification Attempt ---');
    const selfVerify = await request(`/admin/companies/${companyId}/verify`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({ status: 'verified', reason: 'Self approval' })
    });

    assert(
      selfVerify.status === 403,
      '8. Recruiter attempting to self-verify company returns 403 Forbidden',
      `Got status ${selfVerify.status}`
    );

    // 9. Admin rejection without required reason rejection (400 Bad Request)
    console.log('\n--- 9. Admin Rejection Reason Requirement ---');
    const rejectNoReason = await request(`/admin/companies/${companyId}/verify`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'rejected' }) // missing reason
    });

    assert(
      rejectNoReason.status === 400 &&
        rejectNoReason.data?.message?.includes('reason is required'),
      '9. Rejecting a company without providing a reason returns 400 Bad Request',
      JSON.stringify(rejectNoReason.data)
    );

    // 10. Admin rejection with reason
    console.log('\n--- 10. Admin Company Rejection ---');
    const rejectWithReason = await request(`/admin/companies/${companyId}/verify`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        status: 'rejected',
        reason: 'Missing official corporate registration documentation and domain verification.'
      })
    });

    assert(
      rejectWithReason.status === 200 &&
        rejectWithReason.data?.company?.verificationStatus === 'rejected' &&
        rejectWithReason.data?.company?.verificationNotes?.includes('Missing official corporate'),
      '10. Admin can reject company with mandatory audit reason (status: "rejected")',
      JSON.stringify(rejectWithReason.data)
    );

    // 11. Admin approval of company
    console.log('\n--- 11. Admin Company Approval ---');
    const approveRes = await request(`/admin/companies/${companyId}/verify`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        status: 'verified',
        reason: 'Official accreditation verified with state corporate registry.'
      })
    });

    assert(
      approveRes.status === 200 &&
        approveRes.data?.company?.verificationStatus === 'verified' &&
        approveRes.data?.company?.verificationHistory?.length >= 3,
      '11. Admin approval updates status to "verified" and appends audit history',
      JSON.stringify(approveRes.data)
    );

    // 12. Invalid company ID format validation (400 Bad Request)
    console.log('\n--- 12. Invalid Company ID Validation ---');
    const invalidIdRes = await request('/companies/not-a-valid-mongo-id', {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    const invalidAdminIdRes = await request('/admin/companies/invalid-id/verify', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'verified' })
    });

    assert(
      invalidIdRes.status === 400 && invalidAdminIdRes.status === 400,
      '12. Invalid company ID formats return 400 Bad Request',
      `Student: ${invalidIdRes.status}, Admin: ${invalidAdminIdRes.status}`
    );

    // 13. Unauthorized access to private company details / non-verified company by student
    console.log('\n--- 13. Public vs Private Company Field Visibility ---');
    // Public view of verified company by student
    const publicCompanyView = await request(`/companies/${companyId}`, {
      headers: { Authorization: `Bearer ${studentToken}` }
    });

    // Student should see public info, but NOT internal audit history or recruiters list
    assert(
      publicCompanyView.status === 200 &&
        publicCompanyView.data?.company?.companyName === 'Phase4 Nexus Systems' &&
        publicCompanyView.data?.company?.verificationHistory === undefined &&
        publicCompanyView.data?.company?.recruiters === undefined,
      '13. Student viewing verified company sees public information without internal audit notes or recruiter IDs',
      JSON.stringify(publicCompanyView.data)
    );

    // 14. Verification audit records check
    console.log('\n--- 14. Verification Audit Trail Verification ---');
    const adminCompanyView = await request(`/companies/${companyId}`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });

    const auditTrail = adminCompanyView.data?.company?.verificationHistory;
    const hasPending = auditTrail?.some((h) => h.status === 'pending');
    const hasRejected = auditTrail?.some((h) => h.status === 'rejected');
    const hasVerified = auditTrail?.some((h) => h.status === 'verified' && h.decidedBy);

    assert(
      adminCompanyView.status === 200 && hasPending && hasRejected && hasVerified,
      '14. Complete verification audit trail preserves admin decision history, reasons, and timestamps',
      JSON.stringify(auditTrail)
    );

    // Summary
    console.log('\n=============================================================');
    const totalTests = results.length;
    const passedTests = results.filter((r) => r.passed).length;
    const failedTests = totalTests - passedTests;
    console.log(`📊 Phase 4 Test Summary: ${passedTests}/${totalTests} Passed (${failedTests} Failed)`);
    console.log('=============================================================\n');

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
