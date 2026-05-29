import axios from 'axios';

const BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const auth = () => ({ Authorization:`Bearer ${localStorage.getItem('sb_token')}` });

export const getOrder        = (id)         => axios.get(`${BASE}/orders/${id}`,         { headers:auth() });
export const startOrder      = (id)         => axios.patch(`${BASE}/orders/${id}/start`,  {}, { headers:auth() });
export const submitDelivery  = (id, fd, cb) => axios.post(`${BASE}/orders/${id}/deliver`, fd, {
  headers: { ...auth(), 'Content-Type':'multipart/form-data' },
  onUploadProgress: e => cb?.(Math.round(e.loaded/e.total*100)),
});
export const acceptDelivery  = (id)         => axios.patch(`${BASE}/orders/${id}/accept`,  {}, { headers:auth() });
export const requestRevision = (id, msg)    => axios.post(`${BASE}/orders/${id}/revision`, { message:msg }, { headers:auth() });
export const raiseDispute    = (id, reason) => axios.patch(`${BASE}/orders/${id}/dispute`, { reason }, { headers:auth() });
export const cancelOrder     = (id, reason) => axios.patch(`${BASE}/orders/${id}/cancel`,  { reason }, { headers:auth() });
