# LUNORA — unified product release readiness
Date: 19 December 2026

## Included in this consolidated release
- Server-backed reading favorites with a dedicated personal collection screen.
- Private MY PEOPLE profiles synchronized to the authenticated Telegram account, with a one-time migration from existing local browser storage and a local fallback when the API is unavailable.
- Validation and ownership checks for synchronized profile data.
- Per-user in-memory request limits for city geocoding, Stars invoice creation, and Telegram Story image uploads.
- Automated unit coverage for profile validation and request-limit windows, in addition to the existing mood journal tests.
- Additive PostgreSQL migrations only: existing profiles and readings are preserved.

## Deployment behavior
- The database schema is updated by the existing startup migration in initializeDatabase(); no manual SQL is required.
- Existing MY PEOPLE local data is uploaded only when the authenticated account has no server copy. If the server already has profiles, that account copy becomes the source of truth and refreshes the local cache.
- If synchronization is unavailable, edits remain in local storage and the UI indicates that the cloud copy is not current.
- Rate limits are process-local and reset when the API process restarts or is redeployed. They are abuse-friction controls, not a distributed quota system.

## Launch-quality UX and product improvements
- Searchable Tarot encyclopedia covering the 22 Major and 56 Minor Arcana, with suit/arcana filters, concise card meaning and a reflection prompt.
- Profile/settings screen for editing the account display name and birth date, managing reminder time and enablement, and viewing current credits and MYSTIC PLUS status.
- MYSTIC PLUS auto-renewal can now be cancelled from the Mini App. The backend calls Telegram Bot API editUserStarSubscription using the original subscription charge identifier, records the auto-renewal state, and keeps access available until the already-paid expiry date.
- Additive database fields: subscriptions.auto_renew and subscriptions.auto_renew_disabled_at.
- Rate-limited authenticated cancellation endpoint: POST /api/subscription/cancel.
- Unit tests cover Tarot library metadata/search/filtering and active/expired/cancelled subscription states.
- Competitor review and remaining product priorities: docs/COMPETITIVE_PRODUCT_AUDIT_2026-12-19.md.

## Still required before public launch
A green CI run proves syntax checks, unit tests, and frontend production compilation; it does not prove live Telegram payment/webhook behavior, production database migration execution, cross-device sync in the deployed Mini App, Telegram Story delivery, or Android/iOS rendering. Those need the final deployed smoke-test pass.
- MYSTIC PLUS auto-renewal cancellation is implemented in this release; refund handling and the customer-facing refund policy still require a documented operational process.
- Story PNG URLs remain process-memory-backed and can be invalidated by an API restart before their TTL expires.
- The natal chart form/result is still session-scoped; the paid entitlement itself is persistent.
