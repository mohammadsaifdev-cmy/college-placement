import express from 'express';
import { register, login, getMe, logout } from '../controllers/authController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { loginLimiter, registerLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// Public routes
router.post('/register', registerLimiter, register);
router.post('/login', loginLimiter, login);

// Private authenticated routes
router.get('/me', authenticate, getMe);
router.post('/logout', authenticate, logout);

export default router;
