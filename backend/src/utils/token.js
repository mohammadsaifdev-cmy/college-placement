import jwt from 'jsonwebtoken';

/**
 * Sign a new JWT with user payload
 * @param {Object} payload - { userId, role }
 * @returns {string} Signed JWT
 */
export const signToken = (payload) => {
  const secret = process.env.JWT_SECRET || 'placemate_fallback_secret_key_2026';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

  return jwt.sign(payload, secret, { expiresIn });
};

/**
 * Verify and decode a JWT
 * @param {string} token 
 * @returns {Object} Decoded payload
 */
export const verifyJwt = (token) => {
  const secret = process.env.JWT_SECRET || 'placemate_fallback_secret_key_2026';
  return jwt.verify(token, secret);
};

/**
 * Get cookie options based on current environment
 * @returns {Object}
 */
export const getCookieOptions = () => {
  const isProduction = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true, // Prevents client-side scripts from reading the cookie
    secure: isProduction, // HTTPS only in production
    sameSite: isProduction ? 'none' : 'lax', // CSRF mitigation
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days in milliseconds
  };
};

/**
 * Set HTTP-only auth cookie and send standard JSON response
 * @param {Object} user - User document
 * @param {number} statusCode - HTTP status code
 * @param {Object} res - Express response object
 * @param {string} message - Success message
 */
export const sendTokenResponse = (user, statusCode, res, message = 'Success') => {
  const token = signToken({
    userId: user._id.toString(),
    role: user.role
  });

  const cookieOptions = getCookieOptions();
  res.cookie('token', token, cookieOptions);

  return res.status(statusCode).json({
    success: true,
    message,
    token, // Also provided in payload for programmatic API clients/tests
    user: user.toJSON ? user.toJSON() : user
  });
};

/**
 * Clear the authentication cookie
 * @param {Object} res - Express response object
 */
export const clearTokenCookie = (res) => {
  const isProduction = process.env.NODE_ENV === 'production';
  res.clearCookie('token', {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax'
  });
};
