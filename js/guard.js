/* ==========================================================================
   ADISS — PRIVATE CLIENT ROUTE GUARD (classic script)
   Runs in <head> so a private page never paints for a visitor without a
   session. Reads the same record as js/core/session.js.

   This is a convenience gate only; the backend authorises every request.
   ========================================================================== */
(function () {
    'use strict';

    var KEY = 'adiss.session';

    function signedIn() {
        try {
            var raw = window.localStorage.getItem(KEY) || window.sessionStorage.getItem(KEY);
            if (!raw) return false;
            var parsed = JSON.parse(raw);
            return Boolean(parsed && parsed.refresh);
        } catch (err) {
            return false;
        }
    }

    if (signedIn()) return;

    var next = window.location.pathname.split('/').pop() + window.location.search;
    window.location.replace('login.html?next=' + encodeURIComponent(next || 'account.html'));
})();
