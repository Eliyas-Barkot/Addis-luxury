import { api } from '../core/http.js';
import { uploadUrl } from '../core/env.js';
const list = p => Array.isArray(p) ? p : (p && (p.results || p.content || p.items || p.products)) || [];
export function mapProduct(p) {
    if (!p) return null;
    const images = (p.images || []).slice().sort((a,b)=>(b.isPrimary?1:0)-(a.isPrimary?1:0) || (a.sortOrder||0)-(b.sortOrder||0));
    const attrs = p.attributes || [];
    const vals = t => attrs.filter(a=>String(a.type||'').toUpperCase()===t).map(a=>a.value).filter(Boolean);
    return { id:p.id, name:p.name||'', slug:p.slug||'', description:p.description||p.shortDescription||'',
      shortDescription:p.shortDescription||'', price:Number(p.price||0), compareAtPrice:p.compareAtPrice,
      category:(p.category && (p.category.name||p.category))||'', brand:p.brand||'', sku:p.sku||'',
      material:p.material||'', origin:p.origin||'', active:p.active!==false, status:p.status||'',
      sizes:vals('SIZE'), colours:vals('COLOR').concat(vals('COLOUR')),
      image: images.length ? uploadUrl(images[0].uri||images[0].url||'') : '',
      images: images.map(i=>uploadUrl(i.uri||i.url||'')).filter(Boolean),
      availableStock:p.availableStock, collections:p.collections||[] };
}
export async function getProducts(query) { return list(await api.get('/api/products',{auth:false,query})).map(mapProduct).filter(Boolean); }
export async function getProduct(id) { return mapProduct(await api.get('/api/products/'+encodeURIComponent(id),{auth:false})); }
export async function getCategories() { return list(await api.get('/api/categories',{auth:false})); }
export async function getCollections() { return list(await api.get('/api/catalog/collections',{auth:false})); }
export function getVariants(id) { return api.get('/api/catalog/products/'+encodeURIComponent(id)+'/variants',{auth:false}); }
export async function getRelated(id) { return list(await api.get('/api/catalog/related/'+encodeURIComponent(id),{auth:false})).map(mapProduct); }
