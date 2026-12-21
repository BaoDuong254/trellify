# Trellify server

Express 5 REST API, Socket.io realtime server and BullMQ worker for Trellify, on MongoDB (native driver) and Redis. Production runs it on Kubernetes at `https://trellify-api.duonggiabao.com`; see [`infra/README.md`](../../infra/README.md).

## Processes

One codebase, two entrypoints, built into the same image:

| Process | Entrypoint      | Does                                                                     |
| ------- | --------------- | ------------------------------------------------------------------------ |
| API     | `src/index.ts`  | REST API under `/api/v1`, Socket.io, Prometheus metrics on a second port |
| Worker  | `src/worker.ts` | Consumes the BullMQ queues; `/healthz` on `WORKER_HEALTH_PORT`           |

The API only enqueues jobs. Without a running worker, invitation emails, due-date reminders and the unverified-account cleanup never happen.

## Running

From the repo root (`be` is an alias for `pnpm --filter=server`):

```bash
cp apps/server/.env.example apps/server/.env   # fill in MongoDB, Redis, Brevo, Cloudinary, JWT
pnpm pkg:build                                 # @workspace/shared resolves to its dist/
pnpm be start:dev                              # API on :3000 (nodemon + tsx)
pnpm be start:worker:dev                       # worker, metrics on :9465
pnpm be start:debug                            # API with --inspect=9229
```

`pnpm start:dev` at the root starts the API, the worker and the client together.

| Script                             | What it does                                            |
| ---------------------------------- | ------------------------------------------------------- |
| `apps:build`                       | `tsc` + `tsc-alias` into `dist/` (specs are excluded)   |
| `start:prod` / `start:worker:prod` | Run `dist/index` / `dist/worker`                        |
| `test`                             | Every Vitest project with coverage (needs Docker)       |
| `test:unit`                        | Unit tests only, no Docker                              |
| `test:integration`                 | Supertest against real MongoDB 8 and Redis 8 containers |
| `lint`, `typecheck`, `format`      | ESLint, `tsc --noEmit`, Prettier check                  |

## Environment

`src/config/environment.ts` validates every variable with Zod at startup and throws on the first missing or invalid one. [`.env.example`](.env.example) lists them all with their defaults:

| Group          | Variables                                                                                                             |
| -------------- | --------------------------------------------------------------------------------------------------------------------- |
| App            | `PORT`, `NODE_ENV`, `CLIENT_URL`, `METRICS_PORT`, `WORKER_HEALTH_PORT`                                                |
| Data           | `MONGODB_URI`, `DATABASE_NAME`, `REDIS_URL`, `REDIS_COMMAND_TIMEOUT_MS`                                               |
| Auth           | `ACCESS_TOKEN_*`, `REFRESH_TOKEN_*`, `COOKIE_MAX_AGE`, `TURNSTILE_SECRET_KEY`                                         |
| Services       | `BREVO_API_KEY`, `ADMIN_EMAIL_*`, `CLOUDINARY_*`                                                                      |
| Queues         | `QUEUE_PREFIX`, `WORKER_CONCURRENCY`                                                                                  |
| Cache / guards | `CACHE_ENABLED`, `CACHE_COMMAND_TIMEOUT_MS`, `BOARD_*_TTL_SECONDS`, `BLOOM_FILTER_ENABLED`, `*_RATE_LIMIT_PER_MINUTE` |

With `NODE_ENV=test` the `.env` file is skipped entirely, so tests can never reach real services. In production the values come from `infra/apps/trellify/base/config-server.env` and SealedSecrets; a new variable must be added there too.

## Layout

```text
src/
├── index.ts, worker.ts, app.ts   entrypoints; app.ts builds the Express app without listening
├── config/                       env, Mongo connection, CORS, INDEX_PLAN, bloom filter descriptors
├── routes/v1/                    boards, columns, cards, users, invitations, system, diagnostics
├── validations/                  Zod middleware using @workspace/shared schemas
├── controllers/                  thin HTTP handlers
├── services/                     business logic, throws ApiError
├── models/                       MongoDB access, Zod-validated writes, soft delete (_destroy)
├── middlewares/                  auth, rate limit, Turnstile, uploads (multer), metrics, error handling
├── providers/                    Brevo, Cloudinary, JWT, Redis, cache, bloom filter, Sentry, metrics
├── sockets/                      Socket.io server, auth, Redis adapter, board/ realtime domain
├── queues/                       BullMQ: email/ (invitations, due reminders), user/ (cleanup)
└── utils/
test/integration/                 api/, providers/, utils/ + Testcontainers setup
scripts/seed-loadtest.ts          seed data for the k6 load tests
```

Requests flow **route → validation → controller → service → model**. REST writes broadcast a fresh board snapshot to the board's Socket.io room after responding.

## How it fits together

- **Auth**: JWT access and refresh tokens in httpOnly cookies. An expired access token returns `410`, which the client answers with one refresh; `401` means log out. Register, login and forgot-password are protected by Cloudflare Turnstile.
- **Realtime**: Socket.io with `@socket.io/redis-adapter`, so broadcasts reach viewers connected to any of the 3-6 replicas. A Redis viewer registry skips the snapshot when nobody else is watching the board.
- **Read-through cache**: board snapshots and board membership are cached in Redis with request coalescing across replicas and negative caching. Every Redis failure falls back to MongoDB.
- **Bloom filters**: RedisBloom filters for boards, columns and cards turn requests for ids that never existed into a 404 without a database read. They fail open.
- **Rate limits**: per-user write and invite buckets and a per-email login bucket in Redis, fail-open. The Ingress adds a per-IP limit in front.
- **Observability**: Prometheus metrics (`METRICS_PORT`, 9464) on both processes, Sentry for errors.

The rules behind these (what must never be cached, why bloom keys have no TTL, why a broadcast must never depend on local room membership) are in [`CLAUDE.md`](CLAUDE.md). Read it before changing the cache, sockets, bloom filters or Redis client.

## Testing

- Unit tests sit next to the code as `*.spec.ts`.
- Integration tests in `test/integration/` start throwaway `mongo:8.0` and `redis:8-alpine` containers, mock Brevo, Cloudinary and Turnstile, and empty both stores before each test. The cache, bloom filter and rate limiter are always tested against real Redis.
- The Postman collection in [`postman/`](../../postman) covers the API by hand; k6 load tests are in [`k6/`](../../k6/README.md).

## Docker

`Dockerfile` has three stages: `builder`, `dev` (used by Tilt on the kind dev cluster, runs `tsx watch`) and the final production stage, which is the default target. The same image runs as both the API and the worker in Kubernetes.
