# LUNORA reminder quality checks

The reminder message builder lives in `server/reminders.js` so its date and personalization rules can be tested without starting the API server or contacting Telegram.

Covered behavior:
- Local calendar date is calculated using the recipient's IANA timezone.
- Invalid legacy timezone values fall back to UTC instead of crashing message generation.
- Birthday messages use the stored calendar date and take priority over the regular daily message.
- Zodiac symbols match the actual sign; when the sign is absent but a birth date exists, the sign is derived from that date.
- Daily content is deterministic for the same local date and varies by zodiac sign.

These are unit tests for message generation. They do not replace deployed Telegram delivery, PostgreSQL, or timezone scheduling smoke tests.
