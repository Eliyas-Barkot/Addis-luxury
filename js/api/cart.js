import { api } from '../core/http.js';
/* AddCartItemRequest: productId positive, quantity 1-100, size/color max 50. */
function qty(q){const n=Number(q);if(!Number.isInteger(n)||n<1||n>100)throw new Error('Quantity must be a whole number between 1 and 100.');return n;}
const opt=v=>{const s=String(v??'').trim();return s?s.slice(0,50):undefined;};
export const getCart = () => api.get('/api/cart');
export const addCartItem = (productId, quantity=1, size, color) => {
  const id=Number(productId);
  if(!Number.isInteger(id)||id<=0)throw new Error('Choose a valid product.');
  return api.post('/api/cart/items',{productId:id,quantity:qty(quantity),size:opt(size),color:opt(color)});
};
export const updateCartItem = (itemId, quantity) => api.put('/api/cart/items/'+encodeURIComponent(itemId),{quantity:qty(quantity)});
export const removeCartItem = itemId => api.del('/api/cart/items/'+encodeURIComponent(itemId));
export const clearCart = () => api.del('/api/cart');
