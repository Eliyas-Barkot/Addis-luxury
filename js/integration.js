/* ADISS — frontend/backend integration bootstrap. No fake data:
   API failure shows an honest empty/error state instead of local products. */
import { getProducts, getProduct } from './api/catalog.js';
import { addCartItem, getCart } from './api/cart.js';
import { subscribeNewsletter } from './api/newsletter.js';
import { getJournalPosts } from './api/journal.js';
import * as session from './core/session.js';
session.boot();
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = v => '$' + Number(v||0).toLocaleString('en-US');

/* Newsletter (all pages) — capture phase so the legacy fake-success handler in main.js never runs. */
document.addEventListener('submit', async e => {
    const form = e.target.closest && e.target.closest('#footer-newsletter');
    if (!form) return;
    e.preventDefault(); e.stopPropagation();
    const input = form.querySelector('.ad-newsletter__input');
    const status = document.getElementById('footer-newsletter-status');
    const email = input && input.value.trim();
    if (!email) { if (input) input.classList.add('has-error'); return; }
    if (status) { status.textContent = 'Subscribing…'; status.classList.add('is-visible'); }
    try {
        await subscribeNewsletter(email);
        if (status) status.textContent = 'Welcome to ADISS — you are on the list.';
        form.reset();
    } catch (err) {
        if (status) status.textContent = (err.fieldErrors && err.fieldErrors.email) || err.message || 'Subscription failed. Please try again.';
    }
}, true);

/* Shop grid */
async function initShop() {
    const grid = document.getElementById('m-shop-grid');
    if (!grid) return;
    grid.innerHTML = '<p class="m-shop-empty" role="status">Loading pieces from the House…</p>';
    try {
        const products = await getProducts({ page: 0, size: 100 });
        if (!products.length) {
            grid.innerHTML = '<p class="m-shop-empty" role="status">No pieces are available yet. Please check back soon.</p>';
            if (window.ADISS_initShop) window.ADISS_initShop();
            return;
        }
        grid.innerHTML = products.map(p => `
          <article class="m-product m-shop-card" data-name="${esc(p.name)}" data-category="${esc(p.category)}"
            data-size="${esc(p.sizes.join('|'))}" data-colour="${esc((p.colours[0]||'').toLowerCase())}"
            data-availability="${p.availableStock > 0 ? 'available' : 'coming-soon'}" data-price="${p.price}">
            <a class="m-product__media" href="product-detail.html?id=${encodeURIComponent(p.id)}" aria-label="${esc(p.name)}">
              ${p.image ? `<img class="m-product__main" src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" decoding="async">` : ''}
              <span class="m-product__flag">${p.availableStock > 0 ? 'Available' : 'Coming Soon'}</span>
            </a>
            <div class="m-product__body"><div class="m-product__info">
              <h2 class="m-product__name"><a href="product-detail.html?id=${encodeURIComponent(p.id)}">${esc(p.name)}</a></h2>
              <p class="m-product__note">${esc(p.shortDescription || p.category)}</p>
              <span class="m-product__price" data-price-usd="${p.price}">${money(p.price)}</span>
            </div></div>
          </article>`).join('');
        if (window.ADISS_initShop) window.ADISS_initShop();
    } catch (err) {
        grid.innerHTML = '<p class="m-shop-empty" role="alert">The collection could not be loaded. Please check the House API is running and try again.</p>';
        if (window.ADISS_initShop) window.ADISS_initShop();
    }
}

/* Product detail (numeric backend id) + signed-in cart */
let currentProduct = null, selectedSize = null;
async function initProduct() {
    const id = new URLSearchParams(location.search).get('id');
    if (!id || !/^\d+$/.test(id) || !document.getElementById('pdp2-title')) return;
    const note = document.getElementById('pdp2-add-note');
    try {
        const p = currentProduct = await getProduct(id);
        const set = (sel, v) => { const el = document.querySelector(sel); if (el && v) el.textContent = v; };
        set('#pdp2-title', p.name); set('#pdp2-crumb-current', p.name);
        set('#pdp2-desc', p.description); set('#pdp2-index', p.sku || ('ADISS / ' + p.id));
        set('#pdp2-colour', p.colours[0] || '');
        const price = document.getElementById('pdp2-price');
        if (price) { price.textContent = money(p.price); price.setAttribute('data-price-usd', p.price); }
        const img = document.getElementById('pdp2-main-img');
        if (img && p.image) { img.src = p.image; img.alt = p.name; }
        if (p.material || p.origin) {
            const m = document.getElementById('pdp2-materials');
            if (m) m.innerHTML = '<ul>' + [p.material, p.origin].filter(Boolean).map(v=>'<li>'+esc(v)+'</li>').join('') + '</ul>';
        }
        const sizes = document.getElementById('pdp2-sizes');
        const sizeList = p.sizes.length ? p.sizes : ['One Size'];
        if (sizes) sizes.innerHTML = sizeList.map(s =>
            `<button type="button" class="pdp2-size" data-size="${esc(s)}" role="radio" aria-checked="false">${esc(s)}</button>`).join('');
        document.title = p.name + ' | ADISS';
    } catch (err) {
        if (note) { note.textContent = 'This piece could not be loaded from the House API.'; note.classList.add('is-visible'); }
        const add = document.getElementById('pdp2-add'); if (add) add.disabled = true;
    }
}
document.addEventListener('click', async e => {
    const sizeBtn = e.target.closest && e.target.closest('#pdp2-sizes .pdp2-size');
    if (sizeBtn && currentProduct) selectedSize = sizeBtn.getAttribute('data-size');
    const add = e.target.closest && e.target.closest('#pdp2-add');
    if (!add || !currentProduct) return;
    const size = selectedSize || (document.querySelector('#pdp2-sizes .pdp2-size.is-active')||{}).dataset?.size;
    if (!size) return; // legacy handler prompts for size
    if (!session.isSignedIn()) return; // guest: legacy local cart in main.js
    e.preventDefault(); e.stopPropagation();
    const note = document.getElementById('pdp2-add-note');
    try {
        await addCartItem(currentProduct.id, 1, size, currentProduct.colours[0] || undefined);
        if (note) { note.textContent = 'Added to your bag — size ' + size + '.'; note.classList.add('is-visible'); }
        syncCartBadge();
    } catch (err) {
        if (note) { const fe=err.fieldErrors?Object.values(err.fieldErrors).join(' '):''; note.textContent = fe || err.message || 'Could not add to bag.'; note.classList.add('is-visible'); }
    }
}, true);

async function syncCartBadge() {
    if (!session.isSignedIn()) return;
    try {
        const cart = await getCart();
        const count = (cart.items || []).reduce((s,i)=>s+(i.quantity||0),0);
        document.querySelectorAll('.cart-badge').forEach(b=>{ b.textContent = count; });
    } catch (err) { /* badge stays local */ }
}

/* Journal: replace local entries only when API returns real posts. */
async function initJournal() {
    const list = document.getElementById('j-archive-list');
    if (!list) return;
    try {
        const posts = await getJournalPosts();
        if (!posts.length) return;
        list.innerHTML = posts.map(p => `
          <article class="j-item"><span class="j-item__meta">
            <span class="j-item__title">${esc(p.title)}</span>
            <span class="j-item__date">${esc((p.publishedAt||'').slice(0,10))}</span>
            <span>${esc(p.excerpt || '')}</span>
          </span></article>`).join('');
    } catch (err) { /* keep editorial archive; no fake API content */ }
}

initShop(); initProduct(); initJournal(); syncCartBadge();
