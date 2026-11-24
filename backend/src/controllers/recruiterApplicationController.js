import mongoose from 'mongoose';
import Application from '../models/Application.js';
import Job from '../models/Job.js';
import User from '../models/User.js';
import RecruiterProfile from '../models/RecruiterProfile.js';
import { notifyApplicationStatusChanged } from '../services/notificationService.js';

/**
 * State Transition Machine for Recruiter / Admin Decision Making
 */
const ALLOWED_DECISION_TRANSITIONS = {
  applied: ['under_review', 'shortlisted', 'rejected'],
  under_review: ['shortlisted', 'rejected'],
  shortlisted: ['selected', 'rejected'],
  selected: [],
  rejected: [],
  withdrawn: []
};

/**
 * Helper to verify recruiter company authorization for a job
 */
const verifyRecruiterJobAuthorization = async (user, job) => {
  if (user.role === 'admin') {
    return { authorized: true };
  }

  if (user.role !== 'recruiter') {
    return { authorized: false, status: 403, message: 'Forbidden: Access requires recruiter or admin privileges.' };
  }

  const profile = await RecruiterProfile.findOne({ user: user._id });
  if (!profile || !profile.company) {
    return { authorized: false, status: 403, message: 'Forbidden: Recruiter profile is not associated with any verified company.' };
  }

  const jobCompanyId = job.company?._id ? job.company._id.toString() : job.company?.toString();
  if (profile.company.toString() !== jobCompanyId) {
    return { authorized: false, status: 403, message: 'Forbidden: You are not authorized to manage applications for another company’s jobs.' };
  }

  return { authorized: true, profile };
};

/**
 * @route   GET /api/recruiters/jobs/:jobId/applications
 * @desc    Get applicants for a specific job with pagination, status filtering, and candidate search
 * @access  Private (Recruiter of company / Admin)
 */
export const getJobApplications = async (req, res, next) => {
  try {
    const { jobId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(jobId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid job ID format.'
      });
    }

    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job posting not found.'
      });
    }

    // Verify company authorization
    const authCheck = await verifyRecruiterJobAuthorization(req.user, job);
    if (!authCheck.authorized) {
      return res.status(authCheck.status).json({
        success: false,
        message: authCheck.message
      });
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const query = { job: job._id };

    // Status filter
    if (req.query.status) {
      const validStatuses = ['applied', 'under_review', 'shortlisted', 'selected', 'rejected', 'withdrawn'];
      if (validStatuses.includes(req.query.status)) {
        query.status = req.query.status;
      }
    }

    // Search by student name or email
    const search = req.query.search || req.query.q;
    if (search && search.trim()) {
      const term = search.trim();
      const matchingUsers = await User.find({
        role: 'student',
        $or: [
          { name: { $regex: term, $options: 'i' } },
          { email: { $regex: term, $options: 'i' } }
        ]
      }).select('_id');

      const studentIds = matchingUsers.map((u) => u._id);
      query.student = { $in: studentIds };
    }

    const total = await Application.countDocuments(query);
    const applications = await Application.find(query)
      .populate('student', 'name email role')
      .populate('studentProfile', 'phoneNumber collegeName degree branch graduationYear cgpa tenthPercentage twelfthPercentage activeBacklogs totalBacklogs skills resume academicVerificationStatus')
      .sort({ appliedAt: -1 })
      .skip(skip)
      .limit(limit);

    const totalPages = Math.ceil(total / limit) || (total === 0 ? 0 : 1);

    return res.status(200).json({
      success: true,
      job: {
        _id: job._id,
        title: job.title,
        status: job.status,
        applicationDeadline: job.applicationDeadline
      },
      applications,
      page,
      limit,
      total,
      totalPages
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/recruiters/applications/:applicationId
 * @desc    Get detailed candidate application info
 * @access  Private (Recruiter of company / Admin)
 */
export const getCandidateApplicationDetails = async (req, res, next) => {
  try {
    const { applicationId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(applicationId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid application ID format.'
      });
    }

    const application = await Application.findById(applicationId)
      .populate('job', 'title jobType workMode location salary stipend applicationDeadline status company eligibilityCriteria requiredSkills')
      .populate('student', 'name email role')
      .populate('studentProfile', 'phoneNumber collegeName degree branch graduationYear cgpa tenthPercentage twelfthPercentage activeBacklogs totalBacklogs skills projects internships certifications resume academicVerificationStatus')
      .populate('statusHistory.changedBy', 'name email role');

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found.'
      });
    }

    // Verify company authorization
    const authCheck = await verifyRecruiterJobAuthorization(req.user, application.job);
    if (!authCheck.authorized) {
      return res.status(authCheck.status).json({
        success: false,
        message: authCheck.message
      });
    }

    return res.status(200).json({
      success: true,
      application
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/recruiters/applications/:applicationId/status
 * @desc    Update candidate application status with controlled state transitions & history
 * @access  Private (Recruiter of company / Admin)
 */
export const updateApplicationStatus = async (req, res, next) => {
  try {
    const { applicationId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(applicationId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid application ID format.'
      });
    }

    const application = await Application.findById(applicationId).populate('job', 'company title');
    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found.'
      });
    }

    // Verify company authorization
    const authCheck = await verifyRecruiterJobAuthorization(req.user, application.job);
    if (!authCheck.authorized) {
      return res.status(authCheck.status).json({
        success: false,
        message: authCheck.message
      });
    }

    const { status, reason, rejectionReason } = req.body;

    if (!status) {
      return res.status(400).json({
        success: false,
        message: 'Status is required.'
      });
    }

    const validStatuses = ['applied', 'under_review', 'shortlisted', 'selected', 'rejected', 'withdrawn'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status: '${status}'. Supported statuses are: ${validStatuses.join(', ')}.`
      });
    }

    // Recruiters cannot set terminal status 'withdrawn' or revert to 'applied'
    if (status === 'withdrawn' || status === 'applied') {
      return res.status(400).json({
        success: false,
        message: `Recruiters cannot transition application status to '${status}'.`
      });
    }

    const currentStatus = application.status;

    // Check terminal statuses
    if (['selected', 'rejected', 'withdrawn'].includes(currentStatus)) {
      return res.status(400).json({
        success: false,
        message: `Cannot update an application that has reached a terminal status ('${currentStatus}').`
      });
    }

    // Enforce allowed state transitions
    const allowedNext = ALLOWED_DECISION_TRANSITIONS[currentStatus] || [];
    if (!allowedNext.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${currentStatus}' to '${status}'. Allowed transitions: ${allowedNext.join(', ')}.`
      });
    }

    const decisionReason = (reason || rejectionReason || '').trim();

    // If rejected, record rejection reason
    if (status === 'rejected' && decisionReason) {
      application.rejectionReason = decisionReason;
    }

    // Update status and append to status history
    application.status = status;
    application.statusHistory.push({
      previousStatus: currentStatus,
      status: status,
      changedBy: req.user._id,
      changedAt: new Date(),
      reason: decisionReason || `Application moved from ${currentStatus} to ${status}`
    });

    await application.save();

    // Populate updated document
    const updatedApplication = await Application.findById(application._id)
      .populate('job', 'title location company')
      .populate('student', 'name email role')
      .populate('studentProfile', 'branch cgpa degree graduationYear')
      .populate('statusHistory.changedBy', 'name email role');

    // Trigger candidate notification (non-blocking)
    try {
      await notifyApplicationStatusChanged({
        application: updatedApplication,
        newStatus: status,
        reason: decisionReason,
        studentId: updatedApplication.student?._id || application.student,
        jobTitle: updatedApplication.job?.title || 'Job Application'
      });
    } catch (notifErr) {
      console.error('Failed to dispatch status change notification:', notifErr.message);
    }

    return res.status(200).json({
      success: true,
      message: `Application successfully updated to '${status}'.`,
      application: updatedApplication
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/recruiters/jobs/:jobId/application-summary
 * @desc    Get aggregated application metrics for a specific job
 * @access  Private (Recruiter of company / Admin)
 */
export const getJobApplicationSummary = async (req, res, next) => {
  try {
    const { jobId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(jobId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid job ID format.'
      });
    }

    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job posting not found.'
      });
    }

    // Verify company authorization
    const authCheck = await verifyRecruiterJobAuthorization(req.user, job);
    if (!authCheck.authorized) {
      return res.status(authCheck.status).json({
        success: false,
        message: authCheck.message
      });
    }

    // Aggregate counts by status
    const stats = await Application.aggregate([
      { $match: { job: job._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const summary = {
      total: 0,
      applied: 0,
      under_review: 0,
      shortlisted: 0,
      selected: 0,
      rejected: 0,
      withdrawn: 0
    };

    stats.forEach((item) => {
      if (summary[item._id] !== undefined) {
        summary[item._id] = item.count;
      }
      summary.total += item.count;
    });

    return res.status(200).json({
      success: true,
      jobId: job._id,
      summary
    });
  } catch (error) {
    next(error);
  }
};
