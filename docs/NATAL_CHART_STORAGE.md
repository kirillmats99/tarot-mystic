# LUNORA natal chart storage

## User control
A natal chart is not stored automatically. After calculating a chart, the user must explicitly choose **Save chart**. The latest saved chart is restored when the same Telegram account opens the natal chart screen again.

The chart is private to the authenticated Telegram account. API reads, writes and deletes verify signed Telegram Mini App initData; the database row is keyed by Telegram user ID. The user can delete the saved chart from the same screen.

## Stored fields
The saved JSON contains only the calculated chart needed to restore the result: birth date and optional time, selected birthplace and timezone, coordinates, planet positions, houses, aspects, ascendant and midheaven. Current transits and paid report access are not stored in this record; paid access continues to be checked against payment transactions.

## Technical safeguards
- One latest chart per Telegram account, stored in PostgreSQL JSONB.
- Additive startup migration; existing data is not rewritten.
- Strict field, date, time, coordinate and collection-size validation before writes.
- User-scoped SQL queries and Telegram initData verification on every operation.
- Per-account request limiting for load, save and delete operations.
- Deletion removes the account's natal chart row.

The chart is sensitive personal information. The explicit save action and delete control are intentional; do not silently enable automatic storage.
