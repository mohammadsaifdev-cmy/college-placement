import api from './api';

/**
 * Register a new student or recruiter
 * @param {Object} userData - { name, email, password, role }
 */
export const registerUser = async (userData) => {
  const response = await api.post('/auth/register', userData);
  return response.data;
};

/**
 * Log in user
 * @param {Object} credentials - { email, password }
 */
export const loginUser = async (credentials) => {
  const response = await api.post('/auth/login', credentials);
  return response.data;
};

/**
 * Fetch current authenticated user session
 */
export const getCurrentUser = async () => {
  const response = await api.get('/auth/me');
  return response.data;
};

/**
 * Log out user & invalidate cookie
 */
export const logoutUser = async () => {
  const response = await api.post('/auth/logout');
  return response.data;
};
