# Framewise

A React + TypeScript app served by Vite, with a Fastify API backend, in a pnpm monorepo.

## Structure

```
framewise/
├─ apps/
│  ├─ web/       # Vite + React + TypeScript frontend
│  └─ server/    # Fastify + TypeScript API
└─ packages/
   └─ shared/    # Types shared between web and server (API contracts)
```

The Vite dev server (`:5173`) proxies `/api/*` to the Fastify server (`:3001`),
so the frontend and backend feel like one origin during development.

## Prerequisites

- Node `>=20` (see `.nvmrc` — pinned to 24)
- pnpm `10.x`

## Getting started

```bash
pnpm install
pnpm dev          # runs web + server together
```

- Web: http://localhost:5173
- API: http://localhost:3001/api/health

## Scripts

| Command           | What it does                                  |
| ----------------- | --------------------------------------------- |
| `pnpm dev`        | Run web and server in parallel (watch mode)   |
| `pnpm build`      | Build every package                           |
| `pnpm start`      | Run the built Fastify server                  |
| `pnpm typecheck`  | Type-check every package                      |

### Per-app

```bash
pnpm --filter @framewise/web dev
pnpm --filter @framewise/server dev
```

## API

| Method | Path          | Description        |
| ------ | ------------- | ------------------ |
| GET    | `/api/health` | Health check       |
| GET    | `/api/frames` | List frames        |
| POST   | `/api/frames` | Create a frame     |

Request/response types live in `packages/shared` and are imported by both sides.
