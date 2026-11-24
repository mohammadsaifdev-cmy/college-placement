import mongoose from 'mongoose';
import Application from '../models/Application.js';
import Job from '../models/Job.js';
import StudentProfile from '../models/StudentProfile.js';
import RecruiterProfile from '../models/RecruiterProfile.js';
import { evaluateEligibility } from '../services/eligibilityService.js';
import {
  notifyApplicationSubmitted,
  notifyApplicationWithdrawn
} from '../services/notificationService.js';

/**
 * @route   POST /api/applications
 * @desc    Submit a new job application
 * @access  Private (Student only)
 */
export const createApplication = async (req, res, next) => {
  try {
    const studentId = req.user._id;
    const { jobId, coverLetter } = req.body;

    // 1. Validate Job ID format
    if (!jobId || !mongoose.Types.ObjectId.isValid(jobId)) {
      return res.status(400).json({
        success: false,
        message: 'A valid Job ID is required.'
      });
    }

    // 2. Fetch Job
    const job = await Job.findById(jobId).populate('company', 'companyName website location industry verificationStatus');
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job posting not found.'
      });
    }

    // 3. Verify Job Status & Openings
    if (job.status === 'closed') {
      return res.status(400).json({
        success: false,
        message: 'This job posting is closed and is no longer accepting applications.'
      });
    }

    if (job.status === 'draft') {
      return res.status(400).json({
        success: false,
        message: 'Cannot apply to an unpublished draft job posting.'
      });
    }

    if (job.status === 'pending_approval') {
      return res.status(400).json({
        success: false,
        message: 'Cannot apply to a job posting that is awaiting administrative approval.'
      });
    }

    if (job.status === 'rejected') {
      return res.status(400).json({
        success: false,
        message: 'Cannot apply to a rejected job posting.'
      });
    }

    if (job.status !== 'published') {
      return res.status(400).json({
        success: false,
        message: 'Applications are only accepted for published job postings.'
      });
    }

    // 4. Verify Application Deadline
    if (new Date(job.applicationDeadline) < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'The application deadline for this job posting has passed.'
      });
    }

    // 5. Fetch Student Profile
    const studentProfile = await StudentProfile.findOne({ user: studentId });
    if (!studentProfile) {
      return res.status(400).json({
        success: false,
        message: 'Student profile not found. Please complete your academic details before applying.'
      });
    }

    // 6. Check Academic Verification Status
    if (studentProfile.academicVerificationStatus === 'rejected') {
      return res.status(400).json({
        success: false,
        message: 'Your academic records were rejected during verification. Please update your profile before applying.'
      });
    }

    // 7. Evaluate Eligibility
    const evaluation = evaluateEligibility(studentProfile, job);
    if (evaluation.status === 'incomplete_profile') {
      return res.status(400).json({
        success: false,
        message: evaluation.summary || `Incomplete academic profile: missing ${evaluation.missingFields.join(', ')}.`,
        eligibility: evaluation
      });
    }

    if (!evaluation.eligible) {
      return res.status(400).json({
        success: false,
        message: evaluation.summary || 'You do not meet the eligibility requirements for this job.',
        eligibility: evaluation
      });
    }

    // 8. Prevent Duplicate Application (Application-level check)
    const existingApp = await Application.findOne({ student: studentId, job: job._id });
    if (existingApp) {
      return res.status(409).json({
        success: false,
        message: 'You have already submitted an application for this job.'
      });
    }

    // 9. Validate Optional Cover Letter
    let sanitizedCoverLetter = '';
    if (coverLetter !== undefined && coverLetter !== null) {
      if (typeof coverLetter !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Cover letter must be a string.'
        });
      }
      sanitizedCoverLetter = coverLetter.trim();
      if (sanitizedCoverLetter.length > 2000) {
        return res.status(400).json({
          success: false,
          message: 'Cover letter cannot exceed 2000 characters.'
        });
      }
    }

    // 10. Snapshot Resume from Student Profile
    const resumeSnapshot = {
      url: studentProfile.resume?.url || '',
      originalName: studentProfile.resume?.originalName || 'Resume.pdf'
    };

    // 11. Create Application (Strictly force status to 'applied')
    const application = new Application({
      student: studentId,
      studentProfile: studentProfile._id,
      job: job._id,
      status: 'applied',
      appliedAt: new Date(),
      resume: resumeSnapshot,
      coverLetter: sanitizedCoverLetter,
      statusHistory: [
        {
          status: 'applied',
          changedBy: studentId,
          changedAt: new Date(),
          reason: 'Application submitted by candidate'
        }
      ]
    });

    await application.save();

    // 12. Safe populated return
    const populated = await Application.findById(application._id)
      .populate({
        path: 'job',
        select: 'title jobType workMode location salary stipend applicationDeadline status company',
        populate: {
          path: 'company',
          select: 'companyName website location industry logo recruiters'
        }
      })
      .populate('student', 'name email role');

    // Trigger notification (non-blocking)
    await notifyApplicationSubmitted({
      application: populated,
      studentUser: req.user,
      job,
      company: job.company
    });

    return res.status(201).json({
      success: true,
      message: 'Application submitted successfully.',
      application: populated
    });
  } catch (error) {
    // Catch MongoDB duplicate key error (E11000) for concurrent race conditions
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'You have already submitted an application for this job.'
      });
    }
    next(error);
  }
};

/**
 * @route   GET /api/applications/my
 * @desc    Get list of applications for authenticated student
 * @access  Private (Student only)
 */
export const getMyApplications = async (req, res, next) => {
  try {
    const studentId = req.user._id;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const query = { student: studentId };

    if (req.query.status) {
      const allowedStatuses = ['applied', 'under_review', 'shortlisted', 'selected', 'rejected', 'withdrawn'];
      if (allowedStatuses.includes(req.query.status)) {
        query.status = req.query.status;
      }
    }

    const total = await Application.countDocuments(query);
    const applications = await Application.find(query)
      .populate({
        path: 'job',
        select: 'title jobType workMode location salary stipend applicationDeadline status openings company',
        populate: {
          path: 'company',
          select: 'companyName website location industry logo'
        }
      })
      .sort({ appliedAt: -1 })
      .skip(skip)
      .limit(limit);

    const totalPages = Math.ceil(total / limit) || (total === 0 ? 0 : 1);

    return res.status(200).json({
      success: true,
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
 * @route   GET /api/applications/stats
 * @desc    Get application status summary for authenticated student
 * @access  Private (Student only)
 */
export const getApplicationStats = async (req, res, next) => {
  try {
    const studentId = req.user._id;

    const stats = await Application.aggregate([
      { $match: { student: studentId } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const statusCounts = {
      total: 0,
      applied: 0,
      under_review: 0,
      shortlisted: 0,
      selected: 0,
      rejected: 0,
      withdrawn: 0
    };

    stats.forEach((item) => {
      if (statusCounts[item._id] !== undefined) {
        statusCounts[item._id] = item.count;
      }
      statusCounts.total += item.count;
    });

    return res.status(200).json({
      success: true,
      stats: statusCounts
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/applications/check/:jobId
 * @desc    Check whether student has already applied to a specific job
 * @access  Private (Student only)
 */
export const checkJobApplication = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(jobId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid job ID format.'
      });
    }

    const application = await Application.findOne({
      student: req.user._id,
      job: jobId
    }).select('status appliedAt withdrawnAt createdAt');

    return res.status(200).json({
      success: true,
      applied: !!application,
      application: application || null
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/applications/:id
 * @desc    Get detailed application by ID
 *          - Owning student can view
 *          - Recruiter of the company managing the job can view
 *          - Admin can view
 * @access  Private
 */
export const getApplicationById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid application ID format.'
      });
    }

    const application = await Application.findById(id)
      .populate({
        path: 'job',
        select: 'title description jobType workMode location salary stipend applicationDeadline status eligibilityCriteria requiredSkills company createdBy',
        populate: {
          path: 'company',
          select: 'companyName website location industry companySize verificationStatus'
        }
      })
      .populate('student', 'name email role')
      .populate('studentProfile', 'phoneNumber collegeName degree branch graduationYear cgpa tenthPercentage twelfthPercentage activeBacklogs skills resume academicVerificationStatus');

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found.'
      });
    }

    const user = req.user;

    // 1. Admin access
    if (user.role === 'admin') {
      return res.status(200).json({
        success: true,
        application
      });
    }

    // 2. Student access (only owner)
    if (user.role === 'student') {
      const isOwner = application.student._id ? application.student._id.equals(user._id) : application.student.equals(user._id);
      if (!isOwner) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You cannot view another student’s application.'
        });
      }
      return res.status(200).json({
        success: true,
        application
      });
    }

    // 3. Recruiter access (only if job belongs to recruiter's company)
    if (user.role === 'recruiter') {
      const recruiterProfile = await RecruiterProfile.findOne({ user: user._id });
      if (!recruiterProfile || !recruiterProfile.company) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: Recruiter has no associated company.'
        });
      }

      const jobCompanyId = application.job?.company?._id
        ? application.job.company._id.toString()
        : application.job?.company?.toString();

      if (jobCompanyId !== recruiterProfile.company.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You are not authorized to access applications for other companies.'
        });
      }

      return res.status(200).json({
        success: true,
        application
      });
    }

    return res.status(403).json({
      success: false,
      message: 'Access denied.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/applications/:id/withdraw
 * @desc    Withdraw an active application
 *          - Only owning student can withdraw
 *          - Allowed from 'applied' or 'under_review'
 *          - Blocked if already 'withdrawn', 'selected', 'rejected', or 'shortlisted'
 * @access  Private (Student only)
 */
export const withdrawApplication = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid application ID format.'
      });
    }

    const application = await Application.findById(id);
    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found.'
      });
    }

    // Only owning student can withdraw
    if (!application.student.equals(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot withdraw another student’s application.'
      });
    }

    // Check if already withdrawn
    if (application.status === 'withdrawn') {
      return res.status(400).json({
        success: false,
        message: 'This application has already been withdrawn.'
      });
    }

    // Terminal statuses: selected or rejected
    if (application.status === 'selected' || application.status === 'rejected') {
      return res.status(400).json({
        success: false,
        message: `Cannot withdraw an application that has already been ${application.status}.`
      });
    }

    // Placement Policy: Once shortlisted for interviews, self-service withdrawal is blocked
    if (application.status === 'shortlisted') {
      return res.status(400).json({
        success: false,
        message: 'Cannot withdraw an application once shortlisted. Please contact the placement office.'
      });
    }

    // Transition to withdrawn
    application.status = 'withdrawn';
    application.withdrawnAt = new Date();
    application.statusHistory.push({
      status: 'withdrawn',
      changedBy: req.user._id,
      changedAt: new Date(),
      reason: req.body?.reason ? String(req.body.reason).trim() : 'Candidate voluntarily withdrew application'
    });

    await application.save();

    // Fetch associated job for notification
    try {
      const job = await Job.findById(application.job);
      await notifyApplicationWithdrawn({
        application,
        studentUser: req.user,
        job,
        recruiterId: job?.createdBy
      });
    } catch (notifErr) {
      console.error('Failed to dispatch withdrawal notification:', notifErr.message);
    }

    return res.status(200).json({
      success: true,
      message: 'Application successfully withdrawn.',
      application
    });
  } catch (error) {
    next(error);
  }
};
