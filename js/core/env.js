/* ==========================================================================
   ADISS — ENVIRONMENT
   Single read point for window.ADISS_CONFIG (js/config.js).
   ========================================================================== */
const raw = window.ADISS_CONFIG || {};

function trimSlash(value) {
    return String(value || '').replace(/\/+$/, '');
}

export const ENV = Object.freeze({
    API_BASE_URL: trimSlash(raw.API_BASE_URL),
    UPLOADS_BASE_URL: trimSlash(raw.UPLOADS_BASE_URL),
    STRIPE_PUBLISHABLE_KEY: raw.STRIPE_PUBLISHABLE_KEY || '',
    MARKETS: raw.MARKETS || { GLOBAL: { code: 'USD', label: 'Global', locale: 'en-US' } },
    DEFAULT_MARKET: raw.DEFAULT_MARKET || 'GLOBAL'
});

export function apiUrl(path) {
    return ENV.API_BASE_URL + (path.charAt(0) === '/' ? path : '/' + path);
}

/** Resolves a filename returned by /api/upload/* into a renderable URL. */
export function uploadUrl(filename) {
    if (!filename) return '';
    if (/^(https?:)?\/\//i.test(filename) || filename.charAt(0) === '/') return filename;
    return ENV.UPLOADS_BASE_URL + '/' + filename;
}
