import api from './axios';

export const registerUser = (formData) =>
  api.post('/users/register', formData, { headers: { 'Content-Type': 'multipart/form-data' } });

export const loginUser = (data) => api.post('/users/login', data);

export const verifyEmail = (data) => api.post('/users/verify-email', data);

export const resendOtp = (data) => api.post('/users/resend-otp', data);

export const logoutUser = () => api.post('/users/logout');

export const getCurrentUser = () => api.get('/users/me');

export const searchUsers = (query) => api.get(`/users/search/${query}`);

export const sendFriendRequest = (friendId) => api.post('/users/send-request', { friendId });

export const inviteUnregistered = (email) => api.post('/users/invite-unregistered', { email });

export const getPendingRequests = () => api.get('/users/pending-requests');

export const respondToRequest = (requestId, action) => api.post('/users/respond-request', { requestId, action });

export const getFriends = () => api.get('/users/friends');

export const getDashboardStats = () => api.get('/users/dashboardStats');

export const updateProfile = (formData) => api.put('/users/profile', formData, { headers: { 'Content-Type': 'multipart/form-data' } });

export const linkWhatsApp = (phoneNumber) => api.post('/users/link-whatsapp', { phoneNumber });

export const unlinkWhatsApp = () => api.post('/users/unlink-whatsapp');
