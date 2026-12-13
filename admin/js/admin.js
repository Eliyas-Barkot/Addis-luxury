/* ==========================================================================
   ADISS — ADMINISTRATION GATE
   Route guard + session verification against the Spring Boot API.
   No statistics or module data is shown until its endpoint exists.
   ========================================================================== */
import { requireAdmin, signOut } from '../../js/core/guard.js';
import { getProfile } from '../../js/api/auth.js';
import * as session from '../../js/core/session.js';

const $ = (selector) => document.querySelector(selector);

const sessionText = $('#gate-session-text');
const emailEl = $('#gate-email');
const roleEl = $('#gate-role');
const noteEl = $('#gate-note');
const signoutBtn = $('#gate-signout');

function setState(tone, message) {
    const wrap = $('#gate-session');
    if (wrap) wrap.setAttribute('data-state', tone);
    if (sessionText) sessionText.textContent = message;
}

function renderRole(roles) {
    if (!roleEl) return;
    roleEl.textContent = roles.indexOf('SUPER_ADMIN') !== -1
        ? 'Super administrator'
        : 'Administrator';
}

function renderMeta(user) {
    if (emailEl) emailEl.textContent = (user && user.email) || '—';
    renderRole((user && user.roles) || []);
}

async function boot(user) {
    renderMeta(user);
    setState('pending', 'Verifying your session…');

    if (signoutBtn) {
        signoutBtn.addEventListener('click', () => signOut('../login.html'));
    }

    try {
        const profile = await getProfile();
        const name = [profile && profile.firstName, profile && profile.lastName]
            .filter(Boolean)
            .join(' ')
            .trim();

        if (name && emailEl) emailEl.textContent = name + (user && user.email ? ' · ' + user.email : '');
        setState('ok', 'Session verified with the House API.');
    } catch (err) {
        if (err && (err.status === 401 || err.status === 403)) {
            setState('error', 'Your session is no longer valid. Signing you out…');
            window.setTimeout(() => signOut('../login.html'), 900);
            return;
        }
        if (err && err.status === 0) {
            setState('error', 'The House API could not be reached. Sign-in details shown are from your last session.');
            if (noteEl) noteEl.textContent = 'Check the API base URL in js/config.js and that the Spring Boot service is running.';
            return;
        }
        setState('error', (err && err.message) || 'The session could not be verified.');
    }
}

const stored = requireAdmin({ loginPath: '../login.html' });

if (stored) {
    boot(stored);
} else if (session.isSignedIn() === false) {
    setState('error', 'No active session.');
}
