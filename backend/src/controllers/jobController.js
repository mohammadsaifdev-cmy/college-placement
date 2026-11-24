import mongoose from 'mongoose';
import Job from '../models/Job.js';
import Company from '../models/Company.js';
import RecruiterProfile from '../models/RecruiterProfile.js';
import StudentProfile from '../models/StudentProfile.js';
import Application from '../models/Application.js';
import { evaluateEligibility } from '../services/eligibilityService.js';

/**
 * Helper to validate eligibility criteria ranges
 */
const validateEligibilityCriteria = (criteria) => {
  if (!criteria) return null;

  if (criteria.minCgpa !== undefined && (criteria.minCgpa < 0 || criteria.minCgpa > 10)) {
    return 'Minimum CGPA must be between 0 and 10';
  }

  if (criteria.maxBacklogs !== undefined && criteria.maxBacklogs < 0) {
    return 'Maximum backlogs cannot be negative';
  }

  if (criteria.minTenthPercentage !== undefined && (criteria.minTenthPercentage < 0 || criteria.minTenthPercentage > 100)) {
    return '10th percentage must be between 0 and 100';
  }

  if (criteria.minTwelfthPercentage !== undefined && (criteria.minTwelfthPercentage < 0 || criteria.minTwelfthPercentage > 100)) {
    return '12th percentage must be between 0 and 100';
  }

  return null;
};

/**
 * @route   POST /api/jobs
 * @desc    Create a new job posting (recruiter only, company must be verified)
 * @access  Private (Recruiter only)
 */
export const createJob = async (req, res, next) => {
  try {
    const recruiterId = req.user._id;
    const {
      title,
      description,
      responsibilities,
      jobType,
      workMode,
      location,
      salary,
      stipend,
      requiredSkills,
      eligibilityCriteria,
      applicationDeadline,
      openings,
      status
    } = req.body;

    // 1. Verify recruiter is linked to a verified company
    const profile = await RecruiterProfile.findOne({ user: recruiterId });
    if (!profile || !profile.company) {
      return res.status(400).json({
        success: false,
        message: 'You must register or be associated with a company before creating job postings.'
      });
    }

    const company = await Company.findById(profile.company);
    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Associated company record not found.'
      });
    }

    if (company.verificationStatus !== 'verified') {
      return res.status(403).json({
        success: false,
        message: 'Company must be verified by an administrator before posting jobs.'
      });
    }

    // 2. Validate required fields
    if (!title || !description || !location || !applicationDeadline) {
      return res.status(400).json({
        success: false,
        message: 'Please provide job title, description, location, and application deadline.'
      });
    }

    if (title.trim().length < 3) {
      return res.status(400).json({
        success: false,
        message: 'Job title must be at least 3 characters long.'
      });
    }

    if (description.trim().length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Job description must be at least 10 characters long.'
      });
    }

    // 3. Validate deadline
    const deadlineDate = new Date(applicationDeadline);
    if (isNaN(deadlineDate.getTime()) || deadlineDate <= new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Application deadline must be a valid future date.'
      });
    }

    // 4. Validate openings
    const parsedOpenings = openings !== undefined ? Number(openings) : 1;
    if (isNaN(parsedOpenings) || parsedOpenings < 1) {
      return res.status(400).json({
        success: false,
        message: 'Number of openings must be at least 1.'
      });
    }

    // 5. Validate eligibility criteria
    const criteriaError = validateEligibilityCriteria(eligibilityCriteria);
    if (criteriaError) {
      return res.status(400).json({
        success: false,
        message: criteriaError
      });
    }

    // 6. Recruiter can save as 'draft' or 'pending_approval'. Direct 'published' is strictly forbidden.
    const initialStatus = status === 'draft' ? 'draft' : 'pending_approval';

    // 7. Create Job
    const job = await Job.create({
      company: company._id,
      createdBy: recruiterId,
      title: title.trim(),
      description: description.trim(),
      responsibilities: Array.isArray(responsibilities)
        ? responsibilities.map((r) => String(r).trim()).filter(Boolean)
        : [],
      jobType: jobType || 'full-time',
      workMode: workMode || 'onsite',
      location: location.trim(),
      salary: salary ? String(salary).trim() : '',
      stipend: stipend ? String(stipend).trim() : '',
      requiredSkills: Array.isArray(requiredSkills)
        ? requiredSkills.map((s) => String(s).trim()).filter(Boolean)
        : [],
      eligibilityCriteria: {
        minCgpa: eligibilityCriteria?.minCgpa !== undefined ? Number(eligibilityCriteria.minCgpa) : 0,
        eligibleBranches: Array.isArray(eligibilityCriteria?.eligibleBranches)
          ? eligibilityCriteria.eligibleBranches
          : [],
        maxBacklogs: eligibilityCriteria?.maxBacklogs !== undefined && eligibilityCriteria?.maxBacklogs !== null
          ? Number(eligibilityCriteria.maxBacklogs)
          : null,
        minTenthPercentage: eligibilityCriteria?.minTenthPercentage !== undefined ? Number(eligibilityCriteria.minTenthPercentage) : 0,
        minTwelfthPercentage: eligibilityCriteria?.minTwelfthPercentage !== undefined ? Number(eligibilityCriteria.minTwelfthPercentage) : 0,
        eligibleGraduationYears: Array.isArray(eligibilityCriteria?.eligibleGraduationYears)
          ? eligibilityCriteria.eligibleGraduationYears.map(Number).filter((y) => !isNaN(y))
          : []
      },
      applicationDeadline: deadlineDate,
      openings: parsedOpenings,
      status: initialStatus
    });

    return res.status(201).json({
      success: true,
      message: initialStatus === 'draft'
        ? 'Job posting saved as draft.'
        : 'Job posting submitted for placement officer approval.',
      job
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/recruiters/jobs
 * @desc    Get all jobs for authenticated recruiter's company (with status & pagination)
 * @access  Private (Recruiter only)
 */
export const getRecruiterJobs = async (req, res, next) => {
  try {
    const recruiterId = req.user._id;

    const profile = await RecruiterProfile.findOne({ user: recruiterId });
    if (!profile || !profile.company) {
      return res.status(200).json({
        success: true,
        jobs: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0
      });
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = { company: profile.company };
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const total = await Job.countDocuments(filter);
    const jobs = await Job.find(filter)
      .populate('company', 'companyName website location industry')
      .populate('createdBy', 'name email')
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const totalPages = Math.ceil(total / limit) || (total === 0 ? 0 : 1);

    // Compute application counts for returned jobs
    const jobIds = jobs.map((j) => j._id);
    const applicationCounts = await Application.aggregate([
      { $match: { job: { $in: jobIds } } },
      { $group: { _id: '$job', count: { $sum: 1 } } }
    ]);
    const countMap = {};
    applicationCounts.forEach((c) => {
      countMap[c._id.toString()] = c.count;
    });

    const jobsWithCounts = jobs.map((j) => {
      const obj = j.toObject();
      obj.applicationCount = countMap[j._id.toString()] || 0;
      return obj;
    });

    return res.status(200).json({
      success: true,
      jobs: jobsWithCounts,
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
 * @route   GET /api/jobs
 * @desc    Get published, active job postings (public/students with multi-field search and pagination)
 * @access  Public / Authenticated
 */
export const getJobsPublic = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    // Public query: published and deadline >= now
    const filter = {
      status: 'published',
      applicationDeadline: { $gte: new Date() }
    };

    // Keyword search across title, description, or requiredSkills
    const search = req.query.search || req.query.q;
    if (search && search.trim()) {
      const term = search.trim();
      filter.$or = [
        { title: { $regex: term, $options: 'i' } },
        { requiredSkills: { $regex: term, $options: 'i' } },
        { description: { $regex: term, $options: 'i' } }
      ];
    }

    // Filter by job type
    if (req.query.jobType) {
      filter.jobType = req.query.jobType;
    }

    // Filter by work mode
    if (req.query.workMode) {
      filter.workMode = req.query.workMode;
    }

    // Filter by location
    if (req.query.location && req.query.location.trim()) {
      filter.location = { $regex: req.query.location.trim(), $options: 'i' };
    }

    // Filter by eligible branch
    if (req.query.branch && req.query.branch.trim()) {
      filter['eligibilityCriteria.eligibleBranches'] = {
        $regex: req.query.branch.trim(),
        $options: 'i'
      };
    }

    // Filter by specific skill
    if (req.query.skill && req.query.skill.trim()) {
      filter.requiredSkills = {
        $regex: req.query.skill.trim(),
        $options: 'i'
      };
    }

    // Filter by company ID if provided
    if (req.query.company && mongoose.Types.ObjectId.isValid(req.query.company)) {
      filter.company = req.query.company;
    }

    const total = await Job.countDocuments(filter);
    const jobs = await Job.find(filter)
      .populate('company', 'companyName website location industry companySize verificationStatus')
      .select('-reviewedBy -reviewedAt -rejectionReason')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const totalPages = Math.ceil(total / limit) || (total === 0 ? 0 : 1);

    // Compute application counts for returned jobs
    const jobIds = jobs.map((j) => j._id);
    const applicationCounts = await Application.aggregate([
      { $match: { job: { $in: jobIds } } },
      { $group: { _id: '$job', count: { $sum: 1 } } }
    ]);
    const countMap = {};
    applicationCounts.forEach((c) => {
      countMap[c._id.toString()] = c.count;
    });

    const jobsWithCounts = jobs.map((j) => {
      const obj = j.toObject();
      obj.applicationCount = countMap[j._id.toString()] || 0;
      return obj;
    });

    return res.status(200).json({
      success: true,
      jobs: jobsWithCounts,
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
 * @route   GET /api/jobs/:id
 * @desc    Get detailed job by ID
 *          - Admin: views any job with review notes
 *          - Recruiter: views own company's jobs with full details; other companies' only if published
 *          - Student/Public: only views published & non-expired jobs with public fields
 * @access  Public / Authenticated
 */
export const getJobById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid job ID format.'
      });
    }

    const job = await Job.findById(id)
      .populate('company', 'companyName website location industry companySize verificationStatus recruiters')
      .populate('createdBy', 'name email')
      .populate('reviewedBy', 'name email');

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job posting not found.'
      });
    }

    const user = req.user;
    const isAdmin = user && user.role === 'admin';

    let isAssociatedRecruiter = false;
    if (user && user.role === 'recruiter') {
      const isCreator = job.createdBy && (job.createdBy._id ? job.createdBy._id.equals(user._id) : job.createdBy.equals(user._id));
      const profile = await RecruiterProfile.findOne({ user: user._id });
      const matchesCompany = profile?.company && job.company && (job.company._id ? job.company._id.equals(profile.company) : job.company.equals(profile.company));
      isAssociatedRecruiter = isCreator || matchesCompany;
    }

    // Admins and owning recruiters can view all statuses (draft, pending, published, rejected, closed)
    if (isAdmin || isAssociatedRecruiter) {
      return res.status(200).json({
        success: true,
        job
      });
    }

    // For students or public: only published and active jobs are visible
    const isExpired = job.applicationDeadline < new Date();
    if (job.status !== 'published' || isExpired) {
      return res.status(403).json({
        success: false,
        message: 'This job posting is not currently available or has closed.'
      });
    }

    // Safe public projection (strip private recruiter email and admin audit data)
    const safeJob = {
      _id: job._id,
      title: job.title,
      description: job.description,
      responsibilities: job.responsibilities,
      jobType: job.jobType,
      workMode: job.workMode,
      location: job.location,
      salary: job.salary,
      stipend: job.stipend,
      requiredSkills: job.requiredSkills,
      eligibilityCriteria: job.eligibilityCriteria,
      applicationDeadline: job.applicationDeadline,
      openings: job.openings,
      status: job.status,
      createdAt: job.createdAt,
      company: {
        _id: job.company?._id,
        companyName: job.company?.companyName,
        website: job.company?.website,
        location: job.company?.location,
        industry: job.company?.industry,
        companySize: job.company?.companySize
      }
    };

    // If requester is an authenticated student, evaluate and attach personal eligibility breakdown & existing application
    if (user && user.role === 'student') {
      const studentProfile = await StudentProfile.findOne({ user: user._id });
      safeJob.eligibility = evaluateEligibility(studentProfile, job);
      const existingApplication = await Application.findOne({ student: user._id, job: job._id }).select('status appliedAt withdrawnAt createdAt');
      safeJob.application = existingApplication || null;
    }

    return res.status(200).json({
      success: true,
      job: safeJob
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/jobs/:id
 * @desc    Update a job posting
 *          - Only authorized recruiter for the company
 *          - Reverts published job to 'pending_approval' if core details change
 *          - Recruiter can manually set status to 'closed', 'draft', or 'pending_approval'
 *          - Recruiter CANNOT set status to 'published'
 * @access  Private (Recruiter only)
 */
export const updateJob = async (req, res, next) => {
  try {
    const { id } = req.params;
    const recruiterId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid job ID format.'
      });
    }

    const job = await Job.findById(id);
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job posting not found.'
      });
    }

    // Ownership check
    const profile = await RecruiterProfile.findOne({ user: recruiterId });
    const isCreator = job.createdBy.equals(recruiterId);
    const isCompanyMember = profile?.company && job.company.equals(profile.company);

    if (!isCreator && !isCompanyMember) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this job posting.'
      });
    }

    const {
      title,
      description,
      responsibilities,
      jobType,
      workMode,
      location,
      salary,
      stipend,
      requiredSkills,
      eligibilityCriteria,
      applicationDeadline,
      openings,
      status: requestedStatus
    } = req.body;

    // Validate eligibility criteria if provided
    if (eligibilityCriteria) {
      const criteriaError = validateEligibilityCriteria(eligibilityCriteria);
      if (criteriaError) {
        return res.status(400).json({
          success: false,
          message: criteriaError
        });
      }
    }

    // Validate deadline if updated and not explicitly closing
    if (applicationDeadline !== undefined && requestedStatus !== 'closed') {
      const parsedDeadline = new Date(applicationDeadline);
      if (isNaN(parsedDeadline.getTime()) || parsedDeadline <= new Date()) {
        return res.status(400).json({
          success: false,
          message: 'Application deadline must be a valid future date.'
        });
      }
      job.applicationDeadline = parsedDeadline;
    }

    // Validate openings if updated
    if (openings !== undefined) {
      const parsedOpenings = Number(openings);
      if (isNaN(parsedOpenings) || parsedOpenings < 1) {
        return res.status(400).json({
          success: false,
          message: 'Number of openings must be at least 1.'
        });
      }
      job.openings = parsedOpenings;
    }

    // Check if core fields were modified
    let coreFieldsChanged = false;

    if (title !== undefined && title.trim() !== job.title) {
      if (title.trim().length < 3) {
        return res.status(400).json({
          success: false,
          message: 'Job title must be at least 3 characters long.'
        });
      }
      job.title = title.trim();
      coreFieldsChanged = true;
    }

    if (description !== undefined && description.trim() !== job.description) {
      if (description.trim().length < 10) {
        return res.status(400).json({
          success: false,
          message: 'Job description must be at least 10 characters long.'
        });
      }
      job.description = description.trim();
      coreFieldsChanged = true;
    }

    if (location !== undefined && location.trim() !== job.location) {
      job.location = location.trim();
      coreFieldsChanged = true;
    }

    if (jobType !== undefined && jobType !== job.jobType) {
      job.jobType = jobType;
      coreFieldsChanged = true;
    }

    if (workMode !== undefined && workMode !== job.workMode) {
      job.workMode = workMode;
      coreFieldsChanged = true;
    }

    if (salary !== undefined && salary !== job.salary) {
      job.salary = String(salary).trim();
      coreFieldsChanged = true;
    }

    if (stipend !== undefined && stipend !== job.stipend) {
      job.stipend = String(stipend).trim();
      coreFieldsChanged = true;
    }

    if (responsibilities !== undefined) {
      job.responsibilities = Array.isArray(responsibilities)
        ? responsibilities.map((r) => String(r).trim()).filter(Boolean)
        : [];
      coreFieldsChanged = true;
    }

    if (requiredSkills !== undefined) {
      job.requiredSkills = Array.isArray(requiredSkills)
        ? requiredSkills.map((s) => String(s).trim()).filter(Boolean)
        : [];
      coreFieldsChanged = true;
    }

    if (eligibilityCriteria !== undefined) {
      job.eligibilityCriteria = {
        minCgpa: eligibilityCriteria.minCgpa !== undefined ? Number(eligibilityCriteria.minCgpa) : job.eligibilityCriteria.minCgpa,
        eligibleBranches: Array.isArray(eligibilityCriteria.eligibleBranches)
          ? eligibilityCriteria.eligibleBranches
          : job.eligibilityCriteria.eligibleBranches,
        maxBacklogs: eligibilityCriteria.maxBacklogs !== undefined ? Number(eligibilityCriteria.maxBacklogs) : job.eligibilityCriteria.maxBacklogs,
        minTenthPercentage: eligibilityCriteria.minTenthPercentage !== undefined ? Number(eligibilityCriteria.minTenthPercentage) : job.eligibilityCriteria.minTenthPercentage,
        minTwelfthPercentage: eligibilityCriteria.minTwelfthPercentage !== undefined ? Number(eligibilityCriteria.minTwelfthPercentage) : job.eligibilityCriteria.minTwelfthPercentage,
        eligibleGraduationYears: Array.isArray(eligibilityCriteria.eligibleGraduationYears)
          ? eligibilityCriteria.eligibleGraduationYears.map(Number).filter((y) => !isNaN(y))
          : job.eligibilityCriteria.eligibleGraduationYears
      };
      coreFieldsChanged = true;
    }

    // Status transition rules:
    // 1. Recruiter CANNOT set status to 'published'
    if (requestedStatus === 'published') {
      // Disallowed: ignore or revert to pending_approval
      if (job.status !== 'published') {
        job.status = 'pending_approval';
      }
    } else if (requestedStatus === 'closed') {
      job.status = 'closed';
    } else if (requestedStatus === 'draft') {
      job.status = 'draft';
    } else if (requestedStatus === 'pending_approval') {
      job.status = 'pending_approval';
      job.reviewedBy = null;
      job.reviewedAt = null;
      job.rejectionReason = '';
    } else if (job.status === 'published' && coreFieldsChanged) {
      // Critical security rule: if published job is modified, revert to pending_approval
      job.status = 'pending_approval';
      job.reviewedBy = null;
      job.reviewedAt = null;
      job.rejectionReason = '';
    }

    await job.save();

    return res.status(200).json({
      success: true,
      message: job.status === 'pending_approval' && coreFieldsChanged
        ? 'Job updated successfully. Since core details changed, it has been submitted for placement officer re-approval.'
        : 'Job posting updated successfully.',
      job
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/jobs/:id
 * @desc    Delete a job posting (owner recruiter only)
 * @access  Private (Recruiter only)
 */
export const deleteJob = async (req, res, next) => {
  try {
    const { id } = req.params;
    const recruiterId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid job ID format.'
      });
    }

    const job = await Job.findById(id);
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job posting not found.'
      });
    }

    // Ownership check
    const profile = await RecruiterProfile.findOne({ user: recruiterId });
    const isCreator = job.createdBy.equals(recruiterId);
    const isCompanyMember = profile?.company && job.company.equals(profile.company);

    if (!isCreator && !isCompanyMember) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this job posting.'
      });
    }

    await Job.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: 'Job posting deleted successfully.'
    });
  } catch (error) {
    next(error);
  }
};
