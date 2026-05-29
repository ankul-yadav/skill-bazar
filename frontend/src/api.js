import axios from 'axios';

// Base API instance — proxy set in package.json for dev
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
});

// Automatically attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sb_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Auth ──────────────────────────────────────────────────────────────────
export const register      = (data) => api.post('/auth/register', data);
export const login         = (data) => api.post('/auth/login', data);
export const sendOtp       = (data) => api.post('/auth/send-otp', data);
export const verifyOtp     = (data) => api.post('/auth/verify-otp', data);
export const getMe         = ()     => api.get('/auth/me');
export const claimReward   = ()     => api.post('/auth/claim-reward');

// ── Gigs ──────────────────────────────────────────────────────────────────
export const getGigs        = (params) => api.get('/gigs', { params });
export const getTrending    = ()       => api.get('/gigs/trending');
export const getRecommended = ()       => api.get('/gigs/recommended');
export const getGig         = (id)     => api.get(`/gigs/${id}`);
export const createGig      = (data)   => api.post('/gigs', data);
export const updateGig      = (id, d)  => api.put(`/gigs/${id}`, d);
export const deleteGig      = (id)     => api.delete(`/gigs/${id}`);
export const trackClick     = (id)     => api.patch(`/gigs/${id}/click`);

// ── Orders ────────────────────────────────────────────────────────────────
export const placeOrder      = (data)     => api.post('/orders', data);
export const getMyOrders     = ()         => api.get('/orders');
export const getSellerOrders = ()         => api.get('/orders/selling');
export const releaseEscrow   = (id)       => api.patch(`/orders/${id}/release`);
export const cancelOrder     = (id, r)    => api.patch(`/orders/${id}/cancel`, { reason: r });
export const raiseDispute    = (id, r)    => api.patch(`/orders/${id}/dispute`, { reason: r });

// ── Messages ──────────────────────────────────────────────────────────────
export const getConversations = ()         => api.get('/messages/conversations');
export const getMessages      = (userId)   => api.get(`/messages/${userId}`);
export const sendMessage      = (data)     => api.post('/messages', data);

// ── Reviews ───────────────────────────────────────────────────────────────
export const createReview  = (data)   => api.post('/reviews', data);
export const getGigReviews = (gigId)  => api.get(`/reviews/gig/${gigId}`);

// ── Payments ──────────────────────────────────────────────────────────────
export const getBalance         = ()     => api.get('/payments/balance');
export const getTransactions    = ()     => api.get('/payments/transactions');
export const requestWithdrawal  = (data) => api.post('/payments/withdraw', data);
export const saveAccount        = (data) => api.put('/payments/account', data);

// ── Notifications ─────────────────────────────────────────────────────────
export const getNotifications = () => api.get('/notifications');
export const markAllRead      = () => api.patch('/notifications/read-all');

// ── User ──────────────────────────────────────────────────────────────────
export const getProfile    = ()     => api.get('/users/profile');
export const updateProfile = (data) => api.put('/users/profile', data);
export const getAnalytics  = ()     => api.get('/users/analytics');

export default api;
