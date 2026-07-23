# MissionHQ

A small internal tool for a 4-person AI delivery team. Takes client problems, scopes them into priced "missions," builds them, and handles payouts via Stripe Connect.

## Structure

```
missionHQ/
├── frontend/     Vite + React app (client intake, client mission view, team dashboard)
├── backend/      FastAPI app (missions, leads, engineers, Stripe Connect payments)
└── docker-compose.yml
```

## Quick start

### Backend

```bash
cd backend
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # add your Stripe test keys
uvicorn app.main:app --reload
```

API docs at `http://localhost:8000/docs`.

### Frontend

```bash
cd frontend
npm install
cp .env.example .env.local   # optional — defaults to http://localhost:8000
npm run dev
```

Opens at `http://localhost:5173`.

### Routes

| Path | Page |
|------|------|
| `/` | Client intake — submit a problem |
| `/mission/:id` | Client mission view — track and approve |
| `/dashboard` | Team dashboard — manage missions and leads |

The dashboard is gated by a shared password (default: `missionhq`, override with `VITE_DASHBOARD_PASSWORD`).

### Docker

```bash
docker compose up
```

## Payment flow

1. Client pays the full mission budget via Stripe Checkout — money lands on the platform's Stripe balance
2. Funds stay there through Building and Client Review
3. On acceptance, a Stripe Transfer fires to the engineer's connected account (minus platform fee)
4. Engineers onboard via Stripe Express

Nothing works end-to-end without a real Stripe test-mode account and API keys in `backend/.env`.

## Assumptions

- Engineers are pre-registered in the system (no self-serve signup yet)
- A single shared password protects `/dashboard` — no per-user auth
- SQLite for local dev — swap to Postgres for production
- The prototype's hardcoded engineer list is used in the dashboard UI; the backend uses real engineer records

## What's next

- Alembic migrations for the database
- Per-user authentication
- Refunds / dispute handling
- Mission log entries persisted in the backend
