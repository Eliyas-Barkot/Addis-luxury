import { api } from '../core/http.js';
/* CreateOrderRequest: shippingAddress/city/country/phone required, postalCode optional. */
export function orderPayload(d={}){
  const t=v=>String(v??'').trim();
  const out={shippingAddress:t(d.shippingAddress),city:t(d.city),country:t(d.country),postalCode:t(d.postalCode)||null,phone:t(d.phone)};
  for(const [k,label] of [['shippingAddress','Shipping address'],['city','City'],['country','Country'],['phone','Phone']])
    if(!out[k])throw new Error(label+' is required.');
  return out;
}
export const createOrder = details => api.post('/api/orders',orderPayload(details));
export const getOrders = () => api.get('/api/orders');
export const getOrder = n => api.get('/api/orders/'+encodeURIComponent(n));
export const cancelOrder = n => api.post('/api/orders/'+encodeURIComponent(n)+'/cancel',{});
