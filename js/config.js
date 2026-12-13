/* ==========================================================================
   ADISS — DEPLOYMENT CONFIGURATION
   Public, deployment-time values only. Never place a secret in this file.
   The Stripe publishable key is public by design; the secret key stays in
   the Spring Boot service.
   Change API_BASE_URL here (and nothing else) when the backend moves.
   ========================================================================== */
window.ADISS_CONFIG = {
    API_BASE_URL: 'http://localhost:8080',
    UPLOADS_BASE_URL: 'http://localhost:8080/uploads',

    /* Filled at deployment time. Empty disables checkout until supplied. */
    STRIPE_PUBLISHABLE_KEY: '',

    /* Display markets. The backend is authoritative for price and currency;
       this only selects which market to request and how to format the result. */
    MARKETS: {
        GLOBAL: { code: 'USD', label: 'Global', locale: 'en-US' },
        UAE: { code: 'AED', label: 'UAE', locale: 'en-AE' }
    },
    DEFAULT_MARKET: 'GLOBAL'
};
