/* ==========================================================================
   ADISS — SHOP DISCOVERY
   Category · size · colour · availability · price, with shareable URLs.
   ========================================================================== */
(function () {
    'use strict';
    function initShop() {

    var grid = document.getElementById('m-shop-grid');
    if (!grid || grid.dataset.shopInitialised) return;
    grid.dataset.shopInitialised = '1';

    var cards = Array.prototype.slice.call(grid.querySelectorAll('.m-shop-card'));

    /* Category filters come from the backend products actually rendered,
       never from a hardcoded list. */
    var categoryWrap = document.getElementById('m-category-filters');
    if (categoryWrap) {
        var seen = {};
        categoryWrap.innerHTML = cards.map(function (card) {
            return card.getAttribute('data-category') || '';
        }).filter(function (cat) {
            if (!cat || seen[cat]) return false;
            seen[cat] = true;
            return true;
        }).map(function (cat) {
            var safe = cat.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
            return '<label class="m-check"><input type="checkbox" value="' + safe + '" data-filter="category">' +
                '<span class="m-check__box"></span>' + safe +
                '<span class="m-check__count" data-count-category="' + safe + '">0</span></label>';
        }).join('');
    }
    var categoryBoxes = Array.prototype.slice.call(document.querySelectorAll('[data-filter="category"]'));
    var sizeChips = Array.prototype.slice.call(document.querySelectorAll('.m-size-chip'));
    var colourDots = Array.prototype.slice.call(document.querySelectorAll('.m-color-dot'));
    var availabilityBoxes = Array.prototype.slice.call(document.querySelectorAll('[data-filter="availability"]'));
    var priceRange = document.getElementById('m-price');
    var priceLabel = document.getElementById('m-price-label');
    var sortSelect = document.getElementById('m-sort');
    var countEl = document.getElementById('m-shop-count');
    var chipsEl = document.getElementById('m-active-filters');
    var emptyEl = document.getElementById('m-shop-empty');

    var PRICE_MAX = Math.max(3500, Math.ceil(Math.max.apply(null, cards.map(function(c){return parseFloat(c.getAttribute('data-price'))||0;}).concat([0])) / 50) * 50);
    if (priceRange) { priceRange.max = String(PRICE_MAX); priceRange.value = String(PRICE_MAX); }
    var state = {
        categories: [],
        size: 'all',
        colour: 'all',
        availability: [],
        max: PRICE_MAX,
        sort: 'featured'
    };

    cards.forEach(function (card, i) {
        card.dataset.order = String(i);
        var price = parseFloat(card.getAttribute('data-price')) || 0;
        var sizes = (card.getAttribute('data-size') || '').split('|').filter(Boolean);
        card._data = {
            name: (card.getAttribute('data-name') || '').toLowerCase(),
            price: price,
            category: card.getAttribute('data-category') || '',
            sizes: sizes,
            colour: card.getAttribute('data-colour') || '',
            availability: card.getAttribute('data-availability') || 'available'
        };
    });

    var currencyCode = 'USD';
    try { currencyCode = localStorage.getItem('addis_currency') || 'USD'; } catch (err) { currencyCode = 'USD'; }
    var currency = currencyCode === 'AED'
        ? { symbol: 'AED ', rate: 3.6725 }
        : { symbol: '$', rate: 1 };

    function formatMoney(value) {
        return currency.symbol + Math.round(Number(value) * currency.rate).toLocaleString('en-US');
    }

    /* ------------------------------------------------------------------
       URL state
       ------------------------------------------------------------------ */
    function readUrl() {
        var params = new URLSearchParams(window.location.search);
        if (params.get('category')) state.categories = params.get('category').split(',').filter(Boolean);
        if (params.get('size')) state.size = params.get('size');
        if (params.get('colour')) state.colour = params.get('colour');
        if (params.get('availability')) state.availability = params.get('availability').split(',').filter(Boolean);
        if (params.get('max')) state.max = parseInt(params.get('max'), 10) || PRICE_MAX;
        if (params.get('sort')) state.sort = params.get('sort');

        categoryBoxes.forEach(function (box) {
            box.checked = state.categories.indexOf(box.value) !== -1;
        });
        sizeChips.forEach(function (chip) {
            chip.classList.toggle('is-active', chip.getAttribute('data-size') === state.size);
        });
        colourDots.forEach(function (dot) {
            dot.classList.toggle('is-active', dot.getAttribute('data-colour') === state.colour);
        });
        availabilityBoxes.forEach(function (box) {
            box.checked = state.availability.indexOf(box.value) !== -1;
        });
        if (priceRange) {
            priceRange.value = String(state.max);
            if (priceLabel) priceLabel.textContent = formatMoney(state.max);
        }
        if (sortSelect) sortSelect.value = state.sort;
    }

    function writeUrl() {
        var params = new URLSearchParams();
        if (state.categories.length) params.set('category', state.categories.join(','));
        if (state.size !== 'all') params.set('size', state.size);
        if (state.colour !== 'all') params.set('colour', state.colour);
        if (state.availability.length) params.set('availability', state.availability.join(','));
        if (state.max < PRICE_MAX) params.set('max', String(state.max));
        if (state.sort !== 'featured') params.set('sort', state.sort);

        var url = window.location.pathname + (params.toString() ? '?' + params.toString() : '');
        window.history.replaceState({}, '', url);
    }

    /* ------------------------------------------------------------------
       Filter counts (catalogue totals)
       ------------------------------------------------------------------ */
    function setCounts() {
        $$('[data-count-category]').forEach(function (el) {
            var value = el.getAttribute('data-count-category');
            var n = cards.filter(function (c) { return c._data.category === value; }).length;
            el.textContent = n;
        });
        $$('[data-count-availability]').forEach(function (el) {
            var value = el.getAttribute('data-count-availability');
            el.textContent = cards.filter(function (c) { return c._data.availability === value; }).length;
        });
        sizeChips.forEach(function (chipEl) {
            var value = chipEl.getAttribute('data-size');
            chipEl.style.display = cards.some(function (c) { return c._data.sizes.indexOf(value) !== -1; }) ? '' : 'none';
        });
        colourDots.forEach(function (dot) {
            var value = dot.getAttribute('data-colour');
            dot.style.display = cards.some(function (c) { return c._data.colour === value; }) ? '' : 'none';
        });
        $$('[data-count-size]').forEach(function (el) {
            var value = el.getAttribute('data-count-size');
            var n = cards.filter(function (c) {
                return value === 'all' || c._data.sizes.indexOf(value) !== -1;
            }).length;
            el.textContent = n;
        });
    }
    function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

    /* ------------------------------------------------------------------
       Apply
       ------------------------------------------------------------------ */
    function matches(card) {
        var d = card._data;
        if (state.categories.length && state.categories.indexOf(d.category) === -1) return false;
        if (state.size !== 'all' && d.sizes.indexOf(state.size) === -1) return false;
        if (state.colour !== 'all' && d.colour !== state.colour) return false;
        if (state.availability.length && state.availability.indexOf(d.availability) === -1) return false;
        if (d.price > state.max) return false;
        return true;
    }

    function chip(label, type) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'm-shop-chip';
        b.setAttribute('data-remove', type);
        b.innerHTML = '<b>' + label + '</b><svg viewBox="0 0 12 12" aria-hidden="true"><line x1="2" y1="2" x2="10" y2="10"/><line x1="10" y1="2" x2="2" y2="10"/></svg>';
        return b;
    }

    function renderChips() {
        if (!chipsEl) return;
        chipsEl.innerHTML = '';
        state.categories.forEach(function (cat) {
            chipsEl.appendChild(chip(cat, 'category:' + cat));
        });
        if (state.size !== 'all') chipsEl.appendChild(chip('Size ' + state.size, 'size'));
        if (state.colour !== 'all') chipsEl.appendChild(chip(state.colour.charAt(0).toUpperCase() + state.colour.slice(1), 'colour'));
        state.availability.forEach(function (a) {
            chipsEl.appendChild(chip(a === 'coming-soon' ? 'Coming Soon' : 'In Stock', 'availability:' + a));
        });
        if (state.max < PRICE_MAX) chipsEl.appendChild(chip('Up to ' + formatMoney(state.max), 'price'));

        if (chipsEl.children.length > 1) {
            var clear = document.createElement('button');
            clear.type = 'button';
            clear.className = 'm-shop-chip';
            clear.setAttribute('data-remove', 'all');
            clear.innerHTML = '<b>Clear all</b>';
            chipsEl.appendChild(clear);
        }
    }

    function apply() {
        var visible = [];
        cards.forEach(function (card) {
            var show = matches(card);
            card.hidden = !show;
            card.style.display = show ? '' : 'none';
            if (show) visible.push(card);
        });

        var sorted = visible.slice();
        if (state.sort === 'price-low') sorted.sort(function (a, b) { return a._data.price - b._data.price; });
        else if (state.sort === 'price-high') sorted.sort(function (a, b) { return b._data.price - a._data.price; });
        else if (state.sort === 'name') sorted.sort(function (a, b) { return a._data.name.localeCompare(b._data.name); });
        else sorted.sort(function (a, b) { return Number(a.dataset.order) - Number(b.dataset.order); });
        sorted.forEach(function (card) { grid.appendChild(card); });

        if (countEl) countEl.textContent = ('0' + visible.length).slice(-2) + (visible.length === 1 ? ' Piece' : ' Pieces');
        if (emptyEl) emptyEl.classList.toggle('is-visible', cards.length > 0 && visible.length === 0);
        sizeChips.forEach(function (chipEl) {
            chipEl.setAttribute('aria-pressed', String(chipEl.classList.contains('is-active')));
        });
        colourDots.forEach(function (dot) {
            dot.setAttribute('aria-pressed', String(dot.classList.contains('is-active')));
        });
        renderChips();
        writeUrl();
    }

    /* ------------------------------------------------------------------
       Events
       ------------------------------------------------------------------ */
    categoryBoxes.forEach(function (box) {
        box.addEventListener('change', function () {
            state.categories = categoryBoxes.filter(function (b) { return b.checked; }).map(function (b) { return b.value; });
            apply();
        });
    });

    sizeChips.forEach(function (chipEl) {
        chipEl.addEventListener('click', function () {
            var value = chipEl.getAttribute('data-size');
            state.size = state.size === value ? 'all' : value;
            sizeChips.forEach(function (c) { c.classList.toggle('is-active', c.getAttribute('data-size') === state.size); });
            apply();
        });
    });

    colourDots.forEach(function (dot) {
        dot.addEventListener('click', function () {
            var value = dot.getAttribute('data-colour');
            state.colour = state.colour === value ? 'all' : value;
            colourDots.forEach(function (d) { d.classList.toggle('is-active', d.getAttribute('data-colour') === state.colour); });
            apply();
        });
    });

    availabilityBoxes.forEach(function (box) {
        box.addEventListener('change', function () {
            state.availability = availabilityBoxes.filter(function (b) { return b.checked; }).map(function (b) { return b.value; });
            apply();
        });
    });

    if (priceRange) {
        priceRange.addEventListener('input', function () {
            state.max = parseInt(priceRange.value, 10) || PRICE_MAX;
            if (priceLabel) priceLabel.textContent = formatMoney(state.max);
            apply();
        });
    }

    if (sortSelect) {
        sortSelect.addEventListener('change', function () {
            state.sort = sortSelect.value;
            apply();
        });
    }

    if (chipsEl) {
        chipsEl.addEventListener('click', function (event) {
            var btn = event.target.closest('[data-remove]');
            if (!btn) return;
            var value = btn.getAttribute('data-remove');
            if (value === 'all') {
                reset();
                return;
            }
            var parts = value.split(':');
            var type = parts[0];
            var key = parts.slice(1).join(':');
            if (type === 'category') {
                state.categories = state.categories.filter(function (c) { return c !== key; });
                categoryBoxes.forEach(function (b) { b.checked = state.categories.indexOf(b.value) !== -1; });
            } else if (type === 'size') {
                state.size = 'all';
                sizeChips.forEach(function (c) { c.classList.remove('is-active'); });
            } else if (type === 'colour') {
                state.colour = 'all';
                colourDots.forEach(function (d) { d.classList.remove('is-active'); });
            } else if (type === 'availability') {
                state.availability = state.availability.filter(function (a) { return a !== key; });
                availabilityBoxes.forEach(function (b) { b.checked = state.availability.indexOf(b.value) !== -1; });
            } else if (type === 'price') {
                state.max = PRICE_MAX;
                if (priceRange) priceRange.value = String(PRICE_MAX);
                if (priceLabel) priceLabel.textContent = formatMoney(PRICE_MAX);
            }
            apply();
        });
    }

    function reset() {
        state.categories = [];
        state.size = 'all';
        state.colour = 'all';
        state.availability = [];
        state.max = PRICE_MAX;
        state.sort = 'featured';
        categoryBoxes.forEach(function (b) { b.checked = false; });
        sizeChips.forEach(function (c) { c.classList.remove('is-active'); });
        colourDots.forEach(function (d) { d.classList.remove('is-active'); });
        availabilityBoxes.forEach(function (b) { b.checked = false; });
        if (priceRange) priceRange.value = String(PRICE_MAX);
        if (priceLabel) priceLabel.textContent = formatMoney(PRICE_MAX);
        if (sortSelect) sortSelect.value = 'featured';
        apply();
    }

    $$('[data-filter-reset]').forEach(function (btn) {
        btn.addEventListener('click', reset);
    });

    /* Close mobile panel after applying a filter */
    $$('.m-filters input, .m-filters .m-size-chip, .m-filters .m-color-dot').forEach(function (el) {
        el.addEventListener('change', function () {
            if (window.innerWidth <= 1000) {
                var close = document.querySelector('[data-filter-close]');
                if (close) {
                    window.setTimeout(function () { close.click(); }, 300);
                }
            }
        });
    });

    setCounts();
    readUrl();
    apply();
    }
    window.ADISS_initShop = initShop;
    window.setTimeout(function () {
        var grid = document.getElementById('m-shop-grid');
        if (grid && !grid.dataset.shopInitialised) initShop();
    }, 8000);
})();
