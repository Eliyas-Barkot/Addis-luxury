/* ==========================================================================
   ADISS — PRIVATE CLIENT ACCESS
   Drives login.html: mode switching, validation, reveal controls, submission
   against the Spring Boot auth endpoints, and role-aware navigation.

   All data comes from the backend. Nothing is fabricated: no demo account,
   no local session, no password recovery UI while the endpoint does not exist.
   ========================================================================== */
import * as session from './core/session.js';

const $ = (selector, root) => (root || document).querySelector(selector);
const $$ = (selector, root) => Array.prototype.slice.call((root || document).querySelectorAll(selector));

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_PASSWORD = 12;

/* ------------------------------------------------------------------ shell */

const preloader = $('#preloader');

function dismissPreloader() {
    if (!preloader || preloader.classList.contains('is-hidden')) return;
    preloader.classList.add('is-hidden');
    preloader.setAttribute('aria-hidden', 'true');
    window.setTimeout(() => preloader.remove(), 900);
}

if (document.readyState === 'complete') {
    window.setTimeout(dismissPreloader, 220);
} else {
    window.addEventListener('load', () => window.setTimeout(dismissPreloader, 220));
}
/* Never let a slow image hold the entrance. */
window.setTimeout(dismissPreloader, 2600);

/* ------------------------------------------------------------------ views */

const panel = $('#auth-panel');
const viewsWrap = $('#auth-views');
const views = { signin: $('#view-signin'), register: $('#view-register') };
const tabs = $$('.a-mode');
const statusEl = $('#auth-status');
const liveEl = $('#auth-live');

let current = 'signin';

function announce(message) {
    if (liveEl) liveEl.textContent = message;
}

function setStatus(message, tone) {
    if (!statusEl) return;
    statusEl.textContent = message || '';
    statusEl.classList.toggle('is-error', tone === 'error');
}

function clearStatus() {
    setStatus('', null);
}

function activate(mode, options) {
    const opts = options || {};
    if (!views[mode] || mode === current) return;

    const outgoing = views[current];
    const incoming = views[mode];
    const startHeight = viewsWrap.getBoundingClientRect().height;

    outgoing.hidden = true;
    outgoing.classList.remove('is-active');
    outgoing.setAttribute('aria-hidden', 'true');

    incoming.hidden = false;
    incoming.setAttribute('aria-hidden', 'false');
    incoming.classList.add('is-active');

    const endHeight = incoming.getBoundingClientRect().height;

    if (!REDUCED && startHeight && endHeight) {
        viewsWrap.style.height = startHeight + 'px';
        viewsWrap.style.overflow = 'hidden';
        void viewsWrap.offsetHeight;
        viewsWrap.style.transition = 'height .55s cubic-bezier(.22,1,.36,1)';
        viewsWrap.style.height = endHeight + 'px';
        window.setTimeout(() => {
            viewsWrap.style.height = '';
            viewsWrap.style.overflow = '';
            viewsWrap.style.transition = '';
        }, 600);
    }

    tabs.forEach((tab) => {
        const on = tab.getAttribute('data-mode') === mode;
        tab.classList.toggle('is-active', on);
        tab.setAttribute('aria-selected', on ? 'true' : 'false');
        tab.tabIndex = on ? 0 : -1;
    });

    current = mode;
    clearStatus();

    if (opts.focus !== false) {
        const first = incoming.querySelector('input:not([type="checkbox"])');
        if (first) {
            window.setTimeout(() => first.focus({ preventScroll: true }), REDUCED ? 0 : 280);
        }
    }

    if (opts.history !== false) {
        const url = new URL(window.location.href);
        if (mode === 'register') url.searchParams.set('mode', 'register');
        else url.searchParams.delete('mode');
        url.hash = '';
        window.history.replaceState({}, '', url);
    }

    announce(mode === 'register' ? 'Create an account form.' : 'Sign in form.');
}

tabs.forEach((tab) => {
    tab.addEventListener('click', () => activate(tab.getAttribute('data-mode')));
    tab.addEventListener('keydown', (event) => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        event.preventDefault();
        const next = current === 'signin' ? 'register' : 'signin';
        activate(next);
        const target = tabs.find((item) => item.getAttribute('data-mode') === next);
        if (target) target.focus();
    });
});

/* Deep links: ?mode=register, #register */
const requested = (
    new URLSearchParams(window.location.search).get('mode') ||
    window.location.hash.replace('#', '') ||
    ''
).toLowerCase();

if (requested === 'register' || requested === 'signup' || requested === 'create') {
    activate('register', { focus: false, history: false });
}

/* --------------------------------------------------------- continue strip */

function renderContinue() {
    const strip = $('#auth-continue');
    if (!strip || !session.isSignedIn()) return;

    const user = session.getUser();
    const emailEl = $('#auth-continue-email');
    const go = $('#auth-continue-go');

    if (emailEl) emailEl.textContent = (user && user.email) || 'your account';
    if (go) go.setAttribute('href', session.homeFor(user));
    strip.hidden = false;
}

renderContinue();

/* --------------------------------------------------------------- password */

$$('.a-reveal').forEach((button) => {
    const input = document.getElementById(button.getAttribute('data-reveal'));
    if (!input) return;

    button.addEventListener('click', () => {
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        button.setAttribute('aria-pressed', show ? 'true' : 'false');
        button.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
        input.focus({ preventScroll: true });
        try {
            const end = input.value.length;
            input.setSelectionRange(end, end);
        } catch (err) { /* not supported on every input */ }
    });
});

function scorePassword(value) {
    if (!value) return 0;
    let score = 0;
    if (value.length >= MIN_PASSWORD) score += 1;
    if (value.length >= 12) score += 1;
    if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
    if (/\d/.test(value) && /[^A-Za-z0-9]/.test(value)) score += 1;
    return Math.min(3, score);
}

const STRENGTH_LABELS = ['At least 8 characters', 'Quiet', 'Considered', 'Substantial'];

function updateStrength(input) {
    const meter = $('#register-password-strength');
    if (!meter) return;

    if (!input.value) {
        meter.hidden = true;
        return;
    }

    const field = input.closest('.a-field');
    if (field && field.classList.contains('is-invalid')) {
        meter.hidden = true;
        return;
    }

    meter.hidden = false;
    const score = scorePassword(input.value);
    meter.setAttribute('data-strength', String(score));
    const label = meter.querySelector('.a-strength__label');
    if (label) label.textContent = STRENGTH_LABELS[score] || STRENGTH_LABELS[0];
}

/* ------------------------------------------------------------- validation */

function errorFor(input) {
    const id = input.getAttribute('aria-describedby');
    if (!id) return null;
    /* aria-describedby may reference the message plus a static hint. */
    const ids = id.split(/\s+/);
    for (let i = 0; i < ids.length; i++) {
        const el = document.getElementById(ids[i]);
        if (el && el.classList.contains('a-error')) return el;
    }
    return null;
}

function setFieldError(input, message) {
    const field = input.closest('.a-field');
    const error = errorFor(input);
    const invalid = Boolean(message);

    if (field) field.classList.toggle('is-invalid', invalid);
    input.setAttribute('aria-invalid', invalid ? 'true' : 'false');
    if (error) error.textContent = message || '';

    if (input.name === 'password' && invalid) {
        const meter = $('#register-password-strength');
        if (meter) meter.hidden = true;
    }
}

function revealField(input) {
    if (!input) return;
    input.focus({ preventScroll: true });
    const field = input.closest('.a-field');
    if (field) {
        field.scrollIntoView({ block: 'nearest', behavior: REDUCED ? 'auto' : 'smooth' });
    }
}

function validateField(form, input, mode) {
    const value = (input.value || '').trim();

    switch (input.name) {
        case 'firstName':
            if (!value) return 'Enter your first name.';
            if (value.length > 100) return 'Use at most 100 characters.';
            return '';
        case 'lastName':
            if (!value) return 'Enter your last name.';
            if (value.length > 100) return 'Use at most 100 characters.';
            return '';
        case 'email':
            if (!value) return 'Enter the email address on your account.';
            if (!EMAIL.test(value)) return 'Enter a valid email address.';
            if (value.length > 254) return 'Use at most 254 characters.';
            return '';
        case 'password': {
            if (!input.value.trim()) return 'Enter your password.';
            if (mode === 'register' && input.value.length < MIN_PASSWORD) return 'Use at least 12 characters.';
            if (input.value.length > 128) return 'Use at most 128 characters.';
            return '';
        }
        case 'confirm': {
            if (!input.value) return 'Repeat your password.';
            const password = form.querySelector('[name="password"]');
            if (password && input.value !== password.value) return 'The passwords do not match.';
            return '';
        }
        default:
            return '';
    }
}

/* ------------------------------------------------------------------ submit */

function setBusy(button, busy) {
    if (!button) return;
    const label = button.querySelector('.a-submit__label');
    if (!label) return;

    if (busy) {
        if (!button.dataset.idleLabel) button.dataset.idleLabel = label.textContent;
        label.textContent = 'One moment';
        button.classList.add('is-busy');
        button.disabled = true;
        button.setAttribute('aria-busy', 'true');
    } else {
        label.textContent = button.dataset.idleLabel || label.textContent;
        button.classList.remove('is-busy');
        button.disabled = false;
        button.removeAttribute('aria-busy');
    }
}

function safeNext() {
    const raw = new URLSearchParams(window.location.search).get('next');
    if (!raw) return '';

    let path = raw;
    try { path = decodeURIComponent(raw); } catch (err) { path = raw; }
    path = path.replace(/^\.?\//, '');

    if (!path || path.indexOf('//') === 0) return '';
    if (/^[a-z][a-z0-9+.-]*:/i.test(path)) return '';
    if (/\.html($|[?#])/i.test(path) || /^admin\/($|[?#])/i.test(path)) return path;
    return '';
}

function greetingName(user) {
    const profile = (user && user.profile) || {};
    if (profile.firstName) return profile.firstName;
    if (profile.fullName) return String(profile.fullName).split(/\s+/)[0];
    const roles = (user && user.roles) || [];
    if (roles.indexOf('ADMIN') !== -1 || roles.indexOf('SUPER_ADMIN') !== -1) return 'Administrator';
    if (user && user.email) return String(user.email).split('@')[0];
    return 'Welcome';
}

function successCopy(user, mode) {
    const profile = (user && user.profile) || {};
    const roles = (user && user.roles) || [];
    const admin = roles.indexOf('ADMIN') !== -1 || roles.indexOf('SUPER_ADMIN') !== -1;

    if (mode === 'register') {
        return { kicker: 'Private Client', title: 'Welcome to the House', note: 'Preparing your account…' };
    }

    if (admin) {
        return {
            kicker: 'Restricted access',
            title: roles.indexOf('SUPER_ADMIN') !== -1 ? 'Super administrator' : 'Administrator',
            note: 'Opening the console…'
        };
    }

    return {
        kicker: 'Welcome back',
        title: profile.firstName || greetingName(user),
        note: 'Opening your atelier…'
    };
}

function complete(user, options) {
    const opts = options || {};
    const kicker = $('.a-success__kicker');
    const title = $('#auth-success-title');
    const note = $('#auth-success-note');
    const success = $('#auth-success');

    if (kicker) kicker.textContent = opts.kicker || 'Private Client';
    if (title) title.textContent = opts.title || greetingName(user);
    if (note) note.textContent = opts.note || 'Opening your atelier…';

    if (panel) panel.classList.add('is-complete');
    if (panel) panel.scrollTo({ top: 0, behavior: 'auto' });
    if (success) {
        success.setAttribute('aria-hidden', 'false');
        success.setAttribute('tabindex', '-1');
        try { success.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    }

    announce((opts.title || greetingName(user)) + '. Redirecting.');

    const destination = opts.destination || session.homeFor(user);
    const wait = REDUCED ? 420 : 1250;

    return new Promise((resolve) => {
        window.setTimeout(() => {
            window.location.assign(destination);
            resolve();
        }, wait);
    });
}

function applyServerFieldErrors(form, fieldErrors) {
    let mapped = 0;
    const aliases = { first_name: 'firstName', last_name: 'lastName', confirmPassword: 'confirm' };
    Object.keys(fieldErrors || {}).forEach((name) => {
        const input = form.elements.namedItem(aliases[name] || name);
        if (!input || !input.tagName || input.tagName !== 'INPUT') return;
        const raw = fieldErrors[name];
        const message = Array.isArray(raw) ? raw.join(' ') : String(raw);
        setFieldError(input, message);
        mapped += 1;
    });
    return mapped;
}

function describeFailure(err, mode) {
    const status = err && err.status;

    if (status === 401) return 'That email and password do not match our records.';
    if (status === 403) return 'This account cannot enter here. Write to the House for assistance.';
    if (status === 409) return (err && err.message) || 'An account already exists for that email address.';
    if (status === 0) return (err && err.message) || 'The House could not be reached. Check your connection and try again.';
    if (status === 400 || status === 422) {
        const msgs = Object.values((err && err.fieldErrors) || {}).map((m) => Array.isArray(m) ? m.join(' ') : String(m));
        return msgs.length ? msgs.join(' ') : ((err && err.message && err.message !== 'Request validation failed') ? err.message : 'Please review the highlighted fields.');
    }
    if (mode === 'register' && status === 500) return 'We could not open the account just now. Please try again in a moment.';
    return (err && err.message) || 'Something interrupted the request. Please try again.';
}

async function submit(form, mode) {
    clearStatus();

    const inputs = $$('input', form).filter((input) => input.type !== 'checkbox');
    let firstInvalid = null;

    inputs.forEach((input) => {
        const message = validateField(form, input, mode);
        setFieldError(input, message);
        if (message && !firstInvalid) firstInvalid = input;
    });

    if (firstInvalid) {
        setStatus('Please review the highlighted fields.', 'error');
        revealField(firstInvalid);
        return;
    }

    const button = form.querySelector('.a-submit');
    const rememberInput = form.querySelector('[name="remember"]');
    const remember = rememberInput ? rememberInput.checked : false;
    const email = form.querySelector('[name="email"]').value.trim();
    const password = form.querySelector('[name="password"]').value;

    setBusy(button, true);
    setStatus(mode === 'signin' ? 'Opening your account…' : 'Preparing your account…', null);

    try {
        if (mode === 'signin') {
            const user = await session.signIn(email, password, remember);
            await complete(user, Object.assign(successCopy(user, 'signin'), {
                destination: safeNext() || session.homeFor(user)
            }));
        } else {
            const user = await session.register({
                firstName: form.querySelector('[name="firstName"]').value.trim(),
                lastName: form.querySelector('[name="lastName"]').value.trim(),
                email: email,
                password: password
            }, remember);

            await complete(user, Object.assign(successCopy(user, 'register'), {
                destination: safeNext() || session.homeFor(user)
            }));
        }
    } catch (err) {
        const mapped = applyServerFieldErrors(form, err && err.fieldErrors);
        setStatus(describeFailure(err, mode), 'error');
        if (mapped) {
            const first = form.querySelector('.a-field.is-invalid input');
            if (first) revealField(first);
        }
    } finally {
        setBusy(button, false);
    }
}

function wire(form, mode) {
    if (!form) return;

    const inputs = $$('input', form).filter((input) => input.type !== 'checkbox');

    inputs.forEach((input) => {
        input.addEventListener('blur', () => {
            if (!input.value && !input.closest('.a-field').classList.contains('is-invalid')) return;
            setFieldError(input, validateField(form, input, mode));
        });

        input.addEventListener('input', () => {
            if (input.closest('.a-field').classList.contains('is-invalid')) {
                setFieldError(input, validateField(form, input, mode));
            }
            if (mode === 'register' && input.name === 'password') updateStrength(input);
            if (statusEl && statusEl.classList.contains('is-error')) clearStatus();
        });
    });

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        submit(form, mode);
    });
}

wire($('#auth-form-signin'), 'signin');
wire($('#auth-form-register'), 'register');
