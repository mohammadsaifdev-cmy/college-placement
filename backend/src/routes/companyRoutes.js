import express from 'express';
import {
  createCompany,
  getMyCompany,
  updateMyCompany,
  getCompanyById,
  getVerifiedCompanies
} from '../controllers/companyController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { requireRecruiter } from '../middleware/roleMiddleware.js';

const router = express.Router();

// Authenticated verified companies listing (for students, recruiters, and admins)
router.get('/', authenticate, getVerifiedCompanies);

// Recruiter company management routes
router.post('/', authenticate, requireRecruiter, createCompany);
router.get('/my', authenticate, requireRecruiter, getMyCompany);
router.put('/my', authenticate, requireRecruiter, updateMyCompany);

// Authenticated viewing of company by ID (public view for students, full view for associated recruiter/admin)
router.get('/:id', authenticate, getCompanyById);

export default router;
