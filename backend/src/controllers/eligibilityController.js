import mongoose from 'mongoose';
import Job from '../models/Job.js';
import StudentProfile from '../models/StudentProfile.js';
import { evaluateEligibility } from '../services/eligibilityService.js';

/**
 * @route   GET /api/jobs/:id/eligibility
 * @desc    Evaluate student eligibility for a specific published job
 * @access  Private (Student only)
 */
export const getJobEligibility = async (req, res, next) => {
  try {
    const { id } = req.params;
    const studentUserId = req.user._id;

    // Validate MongoDB ID format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid job ID format.'
      });
    }

    const job = await Job.findById(id)
      .populate('company', 'companyName website location industry companySize verificationStatus');

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job posting not found.'
      });
    }

    // Do not expose draft, pending, rejected, or closed/expired jobs to students
    const isExpired = job.applicationDeadline < new Date();
    if (job.status !== 'published' || isExpired) {
      return res.status(404).json({
        success: false,
        message: 'This job posting is not active, published, or available for eligibility evaluation.'
      });
    }

    // Retrieve the authenticated student's profile only
    const studentProfile = await StudentProfile.findOne({ user: studentUserId });

    const eligibility = evaluateEligibility(studentProfile, job);

    return res.status(200).json({
      success: true,
      job: {
        _id: job._id,
        title: job.title,
        company: job.company,
        location: job.location,
        jobType: job.jobType,
        workMode: job.workMode,
        salary: job.salary,
        stipend: job.stipend,
        applicationDeadline: job.applicationDeadline,
        eligibilityCriteria: job.eligibilityCriteria
      },
      eligibility
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/jobs/eligible
 * @desc    Get published, active jobs where authenticated student is eligible
 * @access  Private (Student only)
 */
export const getEligibleJobs = async (req, res, next) => {
  try {
    const studentUserId = req.user._id;

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));

    // Retrieve authenticated student's profile only
    const studentProfile = await StudentProfile.findOne({ user: studentUserId });

    // If student has no profile, they cannot be eligible for any jobs
    if (!studentProfile) {
      return res.status(200).json({
        success: true,
        jobs: [],
        total: 0,
        page,
        limit,
        totalPages: 0,
        message: 'Please complete your student profile to evaluate eligible jobs.'
      });
    }

    // Query active, published jobs
    const activeJobs = await Job.find({
      status: 'published',
      applicationDeadline: { $gte: new Date() }
    })
      .populate('company', 'companyName website location industry companySize verificationStatus')
      .select('-reviewedBy -reviewedAt -rejectionReason')
      .sort({ createdAt: -1 });

    // Evaluate each job and keep only matching ones
    const eligibleJobsWithResults = [];
    for (const job of activeJobs) {
      const evaluation = evaluateEligibility(studentProfile, job);
      if (evaluation.eligible === true) {
        const jobObj = job.toObject();
        jobObj.eligibility = evaluation;
        eligibleJobsWithResults.push(jobObj);
      }
    }

    const total = eligibleJobsWithResults.length;
    const totalPages = Math.ceil(total / limit) || (total === 0 ? 0 : 1);
    const paginatedJobs = eligibleJobsWithResults.slice((page - 1) * limit, page * limit);

    return res.status(200).json({
      success: true,
      jobs: paginatedJobs,
      total,
      page,
      limit,
      totalPages
    });
  } catch (error) {
    next(error);
  }
};
