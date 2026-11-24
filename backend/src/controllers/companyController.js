import mongoose from 'mongoose';
import Company from '../models/Company.js';
import RecruiterProfile from '../models/RecruiterProfile.js';
import Job from '../models/Job.js';

// Helper for validating URL format
const isValidUrl = (string) => {
  if (!string || typeof string !== 'string') return false;
  try {
    const url = new URL(string.trim());
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

/**
 * @route   POST /api/companies
 * @desc    Register a new company (creates pending company & links recruiter)
 * @access  Private (Recruiter only)
 */
export const createCompany = async (req, res, next) => {
  try {
    const recruiterId = req.user._id;
    const { companyName, website, industry, description, location, companySize } = req.body;

    // 1. Validate required fields
    if (!companyName || !website || !industry || !description || !location) {
      return res.status(400).json({
        success: false,
        message: 'Please provide company name, website, industry, description, and location.'
      });
    }

    // 2. Validate URL format
    if (!isValidUrl(website)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid website URL starting with http:// or https://'
      });
    }

    // 3. Ensure recruiter profile exists and is not already linked to a company
    let profile = await RecruiterProfile.findOne({ user: recruiterId });
    if (!profile) {
      profile = await RecruiterProfile.create({ user: recruiterId });
    }

    if (profile.company) {
      return res.status(400).json({
        success: false,
        message: 'You are already associated with a registered company.'
      });
    }

    // 4. Check for duplicate company name (case-insensitive)
    const normalizedName = companyName.trim();
    const existing = await Company.findOne({
      companyName: { $regex: new RegExp(`^${normalizedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A company with this name has already been registered. Please contact your company administrator or placement faculty.'
      });
    }

    // 5. Create company with 'pending' verification status
    // Mass assignment prevention: ignore any client-supplied verificationStatus, verificationNotes, etc.
    const company = await Company.create({
      companyName: normalizedName,
      website: website.trim(),
      industry: industry.trim(),
      description: description.trim(),
      location: location.trim(),
      companySize: companySize || '51-200',
      createdBy: recruiterId,
      recruiters: [recruiterId],
      verificationStatus: 'pending',
      verificationNotes: '',
      verificationHistory: [
        {
          status: 'pending',
          decidedBy: null,
          reason: 'Initial company registration submission',
          decidedAt: new Date()
        }
      ]
    });

    // 6. Link company reference to recruiter profile
    profile.company = company._id;
    await profile.save();

    return res.status(201).json({
      success: true,
      message: 'Company registered successfully. Verification request is pending faculty review.',
      company
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/companies/my
 * @desc    Get the company associated with the authenticated recruiter
 * @access  Private (Recruiter only)
 */
export const getMyCompany = async (req, res, next) => {
  try {
    const recruiterId = req.user._id;

    const profile = await RecruiterProfile.findOne({ user: recruiterId });

    if (!profile || !profile.company) {
      return res.status(200).json({
        success: true,
        company: null
      });
    }

    const company = await Company.findById(profile.company)
      .populate('createdBy', 'name email')
      .populate('recruiters', 'name email');

    return res.status(200).json({
      success: true,
      company
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/companies/my
 * @desc    Update recruiter's company details (re-triggers pending review if previously rejected)
 * @access  Private (Recruiter only)
 */
export const updateMyCompany = async (req, res, next) => {
  try {
    const recruiterId = req.user._id;
    const { website, industry, description, location, companySize } = req.body;

    const profile = await RecruiterProfile.findOne({ user: recruiterId });
    if (!profile || !profile.company) {
      return res.status(404).json({
        success: false,
        message: 'No associated company found to update. Please register a company first.'
      });
    }

    const company = await Company.findById(profile.company);
    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company record not found.'
      });
    }

    // Validate website if provided
    if (website && !isValidUrl(website)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid website URL.'
      });
    }

    if (website !== undefined) company.website = website.trim();
    if (industry !== undefined) company.industry = industry.trim();
    if (description !== undefined) company.description = description.trim();
    if (location !== undefined) company.location = location.trim();
    if (companySize !== undefined) company.companySize = companySize;

    // If company was rejected, updating information moves it back to pending for re-evaluation
    if (company.verificationStatus === 'rejected') {
      company.verificationStatus = 'pending';
      company.verificationNotes = 'Resubmitted by recruiter after information update';
      company.verificationHistory.push({
        status: 'pending',
        decidedBy: null,
        reason: 'Resubmitted by recruiter after updating details',
        decidedAt: new Date()
      });
    }

    await company.save();

    return res.status(200).json({
      success: true,
      message: 'Company details updated successfully.',
      company
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/companies/:id
 * @desc    Get company details by ID (public view for students, full view for associated recruiter/admin)
 * @access  Private (Authenticated users)
 */
export const getCompanyById = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Validate MongoDB ID format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid company ID format.'
      });
    }

    const company = await Company.findById(id)
      .populate('createdBy', 'name email')
      .populate('recruiters', 'name email')
      .populate('verificationHistory.decidedBy', 'name email');

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company not found.'
      });
    }

    const isRequesterAdmin = req.user && req.user.role === 'admin';
    const isAssociatedRecruiter =
      req.user &&
      company.recruiters.some(
        (r) => (r._id ? r._id.toString() : r.toString()) === req.user._id.toString()
      );

    // Fetch active published jobs for this company
    const now = new Date();
    const activeJobs = await Job.find({
      company: company._id,
      status: 'published',
      applicationDeadline: { $gte: now }
    })
      .select('title jobType workMode location salary stipend applicationDeadline openings createdAt')
      .sort({ createdAt: -1 });

    // If authorized admin or associated recruiter -> return full profile with audit notes
    if (isRequesterAdmin || isAssociatedRecruiter) {
      const fullCompanyObj = company.toObject();
      fullCompanyObj.activeJobs = activeJobs;
      return res.status(200).json({
        success: true,
        company: fullCompanyObj
      });
    }

    // For other users (e.g. students):
    // Only verified companies are publicly accessible
    if (company.verificationStatus !== 'verified') {
      return res.status(403).json({
        success: false,
        message: 'This company is not currently verified or accessible.'
      });
    }

    // Return safe public fields only (do not expose internal audit history or recruiter IDs)
    return res.status(200).json({
      success: true,
      company: {
        _id: company._id,
        companyName: company.companyName,
        website: company.website,
        industry: company.industry,
        description: company.description,
        location: company.location,
        companySize: company.companySize,
        verificationStatus: company.verificationStatus,
        createdAt: company.createdAt,
        activeJobs
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/companies
 * @desc    Get verified partner companies (accessible to students, recruiters, and admins)
 * @access  Private (Authenticated users)
 */
export const getVerifiedCompanies = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const skip = (page - 1) * limit;

    const filter = { verificationStatus: 'verified' };

    const search = req.query.search || req.query.q;
    if (search && search.trim()) {
      const term = search.trim();
      filter.$or = [
        { companyName: { $regex: term, $options: 'i' } },
        { industry: { $regex: term, $options: 'i' } },
        { location: { $regex: term, $options: 'i' } },
        { description: { $regex: term, $options: 'i' } }
      ];
    }

    if (req.query.industry && req.query.industry.trim()) {
      filter.industry = { $regex: req.query.industry.trim(), $options: 'i' };
    }

    if (req.query.location && req.query.location.trim()) {
      filter.location = { $regex: req.query.location.trim(), $options: 'i' };
    }

    const total = await Company.countDocuments(filter);
    const companies = await Company.find(filter)
      .select('companyName website industry description location companySize verificationStatus createdAt')
      .sort({ companyName: 1 })
      .skip(skip)
      .limit(limit);

    // Compute active job counts for each company
    const companyIds = companies.map((c) => c._id);
    const now = new Date();
    const jobCounts = await Job.aggregate([
      {
        $match: {
          company: { $in: companyIds },
          status: 'published',
          applicationDeadline: { $gte: now }
        }
      },
      {
        $group: {
          _id: '$company',
          count: { $sum: 1 }
        }
      }
    ]);

    const jobCountMap = {};
    jobCounts.forEach((jc) => {
      jobCountMap[jc._id.toString()] = jc.count;
    });

    const companiesWithJobCount = companies.map((c) => {
      const obj = c.toObject();
      obj.activeJobCount = jobCountMap[c._id.toString()] || 0;
      return obj;
    });

    const totalPages = Math.ceil(total / limit) || (total === 0 ? 0 : 1);

    return res.status(200).json({
      success: true,
      companies: companiesWithJobCount,
      page,
      limit,
      total,
      totalPages
    });
  } catch (error) {
    next(error);
  }
};
