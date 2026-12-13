/* ==========================================================================
   ADISS — MARKET
   Selects the display market (Global / UAE). The selected currency is sent to
   the backend as X-Currency; the backend returns the authoritative amount.
   No conversion happens in the browser.
   ========================================================================== */
import { ENV } from './env.js';

const KEY = 'adiss.market';
let current = read();

function read() {
    try {
        const stored = window.localStorage.getItem(KEY);
        return ENV.MARKETS[stored] ? stored : ENV.DEFAULT_MARKET;
    } catch (err) {
        return ENV.DEFAULT_MARKET;
    }
}

export function getMarket() {
    return current;
}

export function getMarketInfo() {
    return ENV.MARKETS[current] || ENV.MARKETS[ENV.DEFAULT_MARKET];
}

export function getCurrency() {
    return getMarketInfo().code;
}

export function setMarket(id) {
    if (!ENV.MARKETS[id] || id === current) return;
    current = id;
    try { window.localStorage.setItem(KEY, id); } catch (err) { /* storage blocked */ }
    window.dispatchEvent(new CustomEvent('adiss:market', { detail: { market: id } }));
}
