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

const TEST_PORT = 5008;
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
  console.log('🚀 Running PlaceMate Phase 9 Notifications & Messaging Test Suite');
  console.log('=============================================================\n');

  try {
    await connectDB();

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(TEST_PORT, resolve));
    console.log(`📡 Notifications & Messaging test server running on port ${TEST_PORT}\n`);

    // Clean up test data for phase 9
    await User.deleteMany({ email: /test_phase9_.*@placemate\.edu/i });
    await Company.deleteMany({ companyName: /Phase9/i });
    await Job.deleteMany({ title: /Phase9/i });
    await Application.deleteMany({});
    await Notification.deleteMany({});
    await Conversation.deleteMany({});
    await Message.deleteMany({});

    // 1. Setup Admin
    const adminUser = await User.create({
      name: 'Admin Phase9',
      email: 'test_phase9_admin@placemate.edu',
      passwordHash: '$2a$10$abcdefghijklmnopqrstuvwxyzABCDEF',
      role: 'admin',
      isActive: true
    });
    const adminToken = signToken({ userId: adminUser._id.toString(), role: adminUser.role });

    // 2. Setup Recruiter 1 & Company A
    const recruiter1User = await User.create({
      name: 'Recruiter One',
      email: 'test_phase9_recruiter1@placemate.edu',
      passwordHash: '$2a$10$abcdefghijklmnopqrstuvwxyzABCDEF',
      role: 'recruiter',
      isActive: true
    });
    const recruiter1Token = signToken({ userId: recruiter1User._id.toString(), role: recruiter1User.role });

    const companyA = await Company.create({
      companyName: 'Phase9 Tech Systems',
      website: 'https://phase9tech.com',
      industry: 'Technology',
      description: 'Leading edge recruitment in Phase 9',
      location: 'Bangalore, India',
      companySize: '51-200',
      recruiters: [recruiter1User._id],
      createdBy: recruiter1User._id,
      verificationStatus: 'verified'
    });

    await RecruiterProfile.create({
      user: recruiter1User._id,
      designation: 'Talent Lead',
      phoneNumber: '+91 9999900001',
      company: companyA._id
    });

    // 3. Setup Recruiter 2 & Company B (Unrelated)
    const recruiter2User = await User.create({
      name: 'Recruiter Two',
      email: 'test_phase9_recruiter2@placemate.edu',
      passwordHash: '$2a$10$abcdefghijklmnopqrstuvwxyzABCDEF',
      role: 'recruiter',
      isActive: true
    });
    const recruiter2Token = signToken({ userId: recruiter2User._id.toString(), role: recruiter2User.role });

    const companyB = await Company.create({
      companyName: 'Phase9 Global Services',
      website: 'https://phase9global.com',
      industry: 'Consulting',
      description: 'Cross-industry global placement',
      location: 'Mumbai, India',
      companySize: '51-200',
      recruiters: [recruiter2User._id],
      createdBy: recruiter2User._id,
      verificationStatus: 'verified'
    });

    await RecruiterProfile.create({
      user: recruiter2User._id,
      designation: 'Senior HR',
      phoneNumber: '+91 9999900002',
      company: companyB._id
    });

    // 4. Setup Student 1 (Eligible)
    const student1User = await User.create({
      name: 'Alice Student',
      email: 'test_phase9_student1@placemate.edu',
      passwordHash: '$2a$10$abcdefghijklmnopqrstuvwxyzABCDEF',
      role: 'student',
      isActive: true
    });
    const student1Token = signToken({ userId: student1User._id.toString(), role: student1User.role });

    await StudentProfile.create({
      user: student1User._id,
      phoneNumber: '+91 9876543210',
      collegeName: 'National Engineering College',
      degree: 'B.Tech',
      branch: 'Computer Science',
      graduationYear: 2026,
      cgpa: 8.5,
      tenthPercentage: 88,
      twelfthPercentage: 86,
      activeBacklogs: 0,
      totalBacklogs: 0,
      academicVerificationStatus: 'verified',
      resume: { url: 'https://placemate.edu/resumes/alice.pdf', originalName: 'Alice_Resume.pdf' }
    });

    // 5. Setup Student 2 (Ineligible)
    const student2User = await User.create({
      name: 'Bob Student',
      email: 'test_phase9_student2@placemate.edu',
      passwordHash: '$2a$10$abcdefghijklmnopqrstuvwxyzABCDEF',
      role: 'student',
      isActive: true
    });
    const student2Token = signToken({ userId: student2User._id.toString(), role: student2User.role });

    await StudentProfile.create({
      user: student2User._id,
      phoneNumber: '+91 9876543211',
      collegeName: 'National Engineering College',
      degree: 'B.Tech',
      branch: 'Civil Engineering',
      graduationYear: 2027,
      cgpa: 5.5,
      tenthPercentage: 62,
      twelfthPercentage: 60,
      activeBacklogs: 2,
      totalBacklogs: 3,
      academicVerificationStatus: 'unverified'
    });

    // 6. Setup Job 1 for Company A
    const jobA = await Job.create({
      company: companyA._id,
      createdBy: recruiter1User._id,
      title: 'Phase9 Software Development Engineer',
      description: 'Design and develop scalable placement microservices.',
      jobType: 'full-time',
      workMode: 'hybrid',
      location: 'Bangalore, India',
      salary: '18 LPA',
      applicationDeadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
      openings: 2,
      status: 'published',
      eligibilityCriteria: {
        minCgpa: 7.0,
        eligibleBranches: ['Computer Science'],
        maxBacklogs: 0,
        minTenthPercentage: 70,
        minTwelfthPercentage: 70,
        eligibleGraduationYears: [2026]
      }
    });

    console.log('--- 1. Authenticated User Notification Retrieval ---');
    // Pre-seed a notification for student 1
    const testNotif1 = await Notification.create({
      recipient: student1User._id,
      type: 'application_submitted',
      title: 'Welcome to PlaceMate',
      message: 'Your placement profile is active.',
      isRead: false
    });

    const res1 = await request('/notifications', {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    assert(
      res1.status === 200 && Array.isArray(res1.data.notifications) && res1.data.notifications.length >= 1,
      '1. Authenticated user retrieves their notifications (200 OK)',
      `Status: ${res1.status}, count: ${res1.data?.notifications?.length}`
    );

    console.log('\n--- 2. Unauthenticated Request Denial ---');
    const res2 = await request('/notifications');
    assert(
      res2.status === 401,
      '2. Unauthenticated request to notifications returns 401 Unauthorized',
      `Status: ${res2.status}`
    );

    console.log('\n--- 3. Notification User Isolation ---');
    const res3 = await request('/notifications', {
      headers: { Authorization: `Bearer ${student2Token}` }
    });
    const student2HasStudent1Notif = res3.data?.notifications?.some(
      (n) => n._id.toString() === testNotif1._id.toString()
    );
    assert(
      res3.status === 200 && !student2HasStudent1Notif && res3.data.notifications.length === 0,
      '3. User cannot retrieve another user\'s notifications',
      `Student 2 count: ${res3.data?.notifications?.length}, found student1 notif: ${student2HasStudent1Notif}`
    );

    console.log('\n--- 4. Mark Own Notification As Read ---');
    const res4 = await request(`/notifications/${testNotif1._id}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    assert(
      res4.status === 200 && res4.data.notification.isRead === true && res4.data.notification.readAt !== null,
      '4. User can mark their own notification as read (200 OK)',
      `Status: ${res4.status}, isRead: ${res4.data?.notification?.isRead}`
    );

    console.log('\n--- 5. Prevent Marking Another User\'s Notification As Read ---');
    const res5 = await request(`/notifications/${testNotif1._id}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${student2Token}` }
    });
    assert(
      res5.status === 403,
      '5. User cannot mark another user\'s notification as read (403 Forbidden)',
      `Status: ${res5.status}`
    );

    console.log('\n--- 6. Mark All Read Isolation ---');
    // Seed 2 unread notifications for student 1 and 1 unread for student 2
    await Notification.create([
      { recipient: student1User._id, type: 'job_published', title: 'Notif S1 A', message: 'Msg', isRead: false },
      { recipient: student1User._id, type: 'job_published', title: 'Notif S1 B', message: 'Msg', isRead: false },
      { recipient: student2User._id, type: 'job_published', title: 'Notif S2 A', message: 'Msg', isRead: false }
    ]);

    const res6 = await request('/notifications/read-all', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    const s2UnreadCount = await Notification.countDocuments({ recipient: student2User._id, isRead: false });
    assert(
      res6.status === 200 && s2UnreadCount === 1,
      '6. Mark-all-read affects only the current user\'s notifications',
      `Modified count: ${res6.data?.modifiedCount}, S2 unread remaining: ${s2UnreadCount}`
    );

    console.log('\n--- 7. Unread Notification Count Verification ---');
    const res7 = await request('/notifications/unread-count', {
      headers: { Authorization: `Bearer ${student2Token}` }
    });
    assert(
      res7.status === 200 && res7.data.unreadCount === 1,
      '7. Unread counts match database records accurately',
      `Count returned: ${res7.data?.unreadCount}`
    );

    console.log('\n--- 8. Notification Pagination ---');
    // Add 4 notifications for pagination testing
    for (let i = 1; i <= 4; i++) {
      await Notification.create({
        recipient: student1User._id,
        type: 'new_message',
        title: `Pagination Test ${i}`,
        message: `Content ${i}`,
        isRead: false
      });
    }

    const res8 = await request('/notifications?page=1&limit=2', {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    assert(
      res8.status === 200 &&
        res8.data.notifications.length === 2 &&
        res8.data.page === 1 &&
        res8.data.limit === 2 &&
        res8.data.totalPages >= 2,
      '8. Pagination works correctly for notifications',
      `Returned: ${res8.data?.notifications?.length}, totalPages: ${res8.data?.totalPages}`
    );

    console.log('\n--- 9. Invalid Notification ID Handling ---');
    const res9 = await request('/notifications/not-a-valid-id/read', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    assert(
      res9.status === 400,
      '9. Invalid notification IDs return 400 Bad Request safely',
      `Status: ${res9.status}`
    );

    console.log('\n--- 10. Application Submission Notification Trigger ---');
    // Student 1 applies to Job A
    const res10App = await request('/applications', {
      method: 'POST',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({
        jobId: jobA._id.toString(),
        coverLetter: 'I am highly passionate about full stack development.'
      })
    });
    const createdAppId = res10App.data?.application?._id;

    // Check recruiter 1 received 'application_submitted' notification
    const rec1Notifs = await Notification.find({
      recipient: recruiter1User._id,
      type: 'application_submitted'
    });
    assert(
      res10App.status === 201 && rec1Notifs.length >= 1 && rec1Notifs[0].relatedEntity.entityId.toString() === createdAppId,
      '10. Application submission triggers the expected recruiter notification',
      `App Status: ${res10App.status}, Notif count: ${rec1Notifs.length}`
    );

    console.log('\n--- 11. Recruiter Status Change Notification Trigger ---');
    // Recruiter 1 moves application to shortlisted
    const res11Status = await request(`/recruiters/applications/${createdAppId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({
        status: 'shortlisted',
        reason: 'Exceptional academic profile and project portfolio.'
      })
    });

    // Check student 1 received 'application_status_changed' notification
    const student1StatusNotifs = await Notification.find({
      recipient: student1User._id,
      type: 'application_status_changed'
    });
    assert(
      res11Status.status === 200 &&
        student1StatusNotifs.length >= 1 &&
        student1StatusNotifs[0].message.includes('shortlisted'),
      '11. Recruiter status change triggers the expected student notification',
      `Status update: ${res11Status.status}, Notifs: ${student1StatusNotifs.length}`
    );

    console.log('\n--- 12. Application Withdrawal Notification Trigger ---');
    // Student 1 cannot withdraw shortlisted app, so let's create a fresh application for withdrawal testing
    const jobA2 = await Job.create({
      company: companyA._id,
      createdBy: recruiter1User._id,
      title: 'Phase9 Junior QA Engineer',
      description: 'Quality assurance and automation.',
      jobType: 'full-time',
      workMode: 'onsite',
      location: 'Bangalore, India',
      applicationDeadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
      openings: 1,
      status: 'published',
      eligibilityCriteria: { minCgpa: 6.0, eligibleBranches: ['Computer Science'] }
    });

    const res12App = await request('/applications', {
      method: 'POST',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({ jobId: jobA2._id.toString() })
    });
    const withdrawableAppId = res12App.data?.application?._id;

    // Student 1 withdraws
    const res12Withdraw = await request(`/applications/${withdrawableAppId}/withdraw`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({ reason: 'Accepted another offer.' })
    });

    const withdrawalNotifs = await Notification.find({
      recipient: recruiter1User._id,
      type: 'application_withdrawn'
    });
    assert(
      res12Withdraw.status === 200 && withdrawalNotifs.length >= 1,
      '12. Application withdrawal triggers the expected authorized notification',
      `Withdraw status: ${res12Withdraw.status}, Withdrawal notifs: ${withdrawalNotifs.length}`
    );

    console.log('\n--- 13. Sensitive Data Exposure Prevention in Notifications ---');
    const res13 = await request('/notifications', {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    const stringifiedNotifs = JSON.stringify(res13.data);
    const hasPasswordHash = stringifiedNotifs.includes('passwordHash') || stringifiedNotifs.includes('$2a$10$');
    const hasToken = stringifiedNotifs.includes('jwt') || stringifiedNotifs.includes('eyJ');
    assert(
      res13.status === 200 && !hasPasswordHash && !hasToken,
      '13. Notification responses do not expose sensitive credentials or tokens',
      `hasPasswordHash: ${hasPasswordHash}, hasToken: ${hasToken}`
    );

    console.log('\n--- 14. Job Publication Notifications Follow Eligibility Rules ---');
    // Admin creates and approves a pending job
    const pendingJob = await Job.create({
      company: companyA._id,
      createdBy: recruiter1User._id,
      title: 'Phase9 Cloud Architect Drive',
      description: 'Exclusive cloud drive for high performing students.',
      jobType: 'full-time',
      workMode: 'remote',
      location: 'Bangalore, India',
      applicationDeadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
      openings: 3,
      status: 'pending_approval',
      eligibilityCriteria: {
        minCgpa: 8.0,
        eligibleBranches: ['Computer Science'],
        maxBacklogs: 0,
        minTenthPercentage: 80,
        minTwelfthPercentage: 80
      }
    });

    // Admin approves the job -> triggers publication notifications
    const res14Approve = await request(`/admin/jobs/${pendingJob._id}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` }
    });

    // Student 1 (CGPA 8.5, CS, 0 backlogs) is eligible -> should receive notification
    const s1JobNotifs = await Notification.find({
      recipient: student1User._id,
      type: 'job_published',
      'relatedEntity.entityId': pendingJob._id
    });

    // Student 2 (CGPA 5.5, Civil, 2 backlogs) is NOT eligible -> should NOT receive notification
    const s2JobNotifs = await Notification.find({
      recipient: student2User._id,
      type: 'job_published',
      'relatedEntity.entityId': pendingJob._id
    });

    assert(
      res14Approve.status === 200 && s1JobNotifs.length === 1 && s2JobNotifs.length === 0,
      '14. Job publication notifications follow the intended eligibility rules',
      `Approved: ${res14Approve.status}, S1 notifs: ${s1JobNotifs.length}, S2 notifs: ${s2JobNotifs.length}`
    );

    console.log('\n--- 15. Authorized Recruiter Conversation Initiation ---');
    // Recruiter 1 initiates conversation with Alice (who applied to Job A)
    const res15 = await request('/messages/conversations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${recruiter1Token}` },
      body: JSON.stringify({
        applicationId: createdAppId,
        initialMessage: 'Hello Alice, we were impressed by your profile and would like to schedule an interview.'
      })
    });
    const conversationId = res15.data?.conversation?._id;
    assert(
      res15.status === 201 && conversationId !== undefined && res15.data.isNew === true,
      '15. Authorized recruiter can initiate a conversation with an eligible candidate',
      `Status: ${res15.status}, ConvId: ${conversationId}`
    );

    console.log('\n--- 16. Cross-Company Recruiter Conversation Denial ---');
    // Recruiter 2 (Company B) attempts to initiate conversation on Company A's application
    const res16 = await request('/messages/conversations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${recruiter2Token}` },
      body: JSON.stringify({
        applicationId: createdAppId,
        initialMessage: 'Unrelated company contacting you.'
      })
    });
    assert(
      res16.status === 403,
      '16. Unrelated recruiter cannot initiate a restricted conversation (403 Forbidden)',
      `Status: ${res16.status}`
    );

    console.log('\n--- 17. Student Reply to Authorized Conversation ---');
    const res17 = await request(`/messages/conversations/${conversationId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({
        content: 'Thank you for reaching out! I am available on Thursday afternoon.'
      })
    });
    assert(
      res17.status === 201 && res17.data.message.content.includes('available on Thursday'),
      '17. Student can reply to an authorized conversation (201 Created)',
      `Status: ${res17.status}, Content: ${res17.data?.message?.content}`
    );

    console.log('\n--- 18. Unauthenticated Messaging Request Rejection ---');
    const res18 = await request('/messages/conversations');
    assert(
      res18.status === 401,
      '18. Unauthenticated messaging requests return 401 Unauthorized',
      `Status: ${res18.status}`
    );

    console.log('\n--- 19. Unauthorized Roles Rejection ---');
    // Student attempts to initiate conversation directly via POST /messages/conversations
    const res19 = await request('/messages/conversations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({ applicationId: createdAppId })
    });
    assert(
      res19.status === 403,
      '19. Unauthorized roles (student initiating conversation) are rejected (403 Forbidden)',
      `Status: ${res19.status}`
    );

    console.log('\n--- 20. Sender Identity Tamper Resistance ---');
    // Student 1 tries to send message pretending to be recruiter 1
    const res20 = await request(`/messages/conversations/${conversationId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({
        content: 'I am masquerading as the recruiter',
        sender: recruiter1User._id.toString(),
        senderId: recruiter1User._id.toString()
      })
    });
    const savedMsg = await Message.findById(res20.data?.message?._id);
    assert(
      res20.status === 201 && savedMsg.sender.toString() === student1User._id.toString(),
      '20. Sender identity cannot be manipulated through request fields',
      `Stored sender: ${savedMsg?.sender}, Student ID: ${student1User._id}`
    );

    console.log('\n--- 21. User Conversation Access Isolation ---');
    // Student 2 attempts to retrieve conversation between Recruiter 1 and Student 1
    const res21 = await request(`/messages/conversations/${conversationId}`, {
      headers: { Authorization: `Bearer ${student2Token}` }
    });
    assert(
      res21.status === 403,
      '21. Users cannot retrieve another user\'s conversation (403 Forbidden)',
      `Status: ${res21.status}`
    );

    console.log('\n--- 22. Unauthorized Message Retrieval Denial ---');
    // Student 2 attempts to retrieve messages from conversation
    const res22 = await request(`/messages/conversations/${conversationId}/messages`, {
      headers: { Authorization: `Bearer ${student2Token}` }
    });
    assert(
      res22.status === 403,
      '22. Users cannot retrieve messages from an unauthorized conversation (403 Forbidden)',
      `Status: ${res22.status}`
    );

    console.log('\n--- 23. Message Content Validation ---');
    // Empty message
    const res23Empty = await request(`/messages/conversations/${conversationId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({ content: '   ' })
    });
    assert(
      res23Empty.status === 400,
      '23. Message content validation rejects empty/whitespace content with 400 Bad Request',
      `Status: ${res23Empty.status}`
    );

    console.log('\n--- 24. Unread Message Count Synchronization ---');
    // Recruiter 1 checks their unread message count (should be 2 from Student 1)
    const res24 = await request('/messages/unread-count', {
      headers: { Authorization: `Bearer ${recruiter1Token}` }
    });
    assert(
      res24.status === 200 && res24.data.unreadCount >= 2,
      '24. Sending messages updates the recipient\'s unread message count accurately',
      `Recruiter unread count: ${res24.data?.unreadCount}`
    );

    console.log('\n--- 25. Marking Conversation Messages As Read ---');
    const res25 = await request(`/messages/conversations/${conversationId}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${recruiter1Token}` }
    });
    const postReadCountRes = await request('/messages/unread-count', {
      headers: { Authorization: `Bearer ${recruiter1Token}` }
    });
    assert(
      res25.status === 200 && postReadCountRes.data.unreadCount === 0,
      '25. Marking conversation messages as read clears recipient unread count',
      `Modified: ${res25.data?.modifiedCount}, New unread count: ${postReadCountRes.data?.unreadCount}`
    );

    console.log('\n--- 26. Conversations and Messages Pagination ---');
    const res26Conv = await request('/messages/conversations?page=1&limit=1', {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    const res26Msg = await request(`/messages/conversations/${conversationId}/messages?page=1&limit=1`, {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    assert(
      res26Conv.status === 200 &&
        res26Conv.data.conversations.length === 1 &&
        res26Msg.status === 200 &&
        res26Msg.data.messages.length === 1 &&
        res26Msg.data.totalPages >= 2,
      '26. Pagination works correctly for conversations and message histories',
      `Conv limit: ${res26Conv.data?.conversations?.length}, Msg totalPages: ${res26Msg.data?.totalPages}`
    );

    console.log('\n--- 27. Safe Handling of Invalid Conversation IDs ---');
    const res27Get = await request('/messages/conversations/not-a-valid-id', {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    const res27Post = await request('/messages/conversations/not-a-valid-id/messages', {
      method: 'POST',
      headers: { Authorization: `Bearer ${student1Token}` },
      body: JSON.stringify({ content: 'Hello' })
    });
    assert(
      res27Get.status === 400 && res27Post.status === 400,
      '27. Invalid conversation IDs are handled safely with 400 Bad Request',
      `GET status: ${res27Get.status}, POST status: ${res27Post.status}`
    );

    console.log('\n--- 28. Sensitive Data Exposure Prevention in Messaging ---');
    const res28Conv = await request('/messages/conversations', {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    const res28Msg = await request(`/messages/conversations/${conversationId}/messages`, {
      headers: { Authorization: `Bearer ${student1Token}` }
    });
    const payloadStr = JSON.stringify({ conv: res28Conv.data, msg: res28Msg.data });
    const hasMsgPasswordHash = payloadStr.includes('passwordHash') || payloadStr.includes('$2a$10$');
    const hasMsgToken = payloadStr.includes('jwt') || payloadStr.includes('eyJ');
    assert(
      res28Conv.status === 200 && res28Msg.status === 200 && !hasMsgPasswordHash && !hasMsgToken,
      '28. Password hashes and authentication tokens never appear in messaging responses',
      `hasPasswordHash: ${hasMsgPasswordHash}, hasToken: ${hasMsgToken}`
    );

    console.log('\n=============================================================');
    const passedCount = results.filter((r) => r.passed).length;
    const failedCount = results.filter((r) => !r.passed).length;
    console.log(`📊 Phase 9 Notifications & Messaging Summary: ${passedCount}/${results.length} Passed (${failedCount} Failed)`);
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
