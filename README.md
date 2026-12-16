# Trellify

[![Ask DeepWiki](https://deepwiki.com/badge.svg)](https://deepwiki.com/BaoDuong254/trellify)

A full-stack project management platform with real-time collaboration, drag-and-drop kanban workflows, and team workspace management. Built using React, Express.js, and MongoDB in a scalable monorepo architecture.

## 📋 Table of Contents

- [Trellify](#trellify)
  - [📋 Table of Contents](#-table-of-contents)
  - [✨ Features](#-features)
    - [Install pnpm](#install-pnpm)
  - [🚀 Project Installation](#-project-installation)
    - [1. Clone repository](#1-clone-repository)
    - [2. Install dependencies](#2-install-dependencies)
    - [3. Adding packages](#3-adding-packages)
    - [4. Environment Configuration](#4-environment-configuration)
  - [🏃‍♂️ Running the Project](#️-running-the-project)
    - [Development mode](#development-mode)
    - [Dev cluster (kind + Tilt)](#dev-cluster-kind--tilt)
    - [Production build](#production-build)
  - [🚀 Deployment](#-deployment)
    - [Cluster topology](#cluster-topology)
    - [Required GitHub secrets](#required-github-secrets)
    - [Cluster operations (Task)](#cluster-operations-task)
  - [🧪 Automated Testing](#-automated-testing)
    - [Test layers](#test-layers)
    - [Prerequisites](#prerequisites)
    - [Where tests live](#where-tests-live)
    - [Test isolation](#test-isolation)
    - [Tests in CI](#tests-in-ci)
  - [📮 Manual API Testing with Postman](#-manual-api-testing-with-postman)
    - [Setup](#setup)
  - [⚡ Performance Testing](#-performance-testing)
  - [🔦 Lighthouse Audits](#-lighthouse-audits)
    - [Scanning authenticated pages](#scanning-authenticated-pages)
    - [Why it does not run in GitHub Actions](#why-it-does-not-run-in-github-actions)
  - [🔄 Git Workflow](#-git-workflow)
    - [Commit Message Convention](#commit-message-convention)
    - [Hooks](#hooks)
    - [Branch Naming](#branch-naming)
    - [Standard Workflow](#standard-workflow)

## ✨ Features

- 📋 **Kanban Boards** - Create and manage multiple boards with customizable columns
- 🃏 **Card Management** - Drag-and-drop cards between columns with smooth animations
- 🏷️ **Card Details** - Labels, due dates with reminders, checklists with progress, and editable comments
- 🔍 **Board Filters** - Filter cards by keyword, label, member, or due status
- 🗄️ **Archive & Restore** - Archive cards and columns, then restore them to their original position
- 🕓 **Card History** - Per-card activity log of every change
- ⭐ **Starred & Recent Boards** - Quick access to favourite and recently opened boards
- 👥 **Team Collaboration** - Invite members to boards and assign cards to team members
- 💬 **Real-time Updates** - Socket.io for live synchronization across all users
- 🔐 **Authentication & Authorization** - JWT-based auth with secure user management
- 🔑 **Password Reset** - Email-based forgot-password and reset flow
- 🛡️ **Bot Protection** - Cloudflare Turnstile on register, login, and forgot-password
- 🖼️ **Avatar Uploads** - Cloudinary-backed profile image uploads
- ⚙️ **Background Jobs** - BullMQ worker for deferred tasks: unverified-account cleanup, invitation emails, and due-date reminders
- 🎨 **Theme Support** - Light and dark mode with customizable themes
- 🔔 **Notifications** - Real-time notifications for board invitations

### Install pnpm

If you don't have pnpm installed, you can install it using one of the following methods:

**Using npm:**

```bash
npm install -g pnpm
```

For more installation options, visit [pnpm installation guide](https://pnpm.io/installation).

## 🚀 Project Installation

### 1. Clone repository

```bash
git clone https://github.com/BaoDuong254/trellify.git
cd trellify
```

### 2. Install dependencies

The project uses pnpm workspaces. Simply run from the root directory:

```bash
pnpm install
```

This will install all dependencies for root, apps (client & server), and packages automatically.

### 3. Adding packages

This project uses **pnpm catalog** to manage all dependency versions centrally in `pnpm-workspace.yaml`. Individual `package.json` files reference packages with `"catalog:"` instead of a version number - never pin versions directly in `package.json`.

**Step 1 - Register the version in `pnpm-workspace.yaml`:**

```yaml
catalog:
  # ... existing entries ...
  <package-name>: <version> # e.g. dayjs: 1.11.13
```

**Step 2 - Add the dependency to the target workspace's `package.json`:**

```json
{
  "dependencies": {
    "<package-name>": "catalog:"
  }
}
```

Use `"devDependencies"` instead for build-time / tooling packages.

**Step 3 - Sync the lockfile from the root:**

```bash
pnpm install
```

**Adding an internal workspace package** (e.g. `@workspace/shared`, `@workspace/eslint`) — these are resolved locally, so they do not need a catalog entry. Just reference them directly in `package.json`:

```json
{
  "dependencies": {
    "@workspace/shared": "workspace:*"
  },
  "devDependencies": {
    "@workspace/eslint": "workspace:*"
  }
}
```

Then run `pnpm install` from the root.

### 4. Environment Configuration

Create `.env` files for both client and server:

**Server (.env in `apps/server/`):**

```env
# Server configuration
PORT=3000
NODE_ENV=development

# Client configuration
CLIENT_URL=http://localhost:5173

# Database configuration
MONGODB_URI=your_mongodb_uri
DATABASE_NAME=your_database_name

# Brevo configuration
BREVO_API_KEY=your_brevo_api_key

# Admin configuration
ADMIN_EMAIL_ADDRESS=your_admin_email
ADMIN_EMAIL_NAME=your_admin_name

# JWT configuration
ACCESS_TOKEN_SECRET_SIGNATURE=your_access_token_secret
ACCESS_TOKEN_LIFE=your_access_token_life
REFRESH_TOKEN_SECRET_SIGNATURE=your_refresh_token_secret
REFRESH_TOKEN_LIFE=your_refresh_token_life

# Cookie configuration
COOKIE_MAX_AGE=your_cookie_max_age

# Cloudinary configuration
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# Redis cloud configuration
REDIS_URL=your_redis_url

# BullMQ configuration
QUEUE_PREFIX=trellify
WORKER_CONCURRENCY=5

# Turnstile configuration, use 1x0000000000000000000000000000000AA for dev mode
TURNSTILE_SECRET_KEY=your_turnstile_secret_key
```

**Client (.env in `apps/client/`):**

```env
# API Configuration - server origin only, the client appends /api/v1 itself
VITE_API_ENDPOINT=http://localhost:3000

# Turnstile Site Key, use 1x00000000000000000000AA for dev mode
VITE_TURNSTILE_SITE_KEY=your-turnstile-site-key
```

> **Note**
>
> - Both apps validate their environment with Zod at startup (`apps/server/src/config/environment.ts`, `apps/client/src/config/env.ts`) and **throw on the first missing or invalid variable** - a typo fails fast at boot instead of surfacing later as a broken request.
> - `VITE_API_ENDPOINT` must be the server **origin only**. Every API call already appends `/api/v1/...`, so adding the path here produces `/api/v1/api/v1/...`.
> - **For local development**, MongoDB and Redis are **external services** (e.g. MongoDB Atlas and Redis Cloud) - there is no local container for either, so `MONGODB_URI` and `REDIS_URL` must point at real instances before `pnpm start:dev` will boot. Production is different: both run in-cluster as StatefulSets, and the connection details come from the manifests in [`infra/`](infra/README.md), not from these files.

## 🏃‍♂️ Running the Project

### Development mode

The project uses Turbo for monorepo management. A single command starts **three** processes - the client, the API server, and the BullMQ worker:

```bash
# From root directory - runs client (5173), API server (3000) and worker in parallel
pnpm start:dev
```

Or run a single workspace. From the root directory, `fe`, `be`, `shared` and `e2e` are aliases for `pnpm --filter=client`, `pnpm --filter=server`, `pnpm --filter=shared` and `pnpm --filter=e2e`, so there is no need to change directory:

```bash
# Terminal 1 - Client only
pnpm fe start:dev

# Terminal 2 - API server only (does NOT start the worker)
pnpm be start:dev

# Terminal 3 - BullMQ worker only
pnpm be start:worker:dev

# API server with the Node inspector attached on port 9229
pnpm be start:debug
```

> **Note**
> The worker is a separate process from the API server (`apps/server/src/worker.ts`). If you start only `pnpm be start:dev`, the API still enqueues jobs but nothing consumes them - queued work such as unverified-account cleanup will silently never run.

### Dev cluster (kind + Tilt)

To run the same Kubernetes manifests production uses - `infra/apps/trellify/base` through the `overlays/dev` overlay, with in-cluster MongoDB, Redis and ingress-nginx - use [kind](https://kind.sigs.k8s.io/) and [Tilt](https://tilt.dev/). Requires Docker, `kind`, `kubectl`, `helm` and `tilt` on PATH.

```bash
kind create cluster --config infra/clusters/dev/kind.yaml   # once; context kind-trellify, binds host ports 80/443
tilt up                                                     # open http://localhost
tilt up -- --server-replicas=3                              # or `tilt args -- --server-replicas=3` while running
tilt down
kind delete cluster --name trellify                         # drops the Mongo/Redis volumes too
```

The images build from the `dev` stage of each Dockerfile: the server and worker run `tsx watch`, the client runs the Vite dev server, and Tilt syncs `src/` (plus `packages/shared/src`) into the running pods, so an edit restarts or hot-reloads without an image rebuild. Changing `package.json`, the lockfile or a Dockerfile triggers a full rebuild. Brevo, Cloudinary and the JWT secrets are read from `apps/server/.env`; MongoDB and Redis always point at the in-cluster pods, and Turnstile uses Cloudflare's always-pass test keys. MongoDB is forwarded to `localhost:27020` and Redis to `localhost:6382`. The Tiltfile refuses to run against any context other than `kind-trellify`.

The API server runs one replica by default. Production runs 3-6 behind an `/api` Ingress with no session affinity, so a bug that only shows across pods - a broadcast gated on process-local adapter state, a Redis adapter regression - never shows up with one. Pass `--server-replicas=3` before testing anything realtime.

### Production build

The project uses a monorepo structure with shared packages. You must build in the correct order:

```bash
# Step 1: Build shared packages first (required dependencies for apps)
pnpm pkg:build

# Step 2: Build applications (client & server)
pnpm apps:build

# Step 3: Run production
pnpm start:prod
```

## 🚀 Deployment

The client and the backend deploy separately. The client is static and runs on **Cloudflare Workers Static Assets** at `https://trellify.duonggiabao.com`, so the UI stays up even when no cluster is running. The backend runs on Kubernetes at `https://trellify-api.duonggiabao.com` and is deployed by **GitOps** — GitHub Actions builds the image, commits the new tag back to this repo, and ArgoCD reconciles the cluster to match.

**1. Build** — once CI passes on a push to `main`, [`.github/workflows/build-k8s-images.yml`](.github/workflows/build-k8s-images.yml) builds `apps/server/Dockerfile`, pushes it to GHCR as `ghcr.io/baoduong254/trellify-server`, and the `deploy-client` job runs `wrangler deploy` for the client.

**2. Tag** — the image gets the immutable tag `sha-<short-commit>` alongside `latest`. Only the `sha-` tag is ever deployed, so whatever is running traces back to exactly one commit. A nightly run rebuilds the deployed commit as `sha-<short-commit>-<YYYYMMDDHHMM>` when Trivy finds a fixable HIGH or CRITICAL CVE in one of its OS (Alpine) packages, so base-image patches ship without a code change.

**3. Bump** — the `bump-manifest` job runs `kustomize edit set image` against `infra/apps/trellify/overlays/prod` and commits the result as `chore(deploy): trellify -> sha-xxxxxxx [skip ci]`. The `[skip ci]` marker is what stops the workflow from re-triggering itself.

**4. Sync** — ArgoCD sees the new commit and rolls the Deployments forward. CI runs in parallel with the build rather than gating it; the Docker build itself runs `pnpm apps:build`, so code that does not compile never produces an image.

See [`infra/README.md`](infra/README.md) for the infrastructure reference — architecture, ArgoCD project layout, SealedSecrets, backups and the AWS failover.

### Cluster topology

| Workload           | Replicas        | Notes                                                                    |
| ------------------ | --------------- | ------------------------------------------------------------------------ |
| `trellify-server`  | 3, HPA up to 6  | Autoscales at 70% CPU; PodDisruptionBudget keeps `minAvailable: 2`       |
| `trellify-worker`  | 1               | Same image as the server, running `dist/worker.js` - the BullMQ consumer |
| `trellify-mongodb` | 1 (StatefulSet) | In-cluster, 20Gi retained volume, nightly backup CronJob → Cloudflare R2 |
| `trellify-redis`   | 1 (StatefulSet) | In-cluster, 8Gi retained volume                                          |

The API host has two public paths: `/api` goes to the server (rate limited), and `/socket.io` to the server with long timeouts and cookie affinity. There is no public port on the VM — traffic arrives through an outbound-only Cloudflare tunnel.

### Required GitHub secrets

| Secret / variable               | Purpose                                         |
| ------------------------------- | ----------------------------------------------- |
| `GITHUB_TOKEN` (built in)       | Pushes images to GHCR                           |
| `GITOPS_TOKEN`                  | Pushes the image-tag bump commit back to `main` |
| `SERVER_ENV`, `CLIENT_ENV`      | Full `.env` contents, used by the CI build only |
| `vars.VITE_TURNSTILE_SITE_KEY`  | Baked into the client bundle at build time      |
| `CLOUDFLARE_API_TOKEN`          | Deploys the client with `wrangler deploy`       |
| `CLOUDFLARE_ACCOUNT_ID`         | Cloudflare account the client deploys to        |
| `TELEGRAM_TO`, `TELEGRAM_TOKEN` | Build success / failure notifications           |
| `SONAR_TOKEN`                   | SonarCloud scan in the CI workflow              |

> **Important**
> Runtime configuration for the cluster does **not** come from these secrets — it comes from `infra/apps/trellify/base/config-server.env` and the SealedSecrets in `infra/apps/trellify/overlays/prod/`. When you add a new environment variable, update those as well, or the pod fails Zod validation at startup and never becomes ready.

### Cluster operations (Task)

Manual operations on the clusters — the AWS failover, backups and restores, sealing secrets, the client's manual deploy — are wrapped as [Task](https://taskfile.dev/) tasks, so nobody has to copy long `kubectl`/`terraform` commands by hand. Install it with `winget install Task.Task` (or see [the install docs](https://taskfile.dev/docs/installation)), then run `task` from the repo root: it lists every task and prints the common flows. The tasks call `sed`, `grep` and Git's `bash`, so run them from Git Bash, or from PowerShell with `C:\Program Files\Git\usr\bin` added to `PATH`; without those tools every task stops with a message saying so.

| Group                                                                                          | Covers                                                      |
| ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `aws:setup:*`, `aws:dns:*`                                                                     | Terraform state bucket, tfvars, init, Cloudflare DNS switch |
| `aws:up`, `aws:failover:*`, `aws:failback:*`, `aws:down`                                       | Bringing the EKS standby up, cutting over, and back         |
| `aws:status:*`, `aws:loadtest:*`, `aws:parity`                                                 | Inspection, k6 on EKS, homelab/AWS parity check             |
| `homelab:setup:*`, `homelab:status:*`, `homelab:deploy:*`, `homelab:seal:*`, `homelab:alert:*` | k3s bootstrap, inspection, sync, SealedSecrets, alert tests |
| `aws:data:*`, `homelab:data:*`                                                                 | Backup to R2, restore, bloom filter reset, restart          |
| `client:*`                                                                                     | Manual build, Workers deploy and rollback, smoke checks     |

Every `aws:*` task runs with `AWS_PROFILE=trellify` and `kubectl --context trellify-aws`, and every `homelab:*` task with the homelab kubeconfig, so a task can never hit the wrong cluster. Destructive tasks ask for confirmation, and `task --dry <name>` prints the commands without running them. The Taskfiles live next to what they operate on: [`Taskfile.yaml`](Taskfile.yaml) at the root includes [`infra/clusters/aws/Taskfile.yaml`](infra/clusters/aws/Taskfile.yaml), [`infra/clusters/aws/Taskfile.client.yaml`](infra/clusters/aws/Taskfile.client.yaml) and [`infra/clusters/homelab/Taskfile.yaml`](infra/clusters/homelab/Taskfile.yaml), which share [`infra/clusters/Taskfile.data.yaml`](infra/clusters/Taskfile.data.yaml).

## 🧪 Automated Testing

Every layer has its own suite. The unit, integration and component suites run on [Vitest](https://vitest.dev/), and the end-to-end suite runs on [Playwright](https://playwright.dev/).

### Test layers

| Layer              | Tools                                                  | Command                                           | Needs Docker |
| ------------------ | ------------------------------------------------------ | ------------------------------------------------- | ------------ |
| Shared schemas     | Vitest                                                 | `pnpm shared test`                                | No           |
| Server unit        | Vitest, `vi.mock`                                      | `pnpm be test:unit`                               | No           |
| Server integration | Vitest, Supertest, Testcontainers (MongoDB 8, Redis 8) | `pnpm be test:integration`                        | Yes          |
| Client             | Vitest, jsdom, Testing Library, MSW                    | `pnpm fe test`                                    | No           |
| End-to-end         | Playwright (Chromium)                                  | `pnpm e2e:up` → `pnpm test:e2e` → `pnpm e2e:down` | Yes          |

```bash
pnpm test                  # every Vitest suite (shared, server unit + integration, client) with coverage
pnpm be test:unit          # the fast loop while working on the server - no containers
pnpm be test:integration   # starts throwaway MongoDB and Redis containers, runs, removes them

pnpm e2e:up                # MongoDB + Redis for Playwright (e2e/docker-compose.yml)
pnpm test:e2e              # starts its own API and Vite dev server, then drives Chromium
pnpm e2e:down              # stop and delete the E2E containers and their data
```

### Prerequisites

- **Docker** must be running for `pnpm be test:integration`, `pnpm test` and the E2E suite. Testcontainers pulls `mongo:8.0` and `redis:8-alpine` on the first run.
- **Chromium for Playwright** is a one-time download: `pnpm e2e exec playwright install chromium`.
- **Network access to Cloudflare** for E2E. The login step goes through the real Turnstile widget using Cloudflare's always-pass test keys, so both the browser and the API call `challenges.cloudflare.com`.

### Where tests live

- **Unit and component tests** sit next to the file they cover as `*.spec.ts(x)` inside each workspace's `src/` (for example `apps/server/src/sockets/board/board.broadcast.spec.ts`). Build configs exclude them, so nothing test-related reaches `dist/` or the client bundle.
- **Server integration tests** live in [`apps/server/test/integration/`](apps/server/test/integration), grouped by feature (`api/`, `providers/`, `utils/`) rather than mirroring `src/`, because each one exercises several layers at once.
- **End-to-end tests** live in [`e2e/tests/`](e2e/tests) as `*.e2e.ts`. See [`e2e/README.md`](e2e/README.md) for how to run, debug and write them.

The conventions behind these suites - why the cache and bloom filter are tested against real Redis, how the integration containers are wired, what the client test helpers provide - are documented in [`apps/server/CLAUDE.md`](apps/server/CLAUDE.md) and [`apps/client/CLAUDE.md`](apps/client/CLAUDE.md).

### Test isolation

No test run touches real services or data:

- **`NODE_ENV=test` makes the server skip `apps/server/.env` entirely.** Each Vitest config and `e2e/e2e.env` supplies every variable itself, so a missing value can never fall back to your real MongoDB Atlas, Brevo or Cloudinary credentials.
- **Integration tests** get fresh containers for every run, mock the three outside services (Brevo, Cloudinary, Turnstile) and empty the database and Redis before each test.
- **End-to-end tests** run on their own ports (API `3100`, client `5174`, MongoDB `27019`, Redis `6381`) and their own database (`trellify_e2e`), so they never reuse a running dev server.

### Tests in CI

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs two jobs in parallel:

- **`ci`**: lint → knip → knip:production → format check → CSP hash check → `pkg:build` → `typecheck` → `apps:build` → `pnpm test` → SonarCloud. `pnpm test` writes `lcov` coverage for the server, client and shared packages, and SonarCloud picks it up.
- **`e2e`**: installs Chromium, starts `e2e/docker-compose.yml` and runs Playwright. On CI a failing test is retried once and reported as an inline annotation.

When the `e2e` job fails it uploads the Playwright HTML report, including screenshots and traces of the failing tests, as the **`playwright-report`** artifact, kept for 7 days. Find it at **Actions → the failed run → Summary → Artifacts**, unzip it, and open it with:

```bash
pnpm e2e exec playwright show-report <path-to-unzipped-folder>
```

Tests do **not** run in the pre-commit hook, because the integration and E2E suites need Docker. CI is the gate.

## 📮 Manual API Testing with Postman

The project includes a Postman collection with pre-configured requests.

### Setup

1. **Import Collection**
   - Open Postman
   - Click **Import**
   - Select `postman/collections/Trellify.postman_collection.json`

2. **Import Environment**
   - Click **Import**
   - Select `postman/environments/Trellify.postman_environment.json`

3. **Configure Environment**
   - Select "Trellify" environment in Postman
   - Update variables if needed:
     - `host`: `http://localhost:3000`
     - `email` / `password`: the account to log in with
     - `turnstileToken`: any non-empty value passes when the server runs with Cloudflare's always-pass test secret

4. **Run the requests in order**
   - **Login** stores the auth cookies and `userId`
   - **Create new board**, **Create new column** and **Create new card** store `boardId`, `columnId` and `cardId`, and every other request reads them from the environment
   - **Add comment** stores `commentId` and **Get invitations** stores `invitationId`
   - `otherColumnId`, `memberUserId`, `verifyToken` and `resetToken` are filled in by hand

## ⚡ Performance Testing

Load tests run with [k6](https://k6.io/) against the local kind cluster in loadtest mode (`tilt up -- --loadtest`): the production server image on the same manifests as prod, with its own MongoDB and Redis. No real data is touched. `--aws` runs the same scenarios from a pod inside the EKS failover cluster instead.

```bash
tilt up -- --loadtest # production image on kind (add --server-replicas=3 for multi-pod)
pnpm loadtest:seed    # seed users, boards and cards
pnpm k6 smoke         # gate - all checks must pass
pnpm k6 mixed load    # the main run
tilt down
```

`pnpm k6` with no arguments prompts for the scenario and profile; passing them runs straight away.

| Script           | Purpose                                       |
| ---------------- | --------------------------------------------- |
| `loadtest:seed`  | Seed data and mint JWTs for the virtual users |
| `k6`             | Run any scenario against any profile          |
| `k6:peak-rps`    | Peak RPS from a `--ts` time-series file       |
| `k6:traffic-mix` | Derive the real traffic mix from Prometheus   |

Scenarios: `smoke`, `mixed`, `board-read`, `board-write`, `auth`, `socket-fanout`, `realtime-ccu`.
Profiles: `smoke`, `baseline`, `load`, `stress`, `spike`, `soak`, `capacity`.
Flags: `--prom` pushes to Prometheus, `--ts` writes a time-series file for `pnpm k6:peak-rps`, `--watch` samples pod CPU and event loop lag, `--aws` runs on the EKS cluster.

Full instructions and configuration: [`k6/README.md`](k6/README.md).

## 🔦 Lighthouse Audits

[Unlighthouse](https://unlighthouse.dev/) runs Lighthouse (performance, accessibility, best practices, SEO) against the **deployed** site, `https://trellify.duonggiabao.com` by default (override with `UNLIGHTHOUSE_SITE`). Everything is configured in [`unlighthouse.config.ts`](unlighthouse.config.ts). Routes are listed explicitly because the sitemap only holds two URLs.

```bash
pnpm lighthouse         # public pages, interactive UI at http://localhost:5678
pnpm lighthouse:auth    # authenticated pages, reads .env.unlighthouse
pnpm lighthouse:ci      # public pages, headless: check the score budgets, exit non-zero on failure
pnpm lighthouse:ci:auth # authenticated pages, headless
```

| Script               | Scans                                          | Output                                      |
| -------------------- | ---------------------------------------------- | ------------------------------------------- |
| `lighthouse`         | `/login`, `/register`, `/forgot-password`, 404 | `.unlighthouse/public`                      |
| `lighthouse:auth`    | `/boards`, `/boards/:id`, `/settings/account`  | `.unlighthouse/authenticated`               |
| `lighthouse:ci`      | Public set, headless                           | `.unlighthouse/public` + static HTML        |
| `lighthouse:ci:auth` | Authenticated set, headless                    | `.unlighthouse/authenticated` + static HTML |

The two sets are scanned separately because `AuthLayout` redirects a logged-in user away from `/login` and `/register`. Scans run on the desktop preset, one page at a time. The headless scripts also fail when a page could not be measured at all (no report, a runtime error, or a redirect such as a protected page landing on `/login`), which `unlighthouse-ci` on its own reports as a pass.

Budgets (`ci.budget`): performance 80, accessibility 90, best practices 75, SEO 60. Best practices is capped around 0.81 by deprecation warnings from the script Cloudflare injects (`/cdn-cgi/challenge-platform`). SEO is 0.63 on `noindex` pages, which is intentional.

### Scanning authenticated pages

Use a dedicated test account with one demo board, never a real account. Log in in the browser, then copy these values from DevTools → Application into `.env.unlighthouse` at the repo root (gitignored):

```bash
UNLIGHTHOUSE_REFRESH_TOKEN=    # cookie refreshToken, valid for 14 days
UNLIGHTHOUSE_PERSIST_ROOT=     # Local Storage value of persist:root, copied as-is
UNLIGHTHOUSE_BOARD_ID=         # optional, adds /boards/:id
```

Each scan trades the refresh token for a fresh access token through `GET /api/v1/users/refresh_token`, so there is no access token to copy. When the scan stops with "Refresh token rejected", the refresh token has expired: log in again and replace it.

### Why it does not run in GitHub Actions

Cloudflare's Bot Fight Mode is on for the zone and answers GitHub-hosted runners (datacenter IPs) with a Managed Challenge, so every page comes back as "Just a moment…". On the Free plan, Bot Fight Mode cannot be skipped by a WAF custom rule, and a self-hosted runner is not an option for a public repository. Run the scans locally instead, before and after sizeable frontend changes.

Local numbers are only as clean as the machine: antivirus web protection that injects scripts into pages (Kaspersky does) keeps the network busy until Lighthouse gives up after 45 seconds and roughly halves the performance score. Exclude `trellify.duonggiabao.com` from it before scanning, and delete `.unlighthouse/` to avoid reading old reports.

## 🔄 Git Workflow

### Commit Message Convention

The project uses [Conventional Commits](https://www.conventionalcommits.org/):

```bash
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

**Types:**

- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation update
- `style`: Formatting changes that don't affect code logic
- `refactor`: Code refactoring
- `perf`: Performance improvement
- `test`: Adding or fixing tests
- `chore`: Build tasks, package manager configs, etc.

**Examples:**

```bash
git commit -m "feat(auth): add user login functionality"
git commit -m "fix(api): resolve user data fetching issue"
git commit -m "docs: update installation guide"
git commit -m "style(client): format code with prettier"
```

### Hooks

Git hooks are managed by [lefthook](https://github.com/evilmartians/lefthook) and configured in `lefthook.yaml`. They are installed automatically by the `prepare` script on `pnpm install`:

- **pre-commit**:
  1. Verify `pnpm-lock.yaml` is in sync (`scripts/check-lockfile.sh`)
  2. Verify the CSP hashes for the client's inline scripts (`scripts/check-csp-hashes.sh`)
  3. Run `knip` to detect unused files, exports, and dependencies
  4. Format staged files with Prettier
  5. Run `pnpm lint:fix`
- **commit-msg**: Validate the message against Conventional Commits via commitlint
- **post-commit**: Print a success message

> **Note**
> `knip` also runs in CI (both `knip` and `knip:production`). An exported symbol nobody imports, or a dependency nobody uses, will fail the build - delete it or wire it up rather than leaving it dangling.
>
> The test suites are not part of any hook - run `pnpm test` (and `pnpm test:e2e` when touching user flows) before pushing, or let CI run them. See [🧪 Automated Testing](#-automated-testing).

### Branch Naming

- `main`: Production branch
- `feature/feature-name`: For new features
- `bugfix/bug-description`: For bug fixes
- `hotfix/issue-description`: For urgent production issues

### Standard Workflow

1. **Create a new branch**
   Always branch off from the latest version of `main`.

   ```bash
   git checkout main
   git pull origin main
   git checkout -b feature/your-feature-name
   ```

2. **Work on your feature**
   Make your code changes and commit them using the [Conventional Commits](https://www.conventionalcommits.org/) format:

   ```bash
   git add .
   git commit -m "feat(auth): add login functionality"
   ```

3. **Rebase with the latest main branch**
   Before pushing, make sure your branch is up to date with `main`:

   ```bash
   git fetch origin
   git rebase origin/main
   ```

4. **Push your branch to remote**

   ```bash
   git push origin feature/your-feature-name
   ```

5. **Create a Pull Request (PR)**
   Open a PR to merge your branch into `main` using the project’s PR template.
   Wait for review and approval before merging.

6. **After Merge — Sync and Clean Up**
   Once your PR is merged:

   ```bash
   git checkout main
   git pull origin main
   git branch -d feature/your-feature-name     # delete local branch
   git push origin --delete feature/your-feature-name   # delete remote branch
   ```
