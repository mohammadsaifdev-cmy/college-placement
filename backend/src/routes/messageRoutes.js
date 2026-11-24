import express from 'express';
import { authenticateToken } from '../middleware/authMiddleware.js';
import {
  createOrGetConversation,
  getUserConversations,
  getConversationDetails,
  getConversationMessages,
  sendMessage,
  markConversationMessagesAsRead,
  getUnreadMessageCount
} from '../controllers/messageController.js';

const router = express.Router();

// All messaging endpoints require authentication
router.use(authenticateToken);

// Unread messages count
router.get('/unread-count', getUnreadMessageCount);

// Conversations endpoints
router.post('/conversations', createOrGetConversation);
router.get('/conversations', getUserConversations);
router.get('/conversations/:id', getConversationDetails);
router.get('/conversations/:id/messages', getConversationMessages);
router.post('/conversations/:id/messages', sendMessage);
router.patch('/conversations/:id/read', markConversationMessagesAsRead);

export default router;
