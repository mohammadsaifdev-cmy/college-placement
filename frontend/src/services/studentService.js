import api from './api';

/**
 * Fetch the authenticated student's profile & completion status
 */
export const getStudentProfile = async () => {
  const response = await api.get('/students/profile');
  return response.data;
};

/**
 * Save or update the student profile
 * @param {Object} profileData
 */
export const updateStudentProfile = async (profileData) => {
  const response = await api.put('/students/profile', profileData);
  return response.data;
};

/**
 * Fetch profile completion breakdown
 */
export const getProfileCompletion = async () => {
  const response = await api.get('/students/profile/completion');
  return response.data;
};
