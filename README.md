# LUNORA

LUNORA is a Telegram Mini App for symbolic Tarot readings and astrology tools.

## Production stack

- React 18 + Vite frontend.
- Node.js HTTP API.
- PostgreSQL persistence through pg.
- Telegram Mini Apps authentication using signed initData.
- Telegram Stars invoices and server-verified payment webhooks.
- Render hosting for frontend, API, and PostgreSQL.
- GitHub Actions for build checks and scheduled reminder dispatch.

## Current product areas

- Rider–Waite Tarot with built-in spreads, personal custom spreads (2–10 positions, up to 20 saved per user), and Standard / Deep / Premium interpretation tiers.
- Tarot Academy for all 78 cards, searchable study, learned-card tracking, and quiz practice with account-synced progress.
- Free daily card with server-side once-per-local-day protection.
- Reading history, journal notes, recurring-card insights.
- Telegram Stars reading credits and bundles.
- MYSTIC PLUS recurring subscription.
- Fortune Wheel, streak rewards, and referral rewards.
- Personalized daily Telegram reminders.
- Natal charts, planetary transits, and paid natal report.
- Compatibility reports with permanent paid access.
- Moon Calendar and account-synced MY PEOPLE profiles.
- Private saved-reading collections with server-backed favorites.
- Mood Journal with on-device 30-day insights.
- Tarot Academy and account-synced custom spreads.
- Telegram Story share cards stored in PostgreSQL with a 15-minute temporary URL lifetime.

## Local development

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
```

API service:

```bash
npm start
```

## Important source-of-truth files

- server/payments.js — product registry, Stars prices, invoices, payment confirmation, subscriptions, and credits.
- server/index.js — HTTP API, Telegram authentication, webhook, and reminder dispatch.
- server/db.js — PostgreSQL schema and additive migrations.
- src/main.jsx — primary Mini App flow and Tarot reading checkout.
- docs/PRODUCT_BLUEPRINT.md — original product direction; some launch hypotheses have been superseded by the live implementation.

## Required backend environment

- BOT_TOKEN
- DATABASE_URL
- TELEGRAM_WEBHOOK_SECRET
- ADMIN_TELEGRAM_ID
- REMINDER_CRON_SECRET
- FRONTEND_ORIGIN
- API_PUBLIC_ORIGIN

Never expose secrets through frontend variables or commit them to the repository.

## Verification

The GitHub Build check validates server JavaScript syntax, unit tests, and the Vite production bundle. Per-user in-memory limits protect city search, invoice creation, and Story uploads; these limits reset when the API process restarts. It is not a substitute for end-to-end testing inside Telegram. Payment flows, webhook delivery, reminder delivery, database migrations, and Telegram Story sharing must also be tested in the deployed environment.

## Data and product limitations

- MY PEOPLE profiles are stored in the user's private Telegram account and cached locally on the device. Existing local profiles are migrated to the account on first successful sync.
- Natal chart data is stored in PostgreSQL only after user consent; users can remove the saved chart from settings.
- Moon phase/calendar guidance is approximate and labeled as such.
- Tarot and astrology content is symbolic and should not be presented as scientific or guaranteed prediction.
- Telegram Story image URLs are temporary (15 minutes); image bytes are stored in PostgreSQL so API restarts do not invalidate an unexpired URL.
- Tarot Academy progress and custom spreads are account-synced; custom spreads are limited to 20 per user.

## Localization

LUNORA locale selection and the current translation rollout are documented in [`docs/LOCALIZATION_ROLLOUT.md`](docs/LOCALIZATION_ROLLOUT.md). The first implementation adds automatic Telegram/browser language detection, manual language selection, and Russian/English/Spanish/Brazilian Portuguese translations for profile settings. Other planned locales currently fall back to English; full product localization is still in progress.
