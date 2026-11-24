import express from 'express';
import {
  createJob,
  getJobsPublic,
  getJobById,
  updateJob,
  deleteJob
} from '../controllers/jobController.js';
import {
  getJobEligibility,
  getEligibleJobs
} from '../controllers/eligibilityController.js';
import { authenticate, optionalAuthenticate } from '../middleware/authMiddleware.js';
import { requireRecruiter, requireStudent } from '../middleware/roleMiddleware.js';

const router = express.Router();

// Public / student listings
router.get('/', optionalAuthenticate, getJobsPublic);

// Student: List jobs matching personal eligibility criteria (must precede /:id)
router.get('/eligible', authenticate, requireStudent, getEligibleJobs);

// Recruiter creates job
router.post('/', authenticate, requireRecruiter, createJob);

// Job details (public safe view or full view for admin/recruiter owner)
router.get('/:id', optionalAuthenticate, getJobById);

// Student: Check eligibility breakdown for specific job
router.get('/:id/eligibility', authenticate, requireStudent, getJobEligibility);

// Recruiter updates job
router.put('/:id', authenticate, requireRecruiter, updateJob);

// Recruiter deletes job
router.delete('/:id', authenticate, requireRecruiter, deleteJob);

export default router;
