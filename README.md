# Trading Signal Tracker

A full-stack application for tracking crypto trading signals against **live Binance prices**, with automated status resolution and ROI calculation.

- **Backend:** Node.js + Express, Prisma ORM
- **Database:** PostgreSQL
- **Frontend:** React (Vite) + Tailwind CSS + TanStack Query
- **Live data:** Binance public REST API

---

## Table of Contents

1. [Features](#features)
2. [Project Structure](#project-structure)
3. [Prerequisites](#prerequisites)
4. [Database Setup](#database-setup)
5. [Backend Setup](#backend-setup)
6. [Frontend Setup](#frontend-setup)
7. [Running Tests](#running-tests)
8. [API Documentation](#api-documentation)
9. [Architecture Explanation](#architecture-explanation)

---

## Features

- Create trading signals with direction-aware validation (`BUY` / `SELL`).
- A background poller fetches live Binance prices and **automatically resolves**
  signals to `TARGET_HIT`, `STOPLOSS_HIT`, or `EXPIRED`.
- Terminal statuses are immutable — an expired signal can never change again.
- ROI computed to 2 decimal places (live for open signals, realized on resolution).
- Dashboard auto-refreshes every 15 seconds.

---

## Project Structure

```
.
├── server/                      # Backend (Express + Prisma)
│   ├── prisma/schema.prisma     # Database schema (source of truth)
│   ├── src/
│   │   ├── config/              # Env loading + validation
│   │   ├── db/                  # Prisma client singleton
│   │   ├── modules/signals/     # routes · controller · service · validation · serializer
│   │   ├── services/
│   │   │   ├── binance/         # Binance client + in-memory price cache
│   │   │   └── evaluation/      # PURE status engine (unit-tested)
│   │   ├── jobs/                # Background price poller
│   │   ├── middleware/          # async-handler, validate, error-handler
│   │   ├── utils/               # roi, http-error
│   │   ├── app.js               # Express app factory
│   │   └── server.js            # Entry point (HTTP + poller)
│   └── tests/                   # Status engine unit tests
└── client/                      # Frontend (React + Vite + Tailwind)
    └── src/
        ├── api/                 # API client
        ├── hooks/               # TanStack Query hooks (15s refetch)
        ├── components/          # SignalForm, SignalTable, StatusBadge, Field
        ├── lib/                 # Display formatters
        └── pages/               # Dashboard
```

---

## Prerequisites

- **Node.js 18+** (uses the built-in `fetch` and `node:test`)
- **PostgreSQL 14+** running locally

---

## Database Setup

1. Make sure PostgreSQL is running locally.
2. Create a database:

   ```sql
   CREATE DATABASE trading_signals;
   ```

3. The schema is applied by Prisma migrations in the next step — no manual table
   creation needed.

---

## Backend Setup

```bash
cd server

# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
#   then edit .env and set DATABASE_URL to your local Postgres, e.g.
#   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/trading_signals?schema=public"

# 3. Create tables and generate the Prisma client
npx prisma migrate dev --name init

# 4. Start the server (HTTP API + background poller)
npm run dev
```

The API runs at **http://localhost:4000** and the poller begins evaluating
signals on the interval set by `POLL_INTERVAL_MS` (default 10s).

---

## Frontend Setup

```bash
cd client

# 1. Install dependencies
npm install

# 2. Configure environment (defaults to http://localhost:4000)
cp .env.example .env

# 3. Start the dev server
npm run dev
```

The dashboard runs at **http://localhost:5173**.

---

## Running Tests

The core business logic (the status engine) is covered by unit tests with no
database or network dependency:

```bash
cd server
npm test
```

---

## API Documentation

Base URL: `http://localhost:4000`

| Method | Endpoint                  | Description              |
| ------ | ------------------------- | ------------------------ |
| POST   | `/api/signals`            | Create a new signal      |
| GET    | `/api/signals`            | List all signals         |
| GET    | `/api/signals/:id`        | Get a single signal      |
| GET    | `/api/signals/:id/status` | Fetch current live status|
| DELETE | `/api/signals/:id`        | Delete a signal          |

### POST `/api/signals`

Request body:

```json
{
  "symbol": "BTCUSDT",
  "direction": "BUY",
  "entryPrice": 65000,
  "stopLoss": 63000,
  "targetPrice": 68000,
  "entryTime": "2026-06-02T12:00:00.000Z",
  "expiryTime": "2026-06-03T12:00:00.000Z"
}
```

**Validation rules** (return `400` with field-level `details`):

- `BUY`:  `stopLoss < entryPrice` and `targetPrice > entryPrice`
- `SELL`: `stopLoss > entryPrice` and `targetPrice < entryPrice`
- `expiryTime` must be after `entryTime`
- `entryTime` may be backdated up to 24h, but no older
- Unknown trading pairs (per Binance) are rejected

Example `400` response:

```json
{
  "error": "Validation failed",
  "details": [
    { "field": "stopLoss", "message": "For BUY, stopLoss must be less than entryPrice" }
  ]
}
```

Success (`201`) returns the created signal including live fields:

```json
{
  "id": "…",
  "symbol": "BTCUSDT",
  "direction": "BUY",
  "entryPrice": 65000,
  "stopLoss": 63000,
  "targetPrice": 68000,
  "entryTime": "2026-06-02T12:00:00.000Z",
  "expiryTime": "2026-06-03T12:00:00.000Z",
  "status": "OPEN",
  "realizedRoi": null,
  "currentPrice": 65120.5,
  "roi": 0.19,
  "timeRemainingMs": 86400000
}
```

### GET `/api/signals/:id/status`

```json
{
  "id": "…",
  "symbol": "BTCUSDT",
  "status": "OPEN",
  "currentPrice": 65120.5,
  "roi": 0.19,
  "timeRemainingMs": 86400000
}
```

---

## Architecture Explanation

### Layering (separation of concerns)

Dependencies point inward, toward pure business logic:

```
HTTP (routes) → controller → service → Prisma (DB)
                                  │
                                  └→ status-engine (pure domain)
```

- **Routes** map HTTP verbs to handlers and attach validation middleware.
- **Controllers** translate HTTP ⇄ service calls only — no business logic.
- **Services** own persistence and orchestration.
- **The status engine** is a **pure function** — `(signal, price, now) → resolution`
  — with no database, network, or clock of its own. This makes the most
  important logic trivially unit-testable and is the heart of the system.

### How live tracking works

A **background poller** (`jobs/signal-evaluator.job.js`) runs on an interval:

1. Loads all `OPEN` signals.
2. Fetches live prices for their distinct symbols in **one batched** Binance call.
3. Updates an in-memory **price cache**.
4. Runs the pure status engine on each signal and **persists transitions**.

Persistence uses a guarded `updateMany(where status = 'OPEN')`, so a terminal
status — especially `EXPIRED` — can never be overwritten, even under races. The
frontend simply reads persisted status plus the cached current price; it never
talks to Binance directly.

### Status resolution rules

For an `OPEN` signal at evaluation time:

1. **Expiry first** — if `now ≥ expiryTime`, the signal `EXPIRED`, regardless of
   price. (A tick observed after expiry must never resolve it.)
2. Otherwise, direction-aware price checks decide `TARGET_HIT` / `STOPLOSS_HIT`.
   Validation guarantees target and stop sit on opposite sides of entry, so only
   one can ever trigger.
3. Otherwise it stays `OPEN`.

`realizedRoi` is computed on resolution at the resolving price (target, stop, or
last price at expiry) and persisted. Open signals show live, unrealized ROI
computed from the cached price.

### Data types

Prices use `DECIMAL(20,8)` (Postgres `NUMERIC`) to avoid floating-point drift;
timestamps are `timestamptz` stored in UTC. `realized_roi` and `resolved_at` are
nullable — populated only once a signal resolves.

### Known scope decision

Because we track from live prices only, a backdated signal is evaluated from
creation forward; we do not retroactively replay past price movement. Resolving
historical signals accurately would require Binance kline (candlestick) history —
a deliberate enhancement left out of scope.
