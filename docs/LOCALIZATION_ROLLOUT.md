# LUNORA localization rollout

## Locale selection
- Manual preference stored in browser localStorage under `lunora-locale`.
- First visit: Telegram WebApp `initDataUnsafe.user.language_code`, then browser language preferences.
- No IP, GPS, or geolocation lookup is used.
- Unsupported languages fall back to English for translated strings.
- Arabic sets the document direction to RTL; full RTL layout QA remains required.

## Planned locale catalogue
`ru`, `en`, `es`, `pt-BR`, `de`, `fr`, `it`, `ja`, `ko`, `tr`, `ar`, `id`.

## Current implementation scope
This PR introduces the locale registry, normalization, automatic detection, persistent manual selection, document language/direction metadata, and translated profile/settings copy for Russian, English, Spanish, and Brazilian Portuguese.

The other eight locale choices currently use English fallback. The rest of the product (home, onboarding, Tarot interpretations, astrology, Academy, generated reports, notifications, and payment copy) is not yet fully translated by this PR. Do not market the app as fully localized in all 12 languages until those sections and server-generated content have been translated and reviewed by native speakers.

## Next localization work
1. Translate all user-facing frontend modules and onboarding into the first-wave locales.
2. Add server-side locale preference persistence to the authenticated user profile.
3. Localize generated Tarot/astrology interpretation prompts and templates, Telegram notifications, and transactional messages.
4. Review pricing, dates, number formatting, legal copy, and culturally sensitive Tarot terminology with native speakers.
5. Complete RTL layout testing before enabling Arabic beyond preview.
6. Add full translation coverage tests that fail when a visible key is missing.
