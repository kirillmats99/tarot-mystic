# LUNORA — competitive product review
Date: 19 December 2026

This is a product-positioning review based on public product descriptions. It is not a claim about private competitor metrics or internal product quality.

## Competitor patterns worth learning from

### Labyrinthos — Tarot learning depth
Public product materials highlight the complete 78-card library, card meanings, short-form lessons and quizzes, custom spreads, reading journal with notes, and recurring-card/suit patterns.
- https://labyrinthos.co/pages/app
- https://app.labyrinthos.co/home

**Lesson for LUNORA:** a beginner should be able to understand a card without first buying a reading. The 78-card searchable library closes this basic discovery gap. LUNORA already has a personal archive, favorites, journal notes and recurring-card insights.

### Co–Star — daily personalization and social astrology
Public listings highlight natal charts, personalized daily horoscopes, push notifications and chart compatibility with friends.
- https://play.google.com/store/apps/details?id=com.costarastrology

**Lesson for LUNORA:** connect daily content, chart information, relationships and reminders into one coherent routine. LUNORA already has natal charts, transits, compatibility, MY PEOPLE and Telegram reminders.

### The Pattern — cycles and relationship context
Public listings emphasize personal patterns derived from birth data, current life cycles/transits, bonds, friendship and relationship dynamics.
- https://play.google.com/store/apps/details?id=com.thepattern.app

**Lesson for LUNORA:** give people ways to revisit themes and relationships over time. LUNORA's timeline, reading history, journal and compatibility provide a foundation; future insight quality should deepen from verified user history rather than generic daily text.

## LUNORA strengths today
- A combined Tarot + Astrology + Compatibility product in Telegram.
- Rider–Waite 78-card deck and multiple spreads, including Celtic Cross.
- Standard, Deep and Premium symbolic interpretation tiers.
- Natal chart, transits, compatibility and saved MY PEOPLE profiles.
- Personal archive, notes, favorites, mood journal and cosmic timeline.
- Daily card, lunar calendar, streaks, quests, referrals and reminders.
- Telegram Stars checkout and MYSTIC PLUS recurring subscription.

## Changes in this launch-quality release
- Added a searchable, filterable encyclopedia for all 78 Tarot cards, with a clear base meaning and a reflection prompt.
- Added a dedicated profile/settings screen to edit name and date of birth, manage reminder time and enablement, inspect balance/subscription state, and explain data handling.
- Added a real MYSTIC PLUS auto-renewal cancellation path through Telegram's documented editUserStarSubscription Bot API method. Cancelling renewal does not revoke the already-paid period.
- Added tests for card-library metadata/search/filtering and subscription expiry/cancellation status.

## Remaining release gates (not solved by a green build)
- Run the final deployed smoke tests against Render, PostgreSQL and Telegram on Android and iOS.
- Verify first purchase, automatic renewal and cancellation using a controlled test subscription/account.
- Define and publish complete Terms, Privacy Policy, support contact and refund handling before public promotion.
- Decide whether to add full bilingual UI and custom Tarot spreads as post-launch priorities.
- Move temporary Telegram Story media away from process memory before depending on it for high-volume sharing.
- Consider a persistent natal-chart profile if users need the calculated chart to survive app restarts.
- Expand integration tests for webhook idempotency, payment edge cases, database migrations, reminders and subscription lifecycle.

## Product principle
LUNORA should compete through a calm, coherent personal space that combines Tarot learning, personal astrology and relationship context — not by copying competitor language or adding more cards to the home screen. Interpretations must remain clearly symbolic and must never promise outcomes.
