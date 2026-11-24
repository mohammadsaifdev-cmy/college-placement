import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { sendTokenResponse, clearTokenCookie } from '../utils/token.js';

// Regular expression for validating email formats
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

/**
 * @route   POST /api/auth/register
 * @desc    Register a new student or recruiter user
 * @access  Public
 */
export const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    // 1. Validate required fields
    if (!name || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, password, and role.'
      });
    }

    // 2. Reject public admin registration
    if (role.toLowerCase() === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Public registration for the administrator role is not allowed.'
      });
    }

    // 3. Validate role is student or recruiter
    const normalizedRole = role.toLowerCase().trim();
    if (!['student', 'recruiter'].includes(normalizedRole)) {
      return res.status(400).json({
        success: false,
        message: 'Role must be either "student" or "recruiter".'
      });
    }

    // 4. Validate name length
    const trimmedName = name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 100) {
      return res.status(400).json({
        success: false,
        message: 'Name must be between 2 and 100 characters.'
      });
    }

    // 5. Validate email format
    const normalizedEmail = email.toLowerCase().trim();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.'
      });
    }

    // 6. Validate password complexity / length
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long.'
      });
    }

    // 7. Check if user already exists
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.'
      });
    }

    // 8. Hash password securely
    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);

    // 9. Create user record (never assign unapproved properties)
    const newUser = await User.create({
      name: trimmedName,
      email: normalizedEmail,
      passwordHash,
      role: normalizedRole,
      isActive: true
    });

    // 10. Return token & safe user profile
    return sendTokenResponse(newUser, 201, res, 'Registration successful');
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user & return token
 * @access  Public
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // 1. Validate presence of credentials
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.'
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // 2. Fetch user by email
    const user = await User.findOne({ email: normalizedEmail });

    // 3. Verify credentials securely without disclosing which field failed
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    // 4. Reject inactive accounts
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact administration.'
      });
    }

    // 5. Send token response
    return sendTokenResponse(user, 200, res, 'Login successful');
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/auth/me
 * @desc    Get current authenticated user profile
 * @access  Private (Authenticated)
 */
export const getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user.toJSON ? req.user.toJSON() : req.user
  });
};

/**
 * @route   POST /api/auth/logout
 * @desc    Log out current user & clear authentication cookie
 * @access  Private (Authenticated)
 */
export const logout = async (req, res) => {
  clearTokenCookie(res);
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully'
  });
};
