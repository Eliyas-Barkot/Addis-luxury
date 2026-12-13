import { api } from '../core/http.js';
export const getCart = () => api.get('/api/cart');
export const addCartItem = (productId, quantity=1, size, color) => api.post('/api/cart/items',{productId,quantity,size,color});
export const updateCartItem = (itemId, quantity) => api.put('/api/cart/items/'+encodeURIComponent(itemId),{quantity});
export const removeCartItem = itemId => api.del('/api/cart/items/'+encodeURIComponent(itemId));
export const clearCart = () => api.del('/api/cart');
