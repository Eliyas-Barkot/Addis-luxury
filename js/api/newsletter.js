import { api } from '../core/http.js';
/* NewsletterSubscriptionDTO: valid email, max 254. */
function clean(email){const e=String(email??'').trim();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)||e.length>254)throw new Error('Enter a valid email address.');
  return e;}
export const subscribeNewsletter = email => api.post('/api/newsletter/subscribe',{email:clean(email)},{auth:false});
export const unsubscribeNewsletter = email => api.del('/api/newsletter/unsubscribe',{auth:false,body:{email:clean(email)}});
