import express from 'express';
import { authenticate } from '../middleware/authMiddleware.js';
import { requireStudent, requireRecruiter, requireAdmin } from '../middleware/roleMiddleware.js';

const router = express.Router();

// Student-only test route
router.get('/student-only', authenticate, requireStudent, (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to the Student Area',
    role: req.user.role,
    user: req.user.name
  });
});

// Recruiter-only test route
router.get('/recruiter-only', authenticate, requireRecruiter, (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to the Recruiter Area',
    role: req.user.role,
    user: req.user.name
  });
});

// Admin-only test route
router.get('/admin-only', authenticate, requireAdmin, (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to the Admin Area',
    role: req.user.role,
    user: req.user.name
  });
});

export default router;
