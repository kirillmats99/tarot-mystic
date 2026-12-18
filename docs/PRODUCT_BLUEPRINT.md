# TAROT MYSTIC — commercial product blueprint

## Product promise
A mobile-first Telegram Mini App for reflective tarot readings. Interpretations are symbolic prompts for self-reflection, not guaranteed predictions, financial advice, medical advice, or a substitute for professional support.

## Approved catalogue and price hypotheses
All prices are in Telegram Stars (XTR). These are the approved launch hypotheses and should be tested against conversion, refund rate, repeat purchase rate, and contribution margin.

### Individual readings
- Standard reading: 50 Stars.
- Deep reading: 99 Stars — expanded card meanings, relationships between positions, more detailed overall synthesis, and practical reflection prompts.
- Premium reading: 149 Stars — the deepest interpretation tier, a longer synthesis, personalized follow-up prompts, and an expanded archive entry.
- Free daily card: one per user per calendar day. Short interpretation; no paid credit required.

### Themed products
- Couple compatibility: 149 Stars.
- Monthly outlook: 199 Stars.
- Path of Destiny: 249 Stars.

### Reading bundles
- 3 readings: 135 Stars.
- 5 readings: 200 Stars.
- 10 readings: 350 Stars.

### MYSTIC PLUS
- Proposed price: 299 Stars per month.
- 5 reading credits per billing period.
- Expanded interpretations, exclusive spreads, extended archive, and premium visual themes.
- Telegram Bot API supports recurring bot subscriptions in Stars using an XTR invoice with `subscription_period=2592000` (30 days). Implement only after checking the current Bot API limit, cancellation flow, recurring terms URL, and renewal updates; provide a clear cancellation path and entitlement expiry handling.

## Referral rules (approved)
- Each referred user can generate at most one reward for their inviter.
- Reward is created only after the referred user's first successful paid reading purchase.
- Reward: one free reading credit, usable on any spread including Celtic Cross.
- No reward for unpaid referrals, self-referrals, duplicate attribution, or later purchases by the same referred user.
- Attribute the inviter once, at the first valid bot/Mini App start carrying the referral payload.
- Store immutable attribution and an auditable reward ledger.
- Grant rewards only from a server-verified successful Telegram Stars payment update; make processing idempotent by Telegram payment/charge identifier.

## Current frontend status
The frontend prototype now includes:
- A commercial catalogue page for themed readings, bundles, and MYSTIC PLUS.
- Three selectable interpretation tiers on the reading setup screen.
- A free daily-card entry point with a local-device once-per-day guard.
- Existing spread selection, card reveal, interpretations, local history, and referral explanation.
- All purchase actions remain demo-only until the backend and Telegram bot are connected. The three reading tiers currently display the same prototype interpretation; do not charge users for tier differences until the corresponding service is implemented.
- Daily-card limits are enforced server-side per user's local calendar date; localStorage is only a client-side convenience cache.

## Backend architecture
Recommended production stack:
- Node.js + TypeScript + Fastify (or Express).
- PostgreSQL for users, readings, payments, credits, referrals, and subscription periods.
- Telegram Bot API for invoices and payment updates.
- Telegram Mini App initData validation on every authenticated API session.
- A queue/worker for AI interpretation generation and retryable background tasks.
- An AI provider behind a server-side adapter; API keys must never be shipped to the browser.
- Hosting with HTTPS, managed PostgreSQL, backups, logs, and error monitoring.

## Core data model
- users: id, telegram_user_id (unique), created_at, locale, referral_code (unique).
- referral_attributions: referred_user_id (unique), inviter_user_id, referral_code, created_at, status.
- payments: id, user_id, telegram_payment_charge_id (unique), provider_payment_charge_id, invoice_payload (unique), currency, total_amount, status, paid_at, raw_update.
- credit_ledger: id, user_id, source_type, source_id, delta, created_at. Unique constraint on source_type + source_id + user_id to prevent duplicate grants/spends.
- products: id, code, title, product_type, price_stars, active, config_json.
- readings: id, user_id, product_id, spread_code, tier, question, cards_json, interpretation_json, status, created_at.
- subscriptions: id, user_id, product_code, status, current_period_start, current_period_end, telegram_charge_id, renewal_mode.
- daily_card_claims: user_id, claim_date, reading_id; unique(user_id, claim_date).
- referral_rewards: id, inviter_user_id, referred_user_id (unique), payment_id (unique), credit_ledger_id, created_at.

## Suggested API surface
- POST /api/session/telegram — validate Telegram WebApp initData and issue a short-lived session.
- GET /api/me — profile, credits, daily-card availability, referral stats.
- GET /api/catalog — active products and current prices.
- POST /api/payments/invoice — create a Telegram Stars invoice for a catalog product.
- POST /api/telegram/webhook — validate and process Telegram payment updates.
- POST /api/readings — create a reading only after a verified payment or valid credit reservation.
- GET /api/readings and GET /api/readings/:id — server-backed archive.
- POST /api/daily-card/claim — atomically enforce one claim per user per day.
- POST /api/referrals/attribute — accept referral payload only during first valid user registration/start.
- GET /api/referrals/me — referral link, invited count, first-purchase count, available credits.
- POST /api/subscriptions/checkout — create an XTR recurring invoice with a 30-day `subscription_period` and published recurring terms.
- POST /api/subscriptions/cancel — stop future renewals while preserving access through the paid period.

## Payment and credit invariants
1. The browser never decides whether a payment succeeded.
2. An invoice is created server-side with a signed/opaque payload tied to user + product + order.
3. Only a verified Telegram successful-payment update marks an order paid.
4. Verify expected currency (XTR), amount, payload, user, and charge identifier.
5. Process each payment update idempotently; duplicate webhook deliveries must not create duplicate readings or rewards.
6. Reserve/spend credits in a database transaction; never trust a client-supplied credit balance.
7. For referrals, issue the inviter's one credit in the same transaction that records the referred user's first qualifying successful purchase.
8. Refunds/chargebacks require a compensating ledger entry and a clear policy for already-spent reward credits.

## Security and abuse controls
- Validate Telegram initData signature and auth_date on the server; reject stale or invalid data.
- Never accept a Telegram user ID as authoritative from a plain client request.
- Enforce one inviter per referred account and immutable first-touch attribution.
- Reject self-referrals and duplicate payment/reward processing.
- Rate-limit session, invoice, and reading endpoints.
- Keep bot token, database credentials, AI keys, and webhook secrets in deployment environment variables.
- Log payment state transitions without exposing secrets or unnecessary personal data.

## Launch sequence
1. Complete frontend catalogue and product descriptions.
2. Create the Telegram bot and configure Mini App URL/domain.
3. Implement backend, PostgreSQL migrations, initData auth, and persistent archive.
4. Implement Stars invoices, webhook verification, refunds, and credit ledger.
5. Implement referral attribution and reward grants.
6. Implement AI interpretation tiers and usage/cost limits.
7. Implement Telegram Stars recurring subscription invoices (`subscription_period=2592000`), renewal-state reconciliation, terms disclosure, and cancellation.
8. Add admin/support tools, analytics, privacy policy, terms, and production monitoring.
9. Test payments, duplicate webhook delivery, refunds, referral abuse, daily limits, and mobile Telegram clients before public launch.

## Required deployment secrets (names are examples)
- TELEGRAM_BOT_TOKEN
- TELEGRAM_WEBHOOK_SECRET
- TELEGRAM_MINI_APP_URL
- DATABASE_URL
- SESSION_SIGNING_SECRET
- AI_PROVIDER_API_KEY
- PUBLIC_APP_URL

Do not commit real secrets to Git.
