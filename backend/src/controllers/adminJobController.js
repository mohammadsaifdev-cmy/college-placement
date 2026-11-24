import mongoose from 'mongoose';
import Job from '../models/Job.js';
import { notifyJobPublished } from '../services/notificationService.js';

/**
 * @route   GET /api/admin/jobs/pending
 * @desc    Get all jobs awaiting administrator / placement officer review
 * @access  Private (Admin only)
 */
export const getPendingJobs = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = { status: 'pending_approval' };

    const total = await Job.countDocuments(filter);
    const jobs = await Job.find(filter)
      .populate('company', 'companyName website location industry companySize verificationStatus')
      .populate('createdBy', 'name email')
      .sort({ createdAt: 1 }) // oldest submissions first
      .skip(skip)
      .limit(limit);

    const totalPages = Math.ceil(total / limit) || (total === 0 ? 0 : 1);

    return res.status(200).json({
      success: true,
      jobs,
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
 * @route   PATCH /api/admin/jobs/:id/approve
 * @desc    Approve a pending job posting (company must be verified)
 * @access  Private (Admin only)
 */
export const approveJob = async (req, res, next) => {
  try {
    const { id } = req.params;
    const adminId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid job ID format.'
      });
    }

    const job = await Job.findById(id).populate('company');
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job posting not found.'
      });
    }

    // Verify company is still active and verified
    if (!job.company || job.company.verificationStatus !== 'verified') {
      return res.status(400).json({
        success: false,
        message: 'Cannot approve job posting because associated company is not verified.'
      });
    }

    job.status = 'published';
    job.reviewedBy = adminId;
    job.reviewedAt = new Date();
    job.rejectionReason = '';

    await job.save();

    // Trigger notification for eligible students and recruiter
    try {
      await notifyJobPublished(job);
    } catch (notifErr) {
      console.error('Failed to dispatch job published notifications:', notifErr.message);
    }

    return res.status(200).json({
      success: true,
      message: 'Job posting approved and published successfully.',
      job
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/admin/jobs/:id/reject
 * @desc    Reject a job posting with mandatory reason
 * @access  Private (Admin only)
 */
export const rejectJob = async (req, res, next) => {
  try {
    const { id } = req.params;
    const adminId = req.user._id;
    const { rejectionReason } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid job ID format.'
      });
    }

    if (!rejectionReason || !rejectionReason.trim()) {
      return res.status(400).json({
        success: false,
        message: 'A rejection reason is required when rejecting a job posting.'
      });
    }

    const job = await Job.findById(id);
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job posting not found.'
      });
    }

    job.status = 'rejected';
    job.rejectionReason = rejectionReason.trim();
    job.reviewedBy = adminId;
    job.reviewedAt = new Date();

    await job.save();

    return res.status(200).json({
      success: true,
      message: 'Job posting rejected.',
      job
    });
  } catch (error) {
    next(error);
  }
};
