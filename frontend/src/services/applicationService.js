import api from './api';

/**
 * Submit a job application
 * @param {Object} data - { jobId, coverLetter }
 * @returns {Promise<Object>}
 */
export const submitApplication = async (data) => {
  const response = await api.post('/applications', data);
  return response.data;
};

/**
 * Get the authenticated student's applications
 * @param {Object} params - { page, limit, status }
 * @returns {Promise<Object>}
 */
export const getMyApplications = async (params = {}) => {
  const response = await api.get('/applications/my', { params });
  return response.data;
};

/**
 * Get application details by ID
 * @param {string} id
 * @returns {Promise<Object>}
 */
export const getApplicationById = async (id) => {
  const response = await api.get(`/applications/${id}`);
  return response.data;
};

/**
 * Withdraw an application
 * @param {string} id
 * @param {string} reason
 * @returns {Promise<Object>}
 */
export const withdrawApplication = async (id, reason = '') => {
  const response = await api.patch(`/applications/${id}/withdraw`, { reason });
  return response.data;
};

/**
 * Check if the student has already applied to a job
 * @param {string} jobId
 * @returns {Promise<Object>}
 */
export const checkJobApplication = async (jobId) => {
  const response = await api.get(`/applications/check/${jobId}`);
  return response.data;
};

/**
 * Get student's application statistics
 * @returns {Promise<Object>}
 */
export const getApplicationStats = async () => {
  const response = await api.get('/applications/stats');
  return response.data;
};

export default {
  submitApplication,
  getMyApplications,
  getApplicationById,
  withdrawApplication,
  checkJobApplication,
  getApplicationStats
};
