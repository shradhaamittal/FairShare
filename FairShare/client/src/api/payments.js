import api from './axios';

/** Create a pending payment order before showing the card form */
export const createOrder = (data) => api.post('/payments/create-order', data);

/** Send card details to the gateway and verify/confirm the payment */
export const verifyPayment = (data) => api.post('/payments/verify-payment', data);
