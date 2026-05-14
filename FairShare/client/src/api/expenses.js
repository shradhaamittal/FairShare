import api from './axios';

export const addExpense = (formData) =>
  api.post('/expenses/addExpense', formData, { headers: { 'Content-Type': 'multipart/form-data' } });

export const getExpenses = (groupId) => api.get(`/expenses/group/${groupId}`);

export const deleteExpense = (expenseId) => api.delete(`/expenses/${expenseId}`);

export const extractBill = (formData) =>
  api.post('/expenses/extract-bill', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
