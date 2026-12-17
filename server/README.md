# LUNORA API

Minimal Node.js API foundation for Telegram Mini App authentication.

## Render Web Service

- Root directory: leave blank (repository root)
- Runtime: Node
- Build command: `npm install`
- Start command: `npm start`

Environment variables:
- `BOT_TOKEN`: token from @BotFather (server only; never expose as VITE_ variable)
- `FRONTEND_ORIGIN`: `https://lunora-xo8q.onrender.com`

## Endpoints

- `GET /api/health`: service health check.
- `POST /api/session/telegram`: validates Telegram Web App initData signature and auth_date, then returns a minimal user profile.

The endpoint does not yet persist users. PostgreSQL, readings, Stars payments, subscriptions and referral rewards are not implemented by this foundation.
