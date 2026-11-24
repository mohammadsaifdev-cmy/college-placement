import api from './api';

/**
 * Fetch authenticated recruiter's profile & company
 */
export const getRecruiterProfile = async () => {
  const response = await api.get('/recruiters/profile');
  return response.data;
};

/**
 * Update authenticated recruiter's profile (designation, phone)
 * @param {Object} data - { designation, phoneNumber }
 */
export const updateRecruiterProfile = async (data) => {
  const response = await api.put('/recruiters/profile', data);
  return response.data;
};

/**
 * Register a new company
 * @param {Object} data - { companyName, website, industry, description, location, companySize }
 */
export const createCompany = async (data) => {
  const response = await api.post('/companies', data);
  return response.data;
};

/**
 * Fetch recruiter's linked company
 */
export const getMyCompany = async () => {
  const response = await api.get('/companies/my');
  return response.data;
};

/**
 * Update recruiter's linked company
 * @param {Object} data
 */
export const updateMyCompany = async (data) => {
  const response = await api.put('/companies/my', data);
  return response.data;
};

/**
 * View company by ID (public or authorized view)
 * @param {string} id
 */
export const getCompanyById = async (id) => {
  const response = await api.get(`/companies/${id}`);
  return response.data;
};

/**
 * Fetch verified partner companies (for students, recruiters, and admins)
 * @param {Object} params - { page, limit, search, industry, location }
 */
export const getVerifiedCompanies = async (params = {}) => {
  const response = await api.get('/companies', { params });
  return response.data;
};

/**
 * Fetch candidate applications for a specific job posting
 * @param {string} jobId
 * @param {Object} params - { page, limit, status, search }
 */
export const getJobApplications = async (jobId, params = {}) => {
  const response = await api.get(`/recruiters/jobs/${jobId}/applications`, { params });
  return response.data;
};

/**
 * Fetch aggregated application metrics for a job posting
 * @param {string} jobId
 */
export const getJobApplicationSummary = async (jobId) => {
  const response = await api.get(`/recruiters/jobs/${jobId}/application-summary`);
  return response.data;
};

/**
 * Fetch detailed candidate application info
 * @param {string} applicationId
 */
export const getCandidateApplicationDetails = async (applicationId) => {
  const response = await api.get(`/recruiters/applications/${applicationId}`);
  return response.data;
};

/**
 * Update candidate application status (under_review, shortlisted, selected, rejected)
 * @param {string} applicationId
 * @param {Object} data - { status, reason }
 */
export const updateApplicationStatus = async (applicationId, data) => {
  const response = await api.patch(`/recruiters/applications/${applicationId}/status`, data);
  return response.data;
};

export default {
  getRecruiterProfile,
  updateRecruiterProfile,
  createCompany,
  getMyCompany,
  updateMyCompany,
  getCompanyById,
  getVerifiedCompanies,
  getJobApplications,
  getJobApplicationSummary,
  getCandidateApplicationDetails,
  updateApplicationStatus
};
