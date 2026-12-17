# TAROT MYSTIC

Telegram Mini App for symbolic tarot readings.

## Stack
- React + Vite frontend
- Telegram Mini Apps WebApp SDK (provided by Telegram at runtime)
- Planned production backend: Node.js + PostgreSQL
- Planned payments: Telegram Stars (XTR)

## Local development
```bash
npm install
npm run dev
```

## Current frontend prototype
- Gothic mobile-first interface
- Rider–Waite deck (78 card images loaded from the documented public asset source)
- Six spreads, including Celtic Cross
- Individual card interpretations and a spread summary
- Browser-local reading history
- Referral explainer screen
- Commercial catalogue: Standard / Deep / Premium tiers, themed products, bundles, and MYSTIC PLUS
- Free daily-card entry point with a local-device once-per-day prototype guard

## Commercial model
The currently approved price hypotheses and full product specification are documented in [docs/PRODUCT_BLUEPRINT.md](docs/PRODUCT_BLUEPRINT.md).

## Production readiness — important
This repository is still a frontend prototype. The following are NOT connected:
- Telegram Stars invoice creation and server-side successful-payment verification
- Persistent user accounts and server-backed reading history
- Real referral links, attribution, reward ledger, and anti-fraud checks
- Paid bundles, credit balance, and redemption
- MYSTIC PLUS subscription/renewal
- AI-generated expanded and premium interpretations
- Server-side daily-card limits

The UI may show proposed prices, but purchase buttons for products that are not implemented must remain unavailable. The current three-tier selector is a product preview; all tiers currently use the same prototype interpretation. Do not charge for tier differences until the backend delivers them.

Never trust payment status, Telegram user IDs, referral attribution, or credit balances supplied by the browser. Validate Telegram Mini App initData and Telegram payment updates on the server. Keep all secrets in deployment environment variables.
