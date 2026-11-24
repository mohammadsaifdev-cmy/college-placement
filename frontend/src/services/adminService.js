import api from './api';

/**
 * Fetch high-level admin dashboard overview metrics
 */
export const getDashboardOverview = async () => {
  const response = await api.get('/admin/dashboard/overview');
  return response.data;
};

/**
 * Fetch placement analytics aggregations
 */
export const getPlacementAnalytics = async () => {
  const response = await api.get('/admin/analytics');
  return response.data;
};

/**
 * Fetch students directory with search, filter, and pagination
 * @param {Object} [params] - { page, limit, search, branch, graduationYear, academicVerificationStatus, isActive }
 */
export const getStudentsList = async (params = {}) => {
  const response = await api.get('/admin/students', { params });
  return response.data;
};

/**
 * Fetch student profile details, academic metrics, and applications
 * @param {string} id - Student User ID or StudentProfile ID
 */
export const getStudentDetails = async (id) => {
  const response = await api.get(`/admin/students/${id}`);
  return response.data;
};

/**
 * Verify or reject a student's self-reported academic records
 * @param {string} id - StudentProfile ID
 * @param {string} status - 'verified' | 'rejected' | 'unverified'
 * @param {string} [reason] - Mandatory if status is 'rejected'
 */
export const verifyStudentAcademic = async (id, status, reason = '') => {
  const response = await api.patch(`/admin/students/${id}/verify`, { status, reason });
  return response.data;
};

/**
 * Activate or deactivate student account
 * @param {string} id - User ID
 * @param {boolean} isActive
 */
export const updateStudentStatus = async (id, isActive) => {
  const response = await api.patch(`/admin/students/${id}/status`, { isActive });
  return response.data;
};

/**
 * Fetch companies for administrative verification
 * @param {Object|string} [params] - Optional filter ('pending', 'verified', 'rejected') or object { status, search, page, limit }
 */
export const getAllCompanies = async (params) => {
  let queryParams = {};
  if (typeof params === 'string') {
    if (params && params !== 'all') queryParams.status = params;
  } else if (params && typeof params === 'object') {
    queryParams = { ...params };
    if (queryParams.status === 'all') delete queryParams.status;
  }

  const response = await api.get('/admin/companies', { params: queryParams });
  return response.data;
};

/**
 * Approve or reject a company's verification request
 * @param {string} id - Company MongoDB ID
 * @param {Object} payload - { status: 'verified' | 'rejected', reason: string }
 */
export const verifyCompany = async (id, payload) => {
  const response = await api.patch(`/admin/companies/${id}/verify`, payload);
  return response.data;
};

/**
 * Fetch all jobs with optional status filter, search, and pagination
 * @param {Object} [params] - { status, search, page, limit }
 */
export const getAllAdminJobs = async (params = {}) => {
  const queryParams = { ...params };
  if (queryParams.status === 'all') delete queryParams.status;
  const response = await api.get('/admin/jobs', { params: queryParams });
  return response.data;
};

/**
 * Fetch all jobs awaiting placement officer review
 * @param {Object} [params] - Query params: page, limit
 */
export const getPendingJobs = async (params = {}) => {
  const response = await api.get('/admin/jobs/pending', { params });
  return response.data;
};

/**
 * Approve a job posting
 * @param {string} id - Job MongoDB ID
 */
export const approveJob = async (id) => {
  const response = await api.patch(`/admin/jobs/${id}/approve`);
  return response.data;
};

/**
 * Reject a job posting with mandatory reason
 * @param {string} id - Job MongoDB ID
 * @param {string} rejectionReason
 */
export const rejectJob = async (id, rejectionReason) => {
  const response = await api.patch(`/admin/jobs/${id}/reject`, { rejectionReason });
  return response.data;
};

/**
 * Download CSV report
 * @param {string} type - 'students' | 'applications' | 'companies'
 * @param {Object} [params]
 */
export const downloadReportCsv = async (type, params = {}) => {
  const response = await api.get(`/admin/reports/${type}/csv`, {
    params,
    responseType: 'blob'
  });

  const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  const todayStr = new Date().toISOString().split('T')[0];
  link.href = url;
  link.setAttribute('download', `placemate-${type}-report-${todayStr}.csv`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};
