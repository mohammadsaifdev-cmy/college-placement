import mongoose from 'mongoose';
import Company from '../models/Company.js';

/**
 * @route   GET /api/admin/companies
 * @desc    Get all companies with optional status filter (?status=pending|verified|rejected)
 * @access  Private (Admin only)
 */
export const getAllCompanies = async (req, res, next) => {
  try {
    const { status, search, page: pageQuery, limit: limitQuery } = req.query;

    const filter = {};
    if (status && ['pending', 'verified', 'rejected'].includes(status.toLowerCase())) {
      filter.verificationStatus = status.toLowerCase();
    }

    if (search && search.trim()) {
      filter.companyName = new RegExp(search.trim(), 'i');
    }

    const usePagination = Boolean(pageQuery || limitQuery);
    const page = Math.max(1, parseInt(pageQuery, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(limitQuery, 10) || 10));
    const skip = (page - 1) * limit;

    const total = await Company.countDocuments(filter);
    let query = Company.find(filter)
      .populate('createdBy', 'name email')
      .populate('recruiters', 'name email')
      .populate('verificationHistory.decidedBy', 'name email')
      .sort({ createdAt: -1 });

    if (usePagination) {
      query = query.skip(skip).limit(limit);
    }

    const companies = await query;
    const totalPages = Math.ceil(total / limit) || (total === 0 ? 0 : 1);

    return res.status(200).json({
      success: true,
      count: companies.length,
      companies,
      total,
      page: usePagination ? page : 1,
      limit: usePagination ? limit : total,
      totalPages: usePagination ? totalPages : 1
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/admin/companies/:id/verify
 * @desc    Approve or reject a company's verification request
 * @access  Private (Admin only)
 */
export const verifyCompany = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, reason } = req.body;

    // 1. Validate MongoDB ID format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid company ID format.'
      });
    }

    // 2. Validate status input
    if (!status || !['verified', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be either "verified" or "rejected".'
      });
    }

    // 3. Require reason on rejection
    if (status === 'rejected' && (!reason || typeof reason !== 'string' || reason.trim().length === 0)) {
      return res.status(400).json({
        success: false,
        message: 'A rejection reason is required when rejecting a company.'
      });
    }

    // 4. Fetch company
    const company = await Company.findById(id);
    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company not found.'
      });
    }

    // 5. Update status and append audit record
    const decisionReason =
      reason && reason.trim().length > 0
        ? reason.trim()
        : status === 'verified'
        ? 'Approved by Placement Faculty'
        : '';

    company.verificationStatus = status;
    company.verificationNotes = decisionReason;
    company.verificationHistory.push({
      status,
      decidedBy: req.user._id,
      reason: decisionReason,
      decidedAt: new Date()
    });

    await company.save();

    const populated = await Company.findById(company._id)
      .populate('createdBy', 'name email')
      .populate('recruiters', 'name email')
      .populate('verificationHistory.decidedBy', 'name email');

    return res.status(200).json({
      success: true,
      message: `Company ${status === 'verified' ? 'verified' : 'rejected'} successfully.`,
      company: populated
    });
  } catch (error) {
    next(error);
  }
};
