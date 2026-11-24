import express from 'express';
import { getProfile, updateProfile, getCompletion } from '../controllers/studentController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { requireStudent } from '../middleware/roleMiddleware.js';

const router = express.Router();

// All student profile routes require authenticated student role
router.use(authenticate, requireStudent);

router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.get('/profile/completion', getCompletion);

export default router;
