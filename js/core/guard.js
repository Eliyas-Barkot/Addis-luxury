/* ==========================================================================
   ADISS — ROUTE GUARD
   Client-side convenience only. The backend remains the authority: every
   protected request is still authorised by Spring Security, and a 403 is
   rendered as a permission state rather than silently hidden.
   ========================================================================== */
import * as session from './session.js';

function currentPath() {
    const path = window.location.pathname + window.location.search;
    return path.charAt(0) === '/' ? path.slice(1) : path;
}

export function signInUrl(loginPath, nextPath) {
    const next = nextPath || currentPath();
    return loginPath + '?next=' + encodeURIComponent(next);
}

export function signOut(redirectTo) {
    session.clear('signout');
    window.location.replace(redirectTo || 'login.html');
}

export function requireAuth(options) {
    const opts = options || {};
    if (!session.isSignedIn()) {
        window.location.replace(signInUrl(opts.loginPath || 'login.html', opts.next));
        return null;
    }
    if (opts.roles && opts.roles.length && !opts.roles.some((role) => session.hasRole(role))) {
        window.location.replace(opts.forbiddenPath || 'account.html');
        return null;
    }
    return session.getUser();
}

export function requireAdmin(options) {
    const opts = options || {};
    return requireAuth({
        loginPath: opts.loginPath || '../login.html',
        forbiddenPath: opts.forbiddenPath || '../account.html',
        roles: ['ADMIN', 'SUPER_ADMIN'],
        next: opts.next
    });
}

export function requireSuperAdmin(options) {
    const opts = options || {};
    return requireAuth({
        loginPath: opts.loginPath || '../login.html',
        forbiddenPath: opts.forbiddenPath || 'index.html',
        roles: ['SUPER_ADMIN'],
        next: opts.next
    });
}
