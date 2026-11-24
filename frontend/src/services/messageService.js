import api from './api';

/**
 * Initiate or get conversation for a job application (recruiter only)
 * @param {string} applicationId
 * @param {string} initialMessage
 */
export const createOrGetConversation = async (applicationId, initialMessage = '') => {
  const response = await api.post('/messages/conversations', {
    applicationId,
    initialMessage
  });
  return response.data;
};

/**
 * Retrieve all conversations where current user is a participant
 * @param {Object} params - { page, limit }
 */
export const getUserConversations = async (params = {}) => {
  const response = await api.get('/messages/conversations', { params });
  return response.data;
};

/**
 * Retrieve single conversation details
 * @param {string} id
 */
export const getConversationDetails = async (id) => {
  const response = await api.get(`/messages/conversations/${id}`);
  return response.data;
};

/**
 * Retrieve messages in a conversation
 * @param {string} id
 * @param {Object} params - { page, limit }
 */
export const getConversationMessages = async (id, params = {}) => {
  const response = await api.get(`/messages/conversations/${id}/messages`, { params });
  return response.data;
};

/**
 * Send a message inside a conversation
 * @param {string} id
 * @param {string} content
 */
export const sendMessage = async (id, content) => {
  const response = await api.post(`/messages/conversations/${id}/messages`, { content });
  return response.data;
};

/**
 * Mark messages in a conversation as read
 * @param {string} id
 */
export const markConversationMessagesAsRead = async (id) => {
  const response = await api.patch(`/messages/conversations/${id}/read`);
  return response.data;
};

/**
 * Get total unread messages count
 */
export const getUnreadMessageCount = async () => {
  const response = await api.get('/messages/unread-count');
  return response.data;
};
