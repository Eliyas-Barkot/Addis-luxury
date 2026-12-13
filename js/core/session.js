/* ==========================================================================
   ADISS — SESSION
   Owns the only copy of the access/refresh tokens and the signed-in identity.

   Contract (API .md):
     LoginResponse = { access, refresh, id, email, roles, profile }
     access  : 15 minutes
     refresh : 7 days, rotates on every use
     No logout endpoint — the client discards tokens.

   Security posture:
     - access token lives in memory only.
     - refresh token is the only persisted value ("remember" -> localStorage,
       otherwise sessionStorage, cleared when the tab closes).
     - refresh is single-flight: parallel 401s must never rotate the token twice.
   ========================================================================== */
import { apiUrl } from './env.js';

const STORAGE_KEY = 'adiss.session';
const CLOCK_SKEW_MS = 30 * 1000;

let state = {
    access: null,
    refresh: null,
    user: null,
    remember: false
};

let booted = false;
let refreshing = null;

/* ------------------------------------------------------------------ utils */

function emit(type) {
    window.dispatchEvent(new CustomEvent('adiss:auth', {
        detail: { type: type, user: state.user }
    }));
}

function decodeExpiry(token) {
    try {
        const part = String(token).split('.')[1];
        if (!part) return 0;
        const normalised = part.replace(/-/g, '+').replace(/_/g, '/');
        const padded = normalised + '==='.slice((normalised.length + 3) % 4);
        const payload = JSON.parse(window.atob(padded));
        return typeof payload.exp === 'number' ? payload.exp * 1000 : 0;
    } catch (err) {
        return 0;
    }
}

function accessExpired() {
    const expiresAt = decodeExpiry(state.access);
    if (!expiresAt) return false; /* opaque token — let the server decide */
    return Date.now() + CLOCK_SKEW_MS >= expiresAt;
}

function storageFor(remember) {
    return remember ? window.localStorage : window.sessionStorage;
}

function persist() {
    try {
        window.localStorage.removeItem(STORAGE_KEY);
        window.sessionStorage.removeItem(STORAGE_KEY);
        if (!state.refresh) return;
        storageFor(state.remember).setItem(STORAGE_KEY, JSON.stringify({
            access: state.access,
            refresh: state.refresh,
            user: state.user,
            savedAt: Date.now()
        }));
    } catch (err) {
        /* storage blocked — the session still works for this page view */
    }
}

async function post(path, body, timeoutMs) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs || 20000);
    let response;
    try {
        response = await fetch(apiUrl(path), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify(body),
            credentials: 'omit',
            signal: controller.signal
        });
    } finally {
        window.clearTimeout(timer);
    }
    const text = await response.text();
    let payload = null;
    if (text) {
        try { payload = JSON.parse(text); } catch (err) { payload = null; }
    }
    if (!response.ok) {
        const error = new Error((payload && payload.message) || 'The House could not complete that request.');
        error.status = response.status;
        error.fieldErrors = (payload && payload.fieldErrors) || {};
        error.payload = payload;
        throw error;
    }
    return payload;
}

/* ------------------------------------------------------------------ state */

export function boot() {
    if (booted) return state;
    booted = true;

    let found = null;
    try {
        const local = window.localStorage.getItem(STORAGE_KEY);
        if (local) found = { raw: local, remember: true };
        else {
            const session = window.sessionStorage.getItem(STORAGE_KEY);
            if (session) found = { raw: session, remember: false };
        }
    } catch (err) {
        found = null;
    }

    if (!found) return state;

    try {
        const parsed = JSON.parse(found.raw);
        if (!parsed || !parsed.refresh) throw new Error('incomplete');
        state = {
            access: parsed.access || null,
            refresh: parsed.refresh,
            user: parsed.user || null,
            remember: found.remember
        };
    } catch (err) {
        clear('invalid');
    }
    return state;
}

export function getAccessToken() {
    return state.access;
}

export function getUser() {
    return state.user;
}

export function getRoles() {
    return state.user && Array.isArray(state.user.roles) ? state.user.roles : [];
}

export function hasRole() {
    const wanted = Array.prototype.slice.call(arguments);
    const roles = getRoles();
    return wanted.some((role) => roles.indexOf(role) !== -1);
}

export function isSuperAdmin() {
    return hasRole('SUPER_ADMIN');
}

export function isAdmin() {
    return hasRole('ADMIN', 'SUPER_ADMIN');
}

export function isSignedIn() {
    return Boolean(state.refresh);
}

/** Where a signed-in account belongs after authentication. */
export function homeFor(user) {
    const roles = (user && Array.isArray(user.roles)) ? user.roles : getRoles();
    if (roles.indexOf('ADMIN') !== -1 || roles.indexOf('SUPER_ADMIN') !== -1) {
        return 'admin/';
    }
    return 'account.html';
}

/* --------------------------------------------------------------- mutation */

export function setSession(payload, remember) {
    if (!payload || !payload.refresh) {
        throw new Error('The sign-in response did not include a refresh token.');
    }
    state = {
        access: payload.access || null,
        refresh: payload.refresh,
        remember: Boolean(remember),
        user: {
            id: payload.id,
            email: payload.email,
            roles: Array.isArray(payload.roles) ? payload.roles : [],
            profile: payload.profile || null
        }
    };
    persist();
    emit('signin');
    return state.user;
}

export async function signIn(email, password, remember) {
    const payload = await post('/api/auth/login', { email: email, password: password });
    return setSession(payload, remember);
}

/**
 * RegisterRequest — first_name / last_name / email / password / confirmPassword (min 12).
 * Backend field names differ from CreateAdminRequest (camelCase); keep exact.
 */
export async function register(fields, remember) {
    const payload = await post('/api/auth/register', {
        first_name: fields.firstName,
        last_name: fields.lastName,
        email: fields.email,
        password: fields.password,
        confirmPassword: fields.password
    });
    return setSession(payload, remember);
}

export function refresh() {
    if (refreshing) return refreshing;
    if (!state.refresh) return Promise.resolve(false);

    const remember = state.remember;
    refreshing = (async () => {
        try {
            const payload = await post('/api/auth/refresh', { refresh: state.refresh }, 15000);
            setSession(payload, remember);
            return true;
        } catch (err) {
            clear('expired');
            return false;
        } finally {
            refreshing = null;
        }
    })();

    return refreshing;
}

export function clear(reason) {
    state = { access: null, refresh: null, user: null, remember: false };
    try {
        window.localStorage.removeItem(STORAGE_KEY);
        window.sessionStorage.removeItem(STORAGE_KEY);
    } catch (err) { /* ignore */ }
    emit(reason || 'signout');
}

/**
 * Use before a protected request: returns a usable access token, refreshing
 * silently when the 15-minute token has expired.
 */
export async function ensureAccessToken() {
    if (!state.refresh) return null;
    if (!accessExpired() && state.access) return state.access;
    const ok = await refresh();
    return ok ? state.access : null;
}

/* Boot eagerly so every module sees a consistent state. */
boot();
