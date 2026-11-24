import StudentProfile from '../models/StudentProfile.js';
import { calculateProfileCompletion } from '../services/profileCompletionService.js';

// Helper for validating URL format
const isValidUrl = (string) => {
  if (!string || typeof string !== 'string' || string.trim() === '') return true;
  try {
    const url = new URL(string.trim());
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

/**
 * @route   GET /api/students/profile
 * @desc    Get the authenticated student's placement profile
 * @access  Private (Student only)
 */
export const getProfile = async (req, res, next) => {
  try {
    // Derive user ID strictly from authenticated session
    const studentId = req.user._id;

    const profile = await StudentProfile.findOne({ user: studentId }).populate(
      'user',
      'name email role'
    );

    const completion = calculateProfileCompletion(profile);

    return res.status(200).json({
      success: true,
      profile: profile || null,
      completion
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/students/profile
 * @desc    Create or update the authenticated student's placement profile
 * @access  Private (Student only)
 */
export const updateProfile = async (req, res, next) => {
  try {
    const studentId = req.user._id;

    // Destructure ONLY allowed student-editable fields to prevent mass assignment
    const {
      phoneNumber,
      collegeName,
      degree,
      branch,
      graduationYear,
      cgpa,
      tenthPercentage,
      twelfthPercentage,
      activeBacklogs,
      totalBacklogs,
      skills,
      projects,
      internships,
      certifications,
      githubUrl,
      linkedinUrl,
      portfolioUrl
    } = req.body;

    // 1. Academic validation
    if (cgpa !== undefined && cgpa !== null && cgpa !== '') {
      const numCgpa = Number(cgpa);
      if (isNaN(numCgpa) || numCgpa < 0 || numCgpa > 10) {
        return res.status(400).json({
          success: false,
          message: 'CGPA must be a valid number between 0.0 and 10.0'
        });
      }
    }

    if (tenthPercentage !== undefined && tenthPercentage !== null && tenthPercentage !== '') {
      const numTenth = Number(tenthPercentage);
      if (isNaN(numTenth) || numTenth < 0 || numTenth > 100) {
        return res.status(400).json({
          success: false,
          message: '10th percentage must be a number between 0% and 100%'
        });
      }
    }

    if (twelfthPercentage !== undefined && twelfthPercentage !== null && twelfthPercentage !== '') {
      const numTwelfth = Number(twelfthPercentage);
      if (isNaN(numTwelfth) || numTwelfth < 0 || numTwelfth > 100) {
        return res.status(400).json({
          success: false,
          message: '12th percentage must be a number between 0% and 100%'
        });
      }
    }

    if (activeBacklogs !== undefined && activeBacklogs !== null && activeBacklogs !== '') {
      const numActive = Number(activeBacklogs);
      if (isNaN(numActive) || numActive < 0) {
        return res.status(400).json({
          success: false,
          message: 'Active backlogs cannot be negative'
        });
      }
    }

    if (totalBacklogs !== undefined && totalBacklogs !== null && totalBacklogs !== '') {
      const numTotal = Number(totalBacklogs);
      if (isNaN(numTotal) || numTotal < 0) {
        return res.status(400).json({
          success: false,
          message: 'Total backlogs cannot be negative'
        });
      }
    }

    if (graduationYear !== undefined && graduationYear !== null && graduationYear !== '') {
      const numGradYear = Number(graduationYear);
      if (isNaN(numGradYear) || numGradYear < 2000 || numGradYear > 2040) {
        return res.status(400).json({
          success: false,
          message: 'Graduation year must be between 2000 and 2040'
        });
      }
    }

    // 2. URL format validations
    if (githubUrl && !isValidUrl(githubUrl)) {
      return res.status(400).json({
        success: false,
        message: 'GitHub URL must be a valid HTTP or HTTPS link'
      });
    }

    if (linkedinUrl && !isValidUrl(linkedinUrl)) {
      return res.status(400).json({
        success: false,
        message: 'LinkedIn URL must be a valid HTTP or HTTPS link'
      });
    }

    if (portfolioUrl && !isValidUrl(portfolioUrl)) {
      return res.status(400).json({
        success: false,
        message: 'Portfolio URL must be a valid HTTP or HTTPS link'
      });
    }

    // 3. Assemble clean update object
    const updateData = {};

    if (phoneNumber !== undefined) updateData.phoneNumber = phoneNumber ? String(phoneNumber).trim() : '';
    if (collegeName !== undefined) updateData.collegeName = collegeName ? String(collegeName).trim() : '';
    if (degree !== undefined) updateData.degree = degree ? String(degree).trim() : '';
    if (branch !== undefined) updateData.branch = branch ? String(branch).trim().toUpperCase() : '';
    if (graduationYear !== undefined && graduationYear !== '') updateData.graduationYear = Number(graduationYear);
    if (cgpa !== undefined && cgpa !== '') updateData.cgpa = Number(cgpa);
    if (tenthPercentage !== undefined && tenthPercentage !== '') updateData.tenthPercentage = Number(tenthPercentage);
    if (twelfthPercentage !== undefined && twelfthPercentage !== '') updateData.twelfthPercentage = Number(twelfthPercentage);
    if (activeBacklogs !== undefined && activeBacklogs !== '') updateData.activeBacklogs = Number(activeBacklogs);
    if (totalBacklogs !== undefined && totalBacklogs !== '') updateData.totalBacklogs = Number(totalBacklogs);

    if (skills !== undefined) {
      updateData.skills = Array.isArray(skills)
        ? skills.map((s) => String(s).trim()).filter(Boolean)
        : [];
    }

    if (projects !== undefined) {
      updateData.projects = Array.isArray(projects)
        ? projects.filter((p) => p && p.title && p.title.trim())
        : [];
    }

    if (internships !== undefined) {
      updateData.internships = Array.isArray(internships)
        ? internships.filter((i) => i && i.company && i.company.trim())
        : [];
    }

    if (certifications !== undefined) {
      updateData.certifications = Array.isArray(certifications)
        ? certifications.filter((c) => c && c.name && c.name.trim())
        : [];
    }

    if (githubUrl !== undefined) updateData.githubUrl = githubUrl ? githubUrl.trim() : '';
    if (linkedinUrl !== undefined) updateData.linkedinUrl = linkedinUrl ? linkedinUrl.trim() : '';
    if (portfolioUrl !== undefined) updateData.portfolioUrl = portfolioUrl ? portfolioUrl.trim() : '';

    // Security: Student CANNOT mark themselves verified
    // Any updates automatically maintain or revert to 'unverified'
    updateData.academicVerificationStatus = 'unverified';

    // 4. Calculate updated profile completion
    const completion = calculateProfileCompletion(updateData);
    updateData.profileCompletion = completion;

    // 5. Atomic upsert
    const updatedProfile = await StudentProfile.findOneAndUpdate(
      { user: studentId },
      { $set: updateData },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    ).populate('user', 'name email role');

    return res.status(200).json({
      success: true,
      message: 'Placement profile saved successfully',
      profile: updatedProfile,
      completion
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/students/profile/completion
 * @desc    Get detailed completion status for the student's profile
 * @access  Private (Student only)
 */
export const getCompletion = async (req, res, next) => {
  try {
    const studentId = req.user._id;
    const profile = await StudentProfile.findOne({ user: studentId });
    const completion = calculateProfileCompletion(profile);

    return res.status(200).json({
      success: true,
      completion
    });
  } catch (error) {
    next(error);
  }
};
