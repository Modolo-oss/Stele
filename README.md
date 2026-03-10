# STELE — Immutable Human Witness Protocol

A decentralized journalism platform where only biometrically verified humans can inscribe truth onto the permanent record. Built on **World ID**, **Storacha** (IPFS/Filecoin), and **UCAN**.

Atomic binding: one pixel changed → proof invalid.

---

## Architecture

| Layer | Technology |
|-------|------------|
| **Who** | World ID (Orb verification, sybil-resistant) |
| **What** | SHA-256 content hashing (signal-bound proof) |
| **Where** | Storacha / IPFS / Filecoin (immutable storage) |
| **Auth** | UCAN delegations |

---

## Tech Stack

- **Frontend**: React 18, Vite 6, Tailwind CSS, TanStack Query
- **Backend**: Express, Node.js 18+
- **Identity**: World ID 4.0 (IDKit)
- **Storage**: Storacha (w3up) → IPFS / Filecoin
- **Database**: SQLite (better-sqlite3)

---

## Prerequisites

- **Node.js** 18+
- **World ID** app ([Developer Portal](https://developer.world.org/))
- **Storacha** account ([docs](https://docs.storacha.network/))

---

## Quick Start

### 1. Clone and install

```bash
git clone https://github.com/YOUR_USERNAME/stele.git
cd stele
npm install
cd server && npm install && cd ..
```

### 2. Environment setup

Copy the example env and fill in your values:

```bash
cp .env.example .env.local
cp .env.example server/.env
# Edit both files with your credentials
```

#### World ID

1. Create an app at [developer.world.org](https://developer.world.org/)
2. Get `app_id`, `rp_id`, `signing_key`

#### Storacha

```bash
npm install -g @storacha/cli
storacha login <your@email.com>
storacha space create
storacha key create              # → STORACHA_KEY
storacha delegation create <did> --base64  # → STORACHA_PROOF
```

### 3. Run

```bash
npm run dev:all
```

- **Frontend**: http://localhost:8080
- **API**: http://localhost:3001 (proxied via `/api`)

---

## Environment Variables

### Root (`.env.local`)

| Variable | Description |
|----------|-------------|
| `VITE_WORLD_ID_APP_ID` | World ID app ID (from Developer Portal) |
| `VITE_WORLD_ID_RP_ID` | World ID relying party ID |
| `VITE_WORLD_ID_ACTION` | Action name (e.g. `inscribe-news`) |
| `VITE_WORLD_ID_ENV` | `staging` (Simulator) or `production` (World App) |

### Server (`server/.env`)

| Variable | Description |
|----------|-------------|
| `WORLD_ID_RP_ID` | Same as frontend |
| `WORLD_ID_ACTION` | Same as frontend |
| `RP_SIGNING_KEY` | Signing key (never expose to client) |
| `STORACHA_KEY` | Storacha delegation key |
| `STORACHA_PROOF` | Storacha delegation proof (base64) |
| `PORT` | Server port (default: 3001) |

---

## User Flow

1. **Inscribe** — Upload evidence → compute hash → verify with World ID (signal = hash) → upload to Storacha → register in feed
2. **Audit** — Browse feed → Inspect → fetch from IPFS → verify hash → see "TRUE HUMAN WITNESS"
3. **Vouch** — (Requires World ID) Add stake of trust to an inscription

---

## Production

### Build and run

```bash
npm run start
```

Or manually:

```bash
npm run build
cd server && npm run build && npm run start
```

The server serves the frontend from `dist/` on the same port.

### Production configuration

| Variable | Description |
|----------|-------------|
| `ALLOWED_ORIGIN` | CORS: comma-separated origins (e.g. `https://stele.example.com`). Empty = allow all |
| `NODE_ENV` | Set to `production` |
| `.env.production` | Set `VITE_WORLD_ID_APP_ID`, `VITE_WORLD_ID_RP_ID`, `VITE_WORLD_ID_ACTION` before build |

- **Rate limiting**: 100 requests / 15 min per IP on `/api`
- **Secrets**: Never commit `.env` or `server/.env` (already in `.gitignore`)

### Docker

```bash
# Build
docker build -t stele .

# Run (pass env via --env-file or -e)
docker run -p 3001:3001 --env-file server/.env stele
```

For production builds with custom env:

```bash
docker build -t stele \
  --build-arg VITE_WORLD_ID_APP_ID=app_xxx \
  --build-arg VITE_WORLD_ID_RP_ID=rp_xxx \
  --build-arg VITE_WORLD_ID_ACTION=inscribe-news .
```

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Frontend dev server (Vite) |
| `npm run dev:server` | Backend dev server |
| `npm run dev:all` | Both frontend and backend |
| `npm run build` | Build frontend |
| `npm run start` | Build and run production server |
| `npm run lint` | Run ESLint |
| `npm run test` | Run Vitest |

---

## World ID Testing

- Use **Simulator** for development: set `VITE_WORLD_ID_ENV=staging`
- Click Verify → copy QR → open [simulator.worldcoin.org](https://simulator.worldcoin.org) → paste → complete verification
- For production: set `VITE_WORLD_ID_ENV=production` and use the World App

---

## License

MIT
