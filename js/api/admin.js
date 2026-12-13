import { api } from '../core/http.js';
const page = (p) => ({ items: Array.isArray(p) ? p : (p && p.results) || [], count: p && typeof p.count === 'number' ? p.count : (Array.isArray(p) ? p.length : ((p && p.results) || []).length) });
const q = { page: 0, size: 100 };
export const adminApi = {
  async products() { return page(await api.get('/api/admin/products/', { query: q })); },
  createProduct(body) { return api.post('/api/admin/products/', body); },
  updateProduct(id, body) { return api.put('/api/admin/products/' + id, body); },
  deleteProduct(id) { return api.del('/api/admin/products/' + id); },
  approveProduct(id) { return api.post('/api/admin/products/' + id + '/approve'); },
  rejectProduct(id) { return api.post('/api/admin/products/' + id + '/reject'); },
  adjustStock(id, quantityDelta) { return api.post('/api/admin/products/' + id + '/inventory-adjustments', { quantityDelta }); },
  async categories() { return page(await api.get('/api/categories', { auth: false })); },
  async collections() { return page(await api.get('/api/admin/collections', { query: q })); },
  createCollection(body) { return api.post('/api/admin/collections', body); },
  updateCollection(id, body) { return api.put('/api/admin/collections/' + id, body); },
  deleteCollection(id) { return api.del('/api/admin/collections/' + id); },
  async orders() { return page(await api.get('/api/admin/orders/', { query: q })); },
  updateOrderStatus(id, status, trackingNumber) { return api.put('/api/admin/orders/' + id + '/status', { status, trackingNumber: trackingNumber || null }); },
  async users() { return page(await api.get('/api/admin/users', { query: q })); },
  setUserActive(id, active) { return api.put('/api/admin/users/' + id, { active }); },
  async journal() { return page(await api.get('/api/admin/journal/posts', { query: q })); },
  createPost(body) { return api.post('/api/admin/journal/posts', body); },
  updatePost(id, body) { return api.put('/api/admin/journal/posts/' + id, body); },
  deletePost(id) { return api.del('/api/admin/journal/posts/' + id); },
  async consultations() { return page(await api.get('/api/admin/consultations', { query: q })); },
  setConsultationStatus(id, status) { return api.put('/api/admin/consultations/' + id + '/status', null, { query: { status } }); },
  async admins() { return page(await api.get('/api/admin/admins', { query: q })); },
  createAdmin(body) { return api.post('/api/admin/admins', body); },
  deactivateAdmin(id) { return api.del('/api/admin/admins/' + id); }
};
export function slugify(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
export function productPayload(f) {
  const split = (v) => String(v || '').split(',').map((x) => x.trim()).filter(Boolean);
  const attributes = split(f.sizes).map((value) => ({ type: 'SIZE', value })).concat(split(f.colours).map((value) => ({ type: 'COLOR', value })));
  return {
    name: f.name.trim(), slug: slugify(f.slug || f.name), description: f.description || null,
    shortDescription: f.shortDescription || null, price: Number(f.price),
    compareAtPrice: f.compareAtPrice === '' || f.compareAtPrice == null ? null : Number(f.compareAtPrice),
    category: f.categoryId ? { id: Number(f.categoryId) } : null,
    brand: f.brand || null, sku: f.sku || null, material: f.material || null, origin: f.origin || null,
    active: !!f.active, availableStock: Number(f.availableStock || 0), attributes,
    images: f.imageUrl ? [{ uri: f.imageUrl.trim(), sortOrder: 0, isPrimary: true }] : [],
    collectionIds: (f.collectionIds || []).map(Number)
  };
}
