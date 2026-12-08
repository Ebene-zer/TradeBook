# SikaBook (Tradebook frontend)

Offline-first PWA for market traders: stock, sales and customer credit.

The backend lives in a separate repository: [tradebook-server](https://github.com/Ebene-zer/tradebook-server).

## Test it on your computer

You need [Node.js 22](https://nodejs.org), [Docker Desktop](https://www.docker.com/products/docker-desktop) (open it first) and Git.

**1. Start the backend** in a terminal, and leave it running:

```bash
git clone https://github.com/Ebene-zer/tradebook-server.git
cd tradebook-server
cp .env.example .env
docker compose up -d db
npm install
npm run db:migrate
npm run dev
```

**2. Start the frontend** in a second terminal:

```bash
git clone https://github.com/Ebene-zer/TradeBook.git
cd TradeBook
cp .env.example .env
npm install
npm run dev
```

**3. Open http://localhost:5173**, tap **New Shop Setup**, and enter a shop name, any phone number (e.g. `024 123 4567`) and a 4-digit PIN.

**Try it:** add products, record a sale, add a customer on credit, record a payment. To test offline, open Chrome DevTools → Network → **Offline**, record a sale (it shows "1 Pending"), then go back online and it syncs.

**Problems?**

- Docker errors → make sure Docker Desktop is open.
- Can't sign in or nothing saves → check the backend terminal is still running.
- Port already in use → close other apps using port 4000, 5173 or 5433.

## Tech stack

- React 19, TypeScript, Vite
- React Router, Tailwind CSS, shadcn/ui
- Talks to tradebook-server over REST (`src/lib/api.ts`)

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
