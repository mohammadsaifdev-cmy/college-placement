import express from 'express';
import { authenticate } from '../middleware/authMiddleware.js';
import { requireStudent } from '../middleware/roleMiddleware.js';
import {
  createApplication,
  getMyApplications,
  getApplicationStats,
  checkJobApplication,
  getApplicationById,
  withdrawApplication
} from '../controllers/applicationController.js';

const router = express.Router();

// Student-specific endpoints
router.post('/', authenticate, requireStudent, createApplication);
router.get('/my', authenticate, requireStudent, getMyApplications);
router.get('/stats', authenticate, requireStudent, getApplicationStats);
router.get('/check/:jobId', authenticate, requireStudent, checkJobApplication);
router.patch('/:id/withdraw', authenticate, requireStudent, withdrawApplication);

// Application details endpoint (authenticated: student owner, company recruiter, admin)
router.get('/:id', authenticate, getApplicationById);

export default router;
