import express from 'express';
import { getProfile, updateProfile } from '../controllers/recruiterController.js';
import { getRecruiterJobs } from '../controllers/jobController.js';
import {
  getJobApplications,
  getCandidateApplicationDetails,
  updateApplicationStatus,
  getJobApplicationSummary
} from '../controllers/recruiterApplicationController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { requireRecruiter, authorizeRoles } from '../middleware/roleMiddleware.js';

const router = express.Router();

// Recruiter personal profile & company job postings
router.get('/profile', authenticate, requireRecruiter, getProfile);
router.put('/profile', authenticate, requireRecruiter, updateProfile);
router.get('/jobs', authenticate, requireRecruiter, getRecruiterJobs);

// Candidate application management (Recruiters of owning company / Placement Admins)
router.get('/jobs/:jobId/applications', authenticate, authorizeRoles('recruiter', 'admin'), getJobApplications);
router.get('/jobs/:jobId/application-summary', authenticate, authorizeRoles('recruiter', 'admin'), getJobApplicationSummary);
router.get('/applications/:applicationId', authenticate, authorizeRoles('recruiter', 'admin'), getCandidateApplicationDetails);
router.patch('/applications/:applicationId/status', authenticate, authorizeRoles('recruiter', 'admin'), updateApplicationStatus);

export default router;
