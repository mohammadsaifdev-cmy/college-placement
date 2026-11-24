import RecruiterProfile from '../models/RecruiterProfile.js';

/**
 * @route   GET /api/recruiters/profile
 * @desc    Get authenticated recruiter's profile
 * @access  Private (Recruiter only)
 */
export const getProfile = async (req, res, next) => {
  try {
    const recruiterId = req.user._id;

    let profile = await RecruiterProfile.findOne({ user: recruiterId })
      .populate('user', 'name email role')
      .populate('company');

    // Auto-create initial profile document if one doesn't exist yet
    if (!profile) {
      profile = await RecruiterProfile.create({ user: recruiterId });
      profile = await RecruiterProfile.findById(profile._id)
        .populate('user', 'name email role')
        .populate('company');
    }

    return res.status(200).json({
      success: true,
      profile
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/recruiters/profile
 * @desc    Update authenticated recruiter's profile (designation, phone)
 * @access  Private (Recruiter only)
 */
export const updateProfile = async (req, res, next) => {
  try {
    const recruiterId = req.user._id;
    const { designation, phoneNumber } = req.body;

    const updateData = {};
    if (designation !== undefined) updateData.designation = String(designation).trim();
    if (phoneNumber !== undefined) updateData.phoneNumber = String(phoneNumber).trim();

    // Find and update recruiter profile (preventing mass assignment of user or company)
    const profile = await RecruiterProfile.findOneAndUpdate(
      { user: recruiterId },
      { $set: updateData },
      { new: true, upsert: true, runValidators: true }
    )
      .populate('user', 'name email role')
      .populate('company');

    return res.status(200).json({
      success: true,
      message: 'Recruiter profile updated successfully',
      profile
    });
  } catch (error) {
    next(error);
  }
};
