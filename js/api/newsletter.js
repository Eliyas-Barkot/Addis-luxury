import { api } from '../core/http.js';
export const subscribeNewsletter = email => api.post('/api/newsletter/subscribe',{email},{auth:false});
export const unsubscribeNewsletter = email => api.del('/api/newsletter/unsubscribe',{auth:false,body:{email}});
