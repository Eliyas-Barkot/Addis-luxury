import { api } from '../core/http.js';
const page = (p) => ({ items: Array.isArray(p) ? p : (p && p.results) || [], count: p && typeof p.count === 'number' ? p.count : (Array.isArray(p) ? p.length : ((p && p.results) || []).length) });
const q = { page: 0, size: 100 };
/* Client-side mirrors of backend DTO/service validation, so admins see the
   real reason instead of a generic 400. Backend remains source of truth. */
const trim = (v) => String(v ?? '').trim();
const orNull = (v) => { const s = trim(v); return s ? s : null; };
function check(cond, msg) { if (!cond) throw new Error(msg); }
function maxLen(v, n, label) { check(trim(v).length <= n, `${label} must be at most ${n} characters.`); }
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function collectionPayload(b = {}) {
  check(trim(b.name), 'Collection name is required.');
  maxLen(b.name, 255, 'Collection name'); maxLen(b.description, 10000, 'Description'); maxLen(b.imageUrl, 2048, 'Image URL');
  return { name: trim(b.name), description: orNull(b.description), imageUrl: orNull(b.imageUrl), active: b.active !== false };
}
export function journalPayload(b = {}) {
  check(trim(b.title), 'Title is required.'); check(trim(b.content), 'Content is required.');
  maxLen(b.title, 255, 'Title'); maxLen(b.content, 100000, 'Content'); maxLen(b.excerpt, 500, 'Excerpt'); maxLen(b.imageUrl, 2048, 'Image URL');
  const out = { title: trim(b.title), content: trim(b.content), excerpt: orNull(b.excerpt), imageUrl: orNull(b.imageUrl) };
  if (b.publishedAt) out.publishedAt = b.publishedAt;
  return out;
}
export function createAdminPayload(b = {}) {
  // CreateAdminRequest is camelCase (unlike RegisterRequest snake_case).
  check(trim(b.firstName), 'First name is required.'); check(trim(b.lastName), 'Last name is required.');
  maxLen(b.firstName, 100, 'First name'); maxLen(b.lastName, 100, 'Last name');
  check(EMAIL.test(trim(b.email)) && trim(b.email).length <= 254, 'Enter a valid email address (max 254 characters).');
  check(String(b.password ?? '').length >= 12 && String(b.password ?? '').length <= 128, 'Password must be between 12 and 128 characters.');
  return { firstName: trim(b.firstName), lastName: trim(b.lastName), email: trim(b.email), password: b.password };
}
const ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
const CONSULTATION_STATUSES = ['NEW', 'CONTACTED', 'BOOKED', 'COMPLETED'];

export const adminApi = {
  async products() { return page(await api.get('/api/admin/products/', { query: q })); },
  createProduct(body) { return api.post('/api/admin/products/', body); },
  updateProduct(id, body) { return api.put('/api/admin/products/' + id, body); },
  deleteProduct(id) { return api.del('/api/admin/products/' + id); },
  approveProduct(id) { return api.post('/api/admin/products/' + id + '/approve'); },
  rejectProduct(id) { return api.post('/api/admin/products/' + id + '/reject'); },
  adjustStock(id, quantityDelta) {
    const d = Number(quantityDelta);
    check(Number.isInteger(d) && d !== 0, 'Inventory adjustment must be a non-zero whole number.');
    return api.post('/api/admin/products/' + id + '/inventory-adjustments', { quantityDelta: d });
  },
  async categories() { return page(await api.get('/api/categories', { auth: false })); },
  async collections() { return page(await api.get('/api/admin/collections', { query: q })); },
  createCollection(body) { return api.post('/api/admin/collections', collectionPayload(body)); },
  updateCollection(id, body) { return api.put('/api/admin/collections/' + id, collectionPayload(body)); },
  deleteCollection(id) { return api.del('/api/admin/collections/' + id); },
  async orders() { return page(await api.get('/api/admin/orders/', { query: q })); },
  updateOrderStatus(id, status, trackingNumber) {
    check(ORDER_STATUSES.includes(status), 'Order status must be one of: ' + ORDER_STATUSES.join(', ') + '.');
    maxLen(trackingNumber, 255, 'Tracking number');
    return api.put('/api/admin/orders/' + id + '/status', { status, trackingNumber: orNull(trackingNumber) });
  },
  async users() { return page(await api.get('/api/admin/users', { query: q })); },
  setUserActive(id, active) { return api.put('/api/admin/users/' + id, { active: !!active }); },
  async journal() { return page(await api.get('/api/admin/journal/posts', { query: q })); },
  createPost(body) { return api.post('/api/admin/journal/posts', journalPayload(body)); },
  updatePost(id, body) { return api.put('/api/admin/journal/posts/' + id, journalPayload(body)); },
  deletePost(id) { return api.del('/api/admin/journal/posts/' + id); },
  async consultations() { return page(await api.get('/api/admin/consultations', { query: q })); },
  setConsultationStatus(id, status) {
    check(CONSULTATION_STATUSES.includes(status), 'Consultation status must be one of: ' + CONSULTATION_STATUSES.join(', ') + '.');
    return api.put('/api/admin/consultations/' + id + '/status', null, { query: { status } });
  },
  async admins() { return page(await api.get('/api/admin/admins', { query: q })); },
  createAdmin(body) { return api.post('/api/admin/admins', createAdminPayload(body)); },
  deactivateAdmin(id) { return api.del('/api/admin/admins/' + id); }
};
export function slugify(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
export function productPayload(f = {}) {
  const split = (v) => [...new Set(String(v || '').split(',').map((x) => x.trim()).filter(Boolean))];
  const attributes = split(f.sizes).map((value) => ({ type: 'SIZE', value })).concat(split(f.colours).map((value) => ({ type: 'COLOR', value })));
  const name = trim(f.name), price = Number(f.price);
  const compareAtPrice = f.compareAtPrice === '' || f.compareAtPrice == null ? null : Number(f.compareAtPrice);
  const stock = f.availableStock === '' || f.availableStock == null ? 0 : Number(f.availableStock);
  const collectionIds = [...new Set((f.collectionIds || []).map(Number).filter((n) => Number.isInteger(n) && n > 0))];
  // AdminProductService.validateProduct + DB column limits.
  check(name, 'Product name is required.'); maxLen(name, 255, 'Product name');
  check(/[a-z0-9]/i.test(name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')), 'Product name must contain letters or numbers.');
  check(Number.isFinite(price) && price > 0, 'Product price must be greater than zero.');
  check(compareAtPrice === null || (Number.isFinite(compareAtPrice) && compareAtPrice >= price), 'Compare-at price cannot be lower than product price.');
  check(Number.isInteger(stock) && stock >= 0, 'Available stock must be a whole number, zero or more.');
  check(attributes.length <= 100, 'A product cannot have more than 100 attributes.');
  attributes.forEach((a) => maxLen(a.value, 255, 'Size/colour value'));
  check(collectionIds.length <= 50, 'A product cannot belong to more than 50 collections.');
  maxLen(f.shortDescription, 500, 'Short description'); maxLen(f.brand, 255, 'Brand');
  maxLen(f.sku, 255, 'SKU'); maxLen(f.material, 255, 'Material'); maxLen(f.origin, 255, 'Origin');
  maxLen(f.imageUrl, 2048, 'Image URL');
  const categoryId = f.categoryId ? Number(f.categoryId) : null;
  check(categoryId === null || (Number.isInteger(categoryId) && categoryId > 0), 'Choose a valid category.');
  return {
    name, slug: slugify(f.slug || name), description: orNull(f.description),
    shortDescription: orNull(f.shortDescription), price, compareAtPrice,
    category: categoryId ? { id: categoryId } : null,
    brand: orNull(f.brand), sku: orNull(f.sku), material: orNull(f.material), origin: orNull(f.origin),
    active: !!f.active, availableStock: stock, attributes,
    images: trim(f.imageUrl) ? [{ uri: trim(f.imageUrl), sortOrder: 0, isPrimary: true }] : [],
    collectionIds
  };
}
