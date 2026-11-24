import mongoose from 'mongoose';
import User from '../models/User.js';
import StudentProfile from '../models/StudentProfile.js';
import RecruiterProfile from '../models/RecruiterProfile.js';
import Company from '../models/Company.js';
import Job from '../models/Job.js';
import Application from '../models/Application.js';
import { createNotification } from '../services/notificationService.js';

/**
 * Helper to sanitize cell values and prevent spreadsheet formula injection
 */
const sanitizeCsvCell = (value) => {
  if (value === null || value === undefined) return '""';
  let str = String(value).trim();
  // Prevent CSV injection if cell starts with =, +, -, @, \t, or \r
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  // Escape double quotes
  str = str.replace(/"/g, '""');
  return `"${str}"`;
};

/**
 * @route   GET /api/admin/dashboard/overview
 * @desc    Get aggregate system-wide counts and placement metrics
 * @access  Private (Admin only)
 */
export const getDashboardOverview = async (req, res, next) => {
  try {
    const now = new Date();

    const [
      totalStudents,
      activeStudents,
      inactiveStudents,
      totalRecruiters,
      totalCompanies,
      pendingCompanies,
      verifiedCompanies,
      rejectedCompanies,
      totalJobs,
      pendingJobApprovals,
      publishedJobs,
      closedJobs,
      expiredJobs,
      totalApplications,
      applicationsByStatusAgg,
      selectedApplicationsCount,
      uniqueSelectedStudentsAgg,
      uniqueShortlistedStudentsAgg
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'student', isActive: true }),
      User.countDocuments({ role: 'student', isActive: false }),
      User.countDocuments({ role: 'recruiter' }),
      Company.countDocuments(),
      Company.countDocuments({ verificationStatus: 'pending' }),
      Company.countDocuments({ verificationStatus: 'verified' }),
      Company.countDocuments({ verificationStatus: 'rejected' }),
      Job.countDocuments(),
      Job.countDocuments({ status: 'pending_approval' }),
      Job.countDocuments({ status: 'published' }),
      Job.countDocuments({ status: 'closed' }),
      Job.countDocuments({ status: 'published', applicationDeadline: { $lt: now } }),
      Application.countDocuments(),
      Application.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Application.countDocuments({ status: 'selected' }),
      Application.aggregate([
        { $match: { status: 'selected' } },
        { $group: { _id: '$student' } },
        { $count: 'count' }
      ]),
      Application.aggregate([
        { $match: { status: 'shortlisted' } },
        { $group: { _id: '$student' } },
        { $count: 'count' }
      ])
    ]);

    // Format applications by status map
    const applicationsByStatus = {
      applied: 0,
      under_review: 0,
      shortlisted: 0,
      selected: 0,
      rejected: 0,
      withdrawn: 0
    };
    applicationsByStatusAgg.forEach((item) => {
      if (item._id && applicationsByStatus[item._id] !== undefined) {
        applicationsByStatus[item._id] = item.count;
      }
    });

    const uniqueSelectedStudents = uniqueSelectedStudentsAgg[0]?.count || 0;
    const uniqueShortlistedStudents = uniqueShortlistedStudentsAgg[0]?.count || 0;

    return res.status(200).json({
      success: true,
      metrics: {
        students: {
          total: totalStudents,
          active: activeStudents,
          inactive: inactiveStudents
        },
        recruiters: {
          total: totalRecruiters
        },
        companies: {
          total: totalCompanies,
          pending: pendingCompanies,
          verified: verifiedCompanies,
          rejected: rejectedCompanies
        },
        jobs: {
          total: totalJobs,
          pendingApproval: pendingJobApprovals,
          published: publishedJobs,
          closed: closedJobs,
          expired: expiredJobs
        },
        applications: {
          total: totalApplications,
          byStatus: applicationsByStatus,
          totalSelectedApplications: selectedApplicationsCount,
          uniqueShortlistedStudents,
          uniqueSelectedStudents
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/admin/students
 * @desc    Get student list with search, filtering, and pagination
 * @access  Private (Admin only)
 */
export const getStudentsList = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const { search, branch, graduationYear, academicVerificationStatus, isActive } = req.query;

    // Build User search filter
    const userFilter = { role: 'student' };
    if (isActive !== undefined && isActive !== '') {
      userFilter.isActive = isActive === 'true';
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      userFilter.$or = [{ name: searchRegex }, { email: searchRegex }];
    }

    // Match candidate users
    const matchedUsers = await User.find(userFilter).select('_id');
    const matchedUserIds = matchedUsers.map((u) => u._id);

    // Build StudentProfile filter
    const profileFilter = { user: { $in: matchedUserIds } };

    if (branch && branch.trim()) {
      profileFilter.branch = branch.trim().toUpperCase();
    }

    if (graduationYear && !isNaN(Number(graduationYear))) {
      profileFilter.graduationYear = Number(graduationYear);
    }

    if (
      academicVerificationStatus &&
      ['unverified', 'verified', 'rejected'].includes(academicVerificationStatus.toLowerCase())
    ) {
      profileFilter.academicVerificationStatus = academicVerificationStatus.toLowerCase();
    }

    const total = await StudentProfile.countDocuments(profileFilter);
    const profiles = await StudentProfile.find(profileFilter)
      .populate('user', 'name email role isActive createdAt')
      .populate('verifiedBy', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const totalPages = Math.ceil(total / limit) || (total === 0 ? 0 : 1);

    return res.status(200).json({
      success: true,
      students: profiles,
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
 * @route   GET /api/admin/students/:id
 * @desc    Get complete student profile details with academic history and applications
 * @access  Private (Admin only)
 */
export const getStudentDetails = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid student ID format.'
      });
    }

    // Find profile by profile ID or user ID
    let profile = await StudentProfile.findById(id)
      .populate('user', 'name email role isActive createdAt')
      .populate('verifiedBy', 'name email role')
      .populate('academicVerificationHistory.decidedBy', 'name email role');

    if (!profile) {
      profile = await StudentProfile.findOne({ user: id })
        .populate('user', 'name email role isActive createdAt')
        .populate('verifiedBy', 'name email role')
        .populate('academicVerificationHistory.decidedBy', 'name email role');
    }

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Student profile not found.'
      });
    }

    // Fetch student applications
    const applications = await Application.find({ student: profile.user._id })
      .populate('job', 'title location company salary stipend status')
      .populate('job.company', 'companyName')
      .sort({ appliedAt: -1 });

    return res.status(200).json({
      success: true,
      student: profile,
      applications
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/admin/students/:id/verify
 * @desc    Approve or reject a student's self-reported academic records with audit reason
 * @access  Private (Admin only)
 */
export const verifyStudentAcademic = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, reason, notes } = req.body;
    const adminId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid student ID format.'
      });
    }

    if (!status || !['verified', 'rejected', 'unverified'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be "verified", "rejected", or "unverified".'
      });
    }

    const decisionReason = (reason || notes || '').trim();

    if (status === 'rejected' && decisionReason.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'A rejection reason is required when rejecting academic verification.'
      });
    }

    let profile = await StudentProfile.findById(id);
    if (!profile) {
      profile = await StudentProfile.findOne({ user: id });
    }

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Student profile not found.'
      });
    }

    profile.academicVerificationStatus = status;
    profile.verificationNotes = decisionReason;
    profile.verifiedBy = adminId;
    profile.verifiedAt = new Date();

    if (!Array.isArray(profile.academicVerificationHistory)) {
      profile.academicVerificationHistory = [];
    }

    profile.academicVerificationHistory.push({
      status,
      decidedBy: adminId,
      reason: decisionReason || `Academic record marked as ${status} by administrator`,
      decidedAt: new Date()
    });

    await profile.save();

    // Trigger notification to student
    try {
      await createNotification({
        recipient: profile.user,
        type: 'application_status_changed',
        title: `Academic Records ${status === 'verified' ? 'Verified' : 'Review Updated'}`,
        message: `Your academic profile verification status has been set to "${status}" by the placement office.${decisionReason ? ` Note: ${decisionReason}` : ''}`,
        relatedEntity: {
          entityType: 'User',
          entityId: profile.user
        }
      });
    } catch {
      // Safe non-blocking notification
    }

    const updated = await StudentProfile.findById(profile._id)
      .populate('user', 'name email role isActive createdAt')
      .populate('verifiedBy', 'name email role')
      .populate('academicVerificationHistory.decidedBy', 'name email role');

    return res.status(200).json({
      success: true,
      message: `Academic verification status updated to '${status}'.`,
      student: updated
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/admin/students/:id/status
 * @desc    Activate or deactivate student account
 * @access  Private (Admin only)
 */
export const updateStudentStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ID format.'
      });
    }

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isActive must be a boolean.'
      });
    }

    // Try finding User directly or by StudentProfile
    let user = await User.findById(id);
    if (!user) {
      const profile = await StudentProfile.findById(id);
      if (profile && profile.user) {
        user = await User.findById(profile.user);
      }
    }

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found.'
      });
    }

    user.isActive = isActive;
    await user.save();

    return res.status(200).json({
      success: true,
      message: `Student account has been ${isActive ? 'activated' : 'deactivated'}.`,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/admin/jobs
 * @desc    List all jobs with status filtering, search, and pagination
 * @access  Private (Admin only)
 */
export const getAllAdminJobs = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const { status, search } = req.query;
    const filter = {};

    if (status && ['pending_approval', 'published', 'draft', 'rejected', 'closed'].includes(status)) {
      filter.status = status;
    }

    if (search && search.trim()) {
      filter.title = new RegExp(search.trim(), 'i');
    }

    const total = await Job.countDocuments(filter);
    const jobs = await Job.find(filter)
      .populate('company', 'companyName website location industry verificationStatus')
      .populate('createdBy', 'name email')
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 })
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
 * @route   GET /api/admin/analytics
 * @desc    Comprehensive placement analytics computed via database aggregations
 * @access  Private (Admin only)
 */
export const getPlacementAnalytics = async (req, res, next) => {
  try {
    const [
      appStatusAgg,
      uniqueSelectedStudentsAgg,
      branchSelectionsAgg,
      companyStatsAgg,
      jobStatsAgg,
      gradYearStatsAgg
    ] = await Promise.all([
      // 1. Applications by status
      Application.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),

      // 2. Unique students selected
      Application.aggregate([
        { $match: { status: 'selected' } },
        { $group: { _id: '$student' } },
        { $count: 'count' }
      ]),

      // 3. Selections by Branch
      Application.aggregate([
        { $match: { status: 'selected' } },
        {
          $lookup: {
            from: 'studentprofiles',
            localField: 'studentProfile',
            foreignField: '_id',
            as: 'profile'
          }
        },
        { $unwind: '$profile' },
        {
          $group: {
            _id: '$profile.branch',
            selectedCount: { $sum: 1 }
          }
        },
        { $sort: { selectedCount: -1 } }
      ]),

      // 4. Company-wise placement stats
      Application.aggregate([
        {
          $lookup: {
            from: 'jobs',
            localField: 'job',
            foreignField: '_id',
            as: 'jobDoc'
          }
        },
        { $unwind: '$jobDoc' },
        {
          $lookup: {
            from: 'companies',
            localField: 'jobDoc.company',
            foreignField: '_id',
            as: 'companyDoc'
          }
        },
        { $unwind: '$companyDoc' },
        {
          $group: {
            _id: '$companyDoc._id',
            companyName: { $first: '$companyDoc.companyName' },
            industry: { $first: '$companyDoc.industry' },
            totalApplications: { $sum: 1 },
            shortlistedCount: {
              $sum: { $cond: [{ $eq: ['$status', 'shortlisted'] }, 1, 0] }
            },
            selectedCount: {
              $sum: { $cond: [{ $eq: ['$status', 'selected'] }, 1, 0] }
            }
          }
        },
        { $sort: { selectedCount: -1, totalApplications: -1 } }
      ]),

      // 5. Job-wise placement stats
      Application.aggregate([
        {
          $lookup: {
            from: 'jobs',
            localField: 'job',
            foreignField: '_id',
            as: 'jobDoc'
          }
        },
        { $unwind: '$jobDoc' },
        {
          $lookup: {
            from: 'companies',
            localField: 'jobDoc.company',
            foreignField: '_id',
            as: 'companyDoc'
          }
        },
        { $unwind: { path: '$companyDoc', preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: '$jobDoc._id',
            title: { $first: '$jobDoc.title' },
            companyName: { $first: '$companyDoc.companyName' },
            status: { $first: '$jobDoc.status' },
            openings: { $first: '$jobDoc.openings' },
            totalApplications: { $sum: 1 },
            selectedCount: {
              $sum: { $cond: [{ $eq: ['$status', 'selected'] }, 1, 0] }
            }
          }
        },
        { $sort: { totalApplications: -1 } }
      ]),

      // 6. Placement stats by graduation year
      StudentProfile.aggregate([
        {
          $lookup: {
            from: 'applications',
            localField: '_id',
            foreignField: 'studentProfile',
            as: 'apps'
          }
        },
        {
          $project: {
            graduationYear: { $ifNull: ['$graduationYear', 'Unknown'] },
            hasApplications: { $gt: [{ $size: '$apps' }, 0] },
            isSelected: {
              $in: ['selected', '$apps.status']
            }
          }
        },
        {
          $group: {
            _id: '$graduationYear',
            totalStudents: { $sum: 1 },
            studentsApplied: {
              $sum: { $cond: ['$hasApplications', 1, 0] }
            },
            studentsSelected: {
              $sum: { $cond: ['$isSelected', 1, 0] }
            }
          }
        },
        { $sort: { _id: 1 } }
      ])
    ]);

    // Format applications by status
    const applicationsByStatus = {};
    let totalApps = 0;
    let totalSelected = 0;

    appStatusAgg.forEach((item) => {
      if (item._id) {
        applicationsByStatus[item._id] = item.count;
        totalApps += item.count;
        if (item._id === 'selected') totalSelected += item.count;
      }
    });

    const uniqueSelectedStudents = uniqueSelectedStudentsAgg[0]?.count || 0;
    const totalStudentsCount = await StudentProfile.countDocuments();

    // Defined conversion rates
    const applicationConversionRate =
      totalApps > 0 ? parseFloat(((totalSelected / totalApps) * 100).toFixed(2)) : 0;
    const studentPlacementRate =
      totalStudentsCount > 0
        ? parseFloat(((uniqueSelectedStudents / totalStudentsCount) * 100).toFixed(2))
        : 0;

    return res.status(200).json({
      success: true,
      analytics: {
        applicationsByStatus,
        totalApplications: totalApps,
        totalSelectedApplications: totalSelected,
        uniqueSelectedStudents,
        totalRegisteredStudents: totalStudentsCount,
        rates: {
          applicationConversionRate, // Percentage of submitted applications that resulted in selection
          studentPlacementRate // Percentage of student profiles that received at least one offer
        },
        selectionsByBranch: branchSelectionsAgg.map((b) => ({
          branch: b._id || 'UNSPECIFIED',
          selectedCount: b.selectedCount
        })),
        companyStats: companyStatsAgg,
        jobStats: jobStatsAgg,
        graduationYearStats: gradYearStatsAgg
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/admin/reports/:type/csv
 * @desc    Export placement data reports as CSV with injection protection
 * @access  Private (Admin only)
 */
export const exportReportCsv = async (req, res, next) => {
  try {
    const { type } = req.params;
    const validTypes = ['students', 'applications', 'companies'];

    if (!validTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        message: `Invalid report type '${type}'. Valid types are: ${validTypes.join(', ')}.`
      });
    }

    const todayStr = new Date().toISOString().split('T')[0];
    let csvContent = '';
    let filename = `placemate-${type}-report-${todayStr}.csv`;

    if (type === 'students') {
      // 1. Students report
      const { branch, graduationYear, academicVerificationStatus } = req.query;
      const filter = {};
      if (branch) filter.branch = branch.trim().toUpperCase();
      if (graduationYear && !isNaN(Number(graduationYear))) filter.graduationYear = Number(graduationYear);
      if (academicVerificationStatus) filter.academicVerificationStatus = academicVerificationStatus.toLowerCase();

      const profiles = await StudentProfile.find(filter)
        .populate('user', 'name email isActive')
        .sort({ branch: 1, graduationYear: -1 });

      const headers = [
        'Student Name',
        'Email',
        'Branch',
        'Degree',
        'Graduation Year',
        'CGPA',
        '10th %',
        '12th %',
        'Active Backlogs',
        'Verification Status',
        'Account Status'
      ];

      const rows = profiles.map((p) => [
        sanitizeCsvCell(p.user?.name || 'N/A'),
        sanitizeCsvCell(p.user?.email || 'N/A'),
        sanitizeCsvCell(p.branch || 'N/A'),
        sanitizeCsvCell(p.degree || 'N/A'),
        sanitizeCsvCell(p.graduationYear || 'N/A'),
        sanitizeCsvCell(p.cgpa !== undefined ? p.cgpa : 'N/A'),
        sanitizeCsvCell(p.tenthPercentage !== undefined ? p.tenthPercentage : 'N/A'),
        sanitizeCsvCell(p.twelfthPercentage !== undefined ? p.twelfthPercentage : 'N/A'),
        sanitizeCsvCell(p.activeBacklogs !== undefined ? p.activeBacklogs : 0),
        sanitizeCsvCell(p.academicVerificationStatus || 'unverified'),
        sanitizeCsvCell(p.user?.isActive ? 'Active' : 'Inactive')
      ]);

      csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    } else if (type === 'applications') {
      // 2. Applications report
      const { status } = req.query;
      const filter = {};
      if (status) filter.status = status;

      const applications = await Application.find(filter)
        .populate('student', 'name email')
        .populate('studentProfile', 'branch cgpa')
        .populate({
          path: 'job',
          select: 'title company',
          populate: { path: 'company', select: 'companyName' }
        })
        .sort({ appliedAt: -1 });

      const headers = [
        'Application ID',
        'Student Name',
        'Student Email',
        'Branch',
        'CGPA',
        'Job Title',
        'Company Name',
        'Applied Date',
        'Status',
        'Rejection Reason'
      ];

      const rows = applications.map((app) => [
        sanitizeCsvCell(app._id),
        sanitizeCsvCell(app.student?.name || 'N/A'),
        sanitizeCsvCell(app.student?.email || 'N/A'),
        sanitizeCsvCell(app.studentProfile?.branch || 'N/A'),
        sanitizeCsvCell(app.studentProfile?.cgpa !== undefined ? app.studentProfile.cgpa : 'N/A'),
        sanitizeCsvCell(app.job?.title || 'N/A'),
        sanitizeCsvCell(app.job?.company?.companyName || 'N/A'),
        sanitizeCsvCell(app.appliedAt ? new Date(app.appliedAt).toISOString().split('T')[0] : 'N/A'),
        sanitizeCsvCell(app.status),
        sanitizeCsvCell(app.rejectionReason || '')
      ]);

      csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    } else if (type === 'companies') {
      // 3. Companies report
      const { status } = req.query;
      const filter = {};
      if (status) filter.verificationStatus = status;

      const companies = await Company.find(filter)
        .populate('createdBy', 'name email')
        .sort({ companyName: 1 });

      const headers = [
        'Company Name',
        'Official Website',
        'Industry',
        'Location',
        'Company Size',
        'Verification Status',
        'Created By Name',
        'Created By Email'
      ];

      const rows = companies.map((c) => [
        sanitizeCsvCell(c.companyName),
        sanitizeCsvCell(c.website),
        sanitizeCsvCell(c.industry),
        sanitizeCsvCell(c.location),
        sanitizeCsvCell(c.companySize || 'N/A'),
        sanitizeCsvCell(c.verificationStatus),
        sanitizeCsvCell(c.createdBy?.name || 'N/A'),
        sanitizeCsvCell(c.createdBy?.email || 'N/A')
      ]);

      csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.status(200).send(csvContent);
  } catch (error) {
    next(error);
  }
};
