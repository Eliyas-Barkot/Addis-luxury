import { api } from '../core/http.js';
export const createOrder = details => api.post('/api/orders',details);
export const getOrders = () => api.get('/api/orders');
export const getOrder = n => api.get('/api/orders/'+encodeURIComponent(n));
export const cancelOrder = n => api.post('/api/orders/'+encodeURIComponent(n)+'/cancel',{});
