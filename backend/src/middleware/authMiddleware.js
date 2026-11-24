import User from '../models/User.js';
import { verifyJwt } from '../utils/token.js';

/**
 * Authentication Middleware
 * Validates JWT token from HttpOnly cookie or Authorization header,
 * checks user existence and active status, and binds user to req.user.
 */
export const authenticate = async (req, res, next) => {
  let token;

  // 1. Check for token in HttpOnly cookies
  if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }
  // 2. Fallback to Authorization: Bearer <token>
  else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  // Reject if no token is found
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. No token provided.'
    });
  }

  try {
    // Verify signature & expiration
    const decoded = verifyJwt(token);

    if (!decoded || !decoded.userId) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token payload.'
      });
    }

    // Retrieve active user from database
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User belonging to this token no longer exists.'
      });
    }

    // Check if account has been deactivated
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact administration.'
      });
    }

    // Attach user to request
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Your session has expired. Please log in again.'
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Invalid authentication token.'
    });
  }
};

/**
 * Optional Authentication Middleware
 * If a valid token is present, attaches req.user.
 * If no token or invalid token, allows request to proceed with req.user = null.
 */
export const optionalAuthenticate = async (req, res, next) => {
  let token;

  if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const decoded = verifyJwt(token);
    if (decoded && decoded.userId) {
      const user = await User.findById(decoded.userId);
      if (user && user.isActive) {
        req.user = user;
      }
    }
  } catch {
    // Guest access fallback
    req.user = null;
  }

  next();
};

export const authenticateToken = authenticate;
export default authenticate;

