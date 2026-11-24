/**
 * Role-Based Authorization Middleware Factory
 * Ensures req.user exists (set by authenticate middleware) and possesses one of the allowed roles.
 *
 * @param {...string} allowedRoles - List of authorized roles (e.g., 'student', 'recruiter', 'admin')
 */
export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required before checking roles.'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Access requires one of [${allowedRoles.join(', ')}] permissions.`
      });
    }

    next();
  };
};

// Convenience helpers
export const requireStudent = authorizeRoles('student');
export const requireRecruiter = authorizeRoles('recruiter');
export const requireAdmin = authorizeRoles('admin');
