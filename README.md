# SikaBook (Tradebook frontend)

Offline-first PWA for market traders: stock, sales and customer credit.

The backend lives in a separate repository: [tradebook-server](https://github.com/Ebene-zer/tradebook-server).

## Tech stack

- React 19, TypeScript, Vite
- React Router, Tailwind CSS, shadcn/ui
- Talks to tradebook-server over REST (`src/lib/api.ts`)

## Run locally

1. Start the backend (see the tradebook-server README). It runs at `http://localhost:4000`.
2. Start the frontend:

```bash
cp .env.example .env   # set VITE_API_URL if the backend is elsewhere
npm install
npm run dev
```

Open `http://localhost:5173`. Create a shop under **New Shop Setup**, or sign in with phone number + 4-digit PIN.

The backend must allow the frontend's address in `CORS_ORIGIN` (default `http://localhost:5173`).

## How offline works

- Every change (sale, stock update, payment, new customer…) is saved on the phone first and shown immediately.
- Changes are queued in an outbox (`src/lib/outbox.ts`) and sent to the server in order, as soon as there is a connection, every minute, or when **Sync** is tapped.
- Each record has an id created on the phone, and the server ignores repeats, so retries never create duplicates.
- The header shows how many changes are still pending. If the server rejects a change (for example, not enough stock), the trader sees a message and the change is kept, not silently dropped.
- Signing in needs a connection the first time; after that the app works offline.

## Project structure

```
src/
  lib/api.ts          backend client (VITE_API_URL, auth token)
  lib/outbox.ts       offline queue + sync
  lib/mappers.ts      server data → UI shapes, phone helpers
  context/            TradeBookContext: app state, offline-first actions
  pages/              screens
  components/         layout + shadcn/ui components
```
