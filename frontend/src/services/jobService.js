import api from './api';

/**
 * Fetch published, active jobs for students and public visitors
 * @param {Object} [params] - Query params: search, jobType, workMode, location, branch, skill, page, limit
 */
export const getPublicJobs = async (params = {}) => {
  const response = await api.get('/jobs', { params });
  return response.data;
};

/**
 * Fetch detailed job posting by ID
 * @param {string} id - Job MongoDB ID
 */
export const getJobById = async (id) => {
  const response = await api.get(`/jobs/${id}`);
  return response.data;
};

/**
 * Fetch jobs created for the authenticated recruiter's company
 * @param {Object} [params] - Query params: status, page, limit
 */
export const getRecruiterJobs = async (params = {}) => {
  const response = await api.get('/recruiters/jobs', { params });
  return response.data;
};

/**
 * Create a new job posting
 * @param {Object} jobData
 */
export const createJob = async (jobData) => {
  const response = await api.post('/jobs', jobData);
  return response.data;
};

/**
 * Update an existing job posting
 * @param {string} id - Job MongoDB ID
 * @param {Object} jobData
 */
export const updateJob = async (id, jobData) => {
  const response = await api.put(`/jobs/${id}`, jobData);
  return response.data;
};

/**
 * Fetch published, active jobs where authenticated student satisfies eligibility criteria
 * @param {Object} [params] - Query params: page, limit
 */
export const getEligibleJobs = async (params = {}) => {
  const response = await api.get('/jobs/eligible', { params });
  return response.data;
};

/**
 * Fetch eligibility evaluation breakdown for a specific job for authenticated student
 * @param {string} id - Job MongoDB ID
 */
export const getJobEligibility = async (id) => {
  const response = await api.get(`/jobs/${id}/eligibility`);
  return response.data;
};

/**
 * Delete a job posting
 * @param {string} id - Job MongoDB ID
 */
export const deleteJob = async (id) => {
  const response = await api.delete(`/jobs/${id}`);
  return response.data;
};
