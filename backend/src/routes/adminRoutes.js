import express from 'express';
import { getAllCompanies, verifyCompany } from '../controllers/adminCompanyController.js';
import {
  getPendingJobs,
  approveJob,
  rejectJob
} from '../controllers/adminJobController.js';
import {
  getDashboardOverview,
  getStudentsList,
  getStudentDetails,
  verifyStudentAcademic,
  updateStudentStatus,
  getAllAdminJobs,
  getPlacementAnalytics,
  exportReportCsv
} from '../controllers/adminController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { requireAdmin } from '../middleware/roleMiddleware.js';

const router = express.Router();

// All admin routes strictly require authenticated admin role
router.use(authenticate, requireAdmin);

// 1. Dashboard Overview Metrics
router.get('/dashboard/overview', getDashboardOverview);

// 2. Placement Analytics
router.get('/analytics', getPlacementAnalytics);

// 3. Student Management
router.get('/students', getStudentsList);
router.get('/students/:id', getStudentDetails);
router.patch('/students/:id/verify', verifyStudentAcademic);
router.patch('/students/:id/status', updateStudentStatus);

// 4. Company Verification Management
router.get('/companies', getAllCompanies);
router.patch('/companies/:id/verify', verifyCompany);

// 5. Job Posting Lifecycle Management
router.get('/jobs', getAllAdminJobs);
router.get('/jobs/pending', getPendingJobs);
router.patch('/jobs/:id/approve', approveJob);
router.patch('/jobs/:id/reject', rejectJob);

// 6. CSV Report Export
router.get('/reports/:type/csv', exportReportCsv);

export default router;
