# LUNORA API

Node.js API for the LUNORA Telegram Mini App.

## Render Web Service

- Root directory: repository root
- Runtime: Node
- Build command: npm install
- Start command: npm start

## Environment variables

- BOT_TOKEN — Telegram bot token; server only.
- DATABASE_URL — PostgreSQL connection string.
- TELEGRAM_WEBHOOK_SECRET — Telegram webhook secret token.
- ADMIN_TELEGRAM_ID — Telegram numeric ID allowed to use admin tools.
- REMINDER_CRON_SECRET — protects scheduled reminder dispatch.
- FRONTEND_ORIGIN — allowed Mini App origin.
- API_PUBLIC_ORIGIN — public API origin used for temporary Story media URLs.

Never expose these values to the frontend or commit them.

## Main API groups

- Telegram authentication and user profile.
- Tarot readings, daily-card limits, history, journal notes, and insights.
- Telegram Stars catalog, invoice creation, pre-checkout validation, and successful-payment processing.
- Reading credits and one-time server-side reading claims.
- MYSTIC PLUS subscription status and recurring-payment handling.
- Referrals, Fortune Wheel, streak rewards.
- Astro geocoding, natal report entitlements, and compatibility entitlements.
- Personalized reminders and admin analytics.
- Temporary Telegram Story image hosting.

## Operational notes

- PostgreSQL schema changes are additive/idempotent and run during API startup.
- Telegram payment state is confirmed only from the signed webhook update; browser invoice callbacks are not treated as proof of payment.
- GitHub Actions Build check runs syntax checks and the frontend production build. It does not execute full integration tests.
- Scheduled reminders are dispatched by GitHub Actions and an in-process fallback. Delivery failures are retried.
