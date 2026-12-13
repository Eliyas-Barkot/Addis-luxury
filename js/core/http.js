/* ==========================================================================
   ADISS — HTTP
   The only place in the storefront that calls fetch for backend data.

   - JSON in / JSON out, multipart passthrough, query builder.
   - Authorization: Bearer <access>
   - X-Currency carries the selected market; the backend prices the response.
   - 401 -> one silent refresh -> replay the request once.
   - Every failure becomes an ApiError with the documented error shape:
       { status, error, message, path, fieldErrors }
   ========================================================================== */
import { apiUrl } from './env.js';
import { getCurrency } from './market.js';
import * as session from './session.js';

export class ApiError extends Error {
    constructor(options) {
        const opts = options || {};
        super(opts.message || 'Something went wrong.');
        this.name = 'ApiError';
        this.status = opts.status || 0;
        this.code = opts.code || '';
        this.path = opts.path || '';
        this.fieldErrors = opts.fieldErrors || {};
        this.payload = opts.payload || null;
    }

    get isNetwork() { return this.status === 0; }
    get isAuth() { return this.status === 401; }
    get isForbidden() { return this.status === 403; }
    get isNotFound() { return this.status === 404; }
    get isConflict() { return this.status === 409; }
    get isValidation() { return this.status === 400 || this.status === 422; }
}

const STATUS_MESSAGE = {
    400: 'Some details need attention.',
    401: 'Your session has ended. Please sign in again.',
    403: 'Your account does not have access to that.',
    404: 'We could not find that in the House.',
    409: 'That request conflicts with the current state.',
    429: 'Too many requests. Please wait a moment.',
    500: 'The House is temporarily unavailable.'
};

function buildQuery(query) {
    if (!query) return '';
    const params = new URLSearchParams();
    Object.keys(query).forEach((key) => {
        const value = query[key];
        if (value === undefined || value === null || value === '') return;
        params.set(key, value);
    });
    const serialised = params.toString();
    return serialised ? '?' + serialised : '';
}

export async function request(path, options) {
    const opts = options || {};
    const method = (opts.method || 'GET').toUpperCase();
    const isForm = typeof FormData !== 'undefined' && opts.body instanceof FormData;
    const timeout = typeof opts.timeout === 'number' ? opts.timeout : 20000;

    const headers = Object.assign({
        'Accept': 'application/json',
        'X-Currency': getCurrency()
    }, opts.headers || {});

    if (opts.auth !== false) {
        const token = session.getAccessToken();
        if (token) headers['Authorization'] = 'Bearer ' + token;
    }

    let body;
    if (opts.body !== undefined && opts.body !== null) {
        if (isForm) body = opts.body;
        else {
            headers['Content-Type'] = 'application/json';
            body = JSON.stringify(opts.body);
        }
    }

    const controller = new AbortController();
    let timedOut = false;
    const timer = window.setTimeout(() => { timedOut = true; controller.abort(); }, timeout);

    if (opts.signal) {
        if (opts.signal.aborted) controller.abort();
        else opts.signal.addEventListener('abort', () => controller.abort(), { once: true });
    }

    let response;
    try {
        response = await fetch(apiUrl(path) + buildQuery(opts.query), {
            method: method,
            headers: headers,
            body: body,
            credentials: 'omit',
            cache: 'no-store',
            signal: controller.signal
        });
    } catch (err) {
        window.clearTimeout(timer);
        if (timedOut) {
            throw new ApiError({ status: 0, code: 'TIMEOUT', message: 'That took too long to answer. Please try again.' });
        }
        throw new ApiError({ status: 0, code: 'NETWORK', message: 'The House could not be reached. Check your connection and try again.' });
    }
    window.clearTimeout(timer);

    if (response.status === 204) return null;

    const text = await response.text();
    let payload = null;
    if (text) {
        try { payload = JSON.parse(text); } catch (err) { payload = null; }
    }

    if (response.ok) return payload;

    /* Silent refresh, once. */
    if (response.status === 401 && opts.auth !== false && opts.retry !== false) {
        const refreshed = await session.refresh();
        if (refreshed) {
            return request(path, Object.assign({}, opts, { retry: false }));
        }
    }

    throw new ApiError({
        status: response.status,
        code: (payload && payload.error) || '',
        message: (payload && payload.message) || STATUS_MESSAGE[response.status] || 'The request could not be completed.',
        path: (payload && payload.path) || '',
        fieldErrors: (payload && payload.fieldErrors) || {},
        payload: payload
    });
}

export const api = {
    get(path, options) { return request(path, Object.assign({ method: 'GET' }, options || {})); },
    post(path, body, options) { return request(path, Object.assign({ method: 'POST', body: body }, options || {})); },
    put(path, body, options) { return request(path, Object.assign({ method: 'PUT', body: body }, options || {})); },
    patch(path, body, options) { return request(path, Object.assign({ method: 'PATCH', body: body }, options || {})); },
    del(path, options) { return request(path, Object.assign({ method: 'DELETE' }, options || {})); }
};
