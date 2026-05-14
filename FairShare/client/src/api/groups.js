import api from './axios';

export const createGroup = (data) => api.post('/groups/createGroup', data);

export const showGroups = () => api.get('/groups/showGroups');

export const getGroupDetails = (groupId) => api.get(`/groups/getGroupDetails/${groupId}`);

export const addMemberToGroup = (data) => api.post('/groups/addMember', data);

export const settleGroup = (groupId) => api.get(`/groups/settleGroup/${groupId}`);

export const deleteGroup = (groupId) => api.get(`/groups/deleteGroup/${groupId}`);

export const recordPayment = (data) => api.post('/expenses/record-payment', data);
