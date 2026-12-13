/* ==========================================================================
   ADISS — FORMAT
   Presentation only. Nothing here converts, derives or rounds a price:
   the amount and the currency label come from the backend response.
   ========================================================================== */
import { getMarketInfo } from './market.js';

export function formatMoney(amount, currency) {
    const value = Number(amount);
    if (!isFinite(value)) return '';
    const market = getMarketInfo();
    const code = currency || market.code;
    try {
        return new Intl.NumberFormat(market.locale, {
            style: 'currency',
            currency: code,
            minimumFractionDigits: 0,
            maximumFractionDigits: 2
        }).format(value);
    } catch (err) {
        return code + ' ' + value.toLocaleString();
    }
}

export function formatDate(value, options) {
    if (!value) return '';
    const date = new Date(value);
    if (isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat(getMarketInfo().locale, Object.assign({
        day: 'numeric', month: 'long', year: 'numeric'
    }, options || {})).format(date);
}

export function displayName(user) {
    if (!user) return 'Private Client';
    const profile = user.profile || {};
    const full = [profile.firstName, profile.lastName].filter(Boolean).join(' ').trim();
    if (full) return full;
    if (profile.fullName) return profile.fullName;
    return user.email ? String(user.email).split('@')[0] : 'Private Client';
}
