# Trellify client

React 19 single-page app for Trellify, built with Vite (SWC) and MUI 7. Production serves it as static assets from Cloudflare Workers at `https://trellify.duonggiabao.com`, independent of any cluster, and it talks to the API at `https://trellify-api.duonggiabao.com`.

## Running

From the repo root (`fe` is an alias for `pnpm --filter=client`):

```bash
cp apps/client/.env.example apps/client/.env
pnpm pkg:build          # @workspace/shared resolves to its dist/
pnpm fe start:dev       # http://localhost:5173
```

The client needs the API running (`pnpm be start:dev`, or `pnpm start:dev` at the root for everything).

| Script                        | What it does                                                 |
| ----------------------------- | ------------------------------------------------------------ |
| `start:dev`                   | Vite dev server                                              |
| `apps:build`                  | `tsc -b` then `vite build` into `dist/`                      |
| `start:prod`                  | `vite preview` of the production build                       |
| `test`                        | Vitest + jsdom + Testing Library + MSW, with coverage        |
| `lint`, `typecheck`, `format` | ESLint, `tsc -b` (build mode follows the project references) |

## Environment

Validated with Zod by `src/config/env.ts`; the app throws at startup on a missing or invalid value.

| Variable                  | Value                                                                                                                            |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_API_ENDPOINT`       | API **origin only**, e.g. `http://localhost:3000`. The client appends `/api/v1` itself                                           |
| `VITE_TURNSTILE_SITE_KEY` | Cloudflare Turnstile site key. `1x00000000000000000000AA` always passes, for development (pair it with the server's test secret) |

Both are baked into the bundle at build time. The production values are set by the `deploy-client` job in `.github/workflows/build-k8s-images.yml`.

## Pages

| Route                                      | Page                           |
| ------------------------------------------ | ------------------------------ |
| `/boards`                                  | Board list, starred and recent |
| `/boards/:boardId`                         | Kanban board                   |
| `/settings/account`, `/settings/security`  | Profile, avatar, password      |
| `/login`, `/register`, `/forgot-password`  | Auth forms with Turnstile      |
| `/reset-password`, `/account/verification` | Links from emails              |

## Layout

```text
src/
├── main.tsx, App.tsx     bootstrapping (Redux, theme, Sentry) and routes
├── pages/                Auth, Boards, Settings, NotFound
├── components/           shared UI: AppBar, Modal, Form, Loading, ErrorBoundary, ...
├── layouts/              AuthLayout (login/register pages), ConfirmLayout
├── redux/                Redux Toolkit slices: activeBoard, activeCard, user, notifications
├── apis/                 API functions over the shared Axios client
├── hooks/                board loading, sockets, comments, Turnstile, ...
├── utils/http.ts         Axios client: token refresh, offline handling
├── socketClient.ts       Socket.io client
└── test/                 Vitest setup, MSW server, render helper
worker/                   Cloudflare Worker: the Sentry tunnel at /diagnostics
public/_headers           security headers and the CSP for production
```

## How it fits together

- **State**: Redux Toolkit. Only the `user` slice is persisted to localStorage (redux-persist).
- **Auth**: tokens live in httpOnly cookies set by the API. On `410` the HTTP client refreshes the access token once and replays the request; on `401` it logs out.
- **Realtime**: the board page joins its Socket.io room and replaces the board on every update. Every request carries the socket id in `x-socket-id` so the tab that made a change does not apply it twice.
- **Drag and drop**: `@dnd-kit`; Markdown descriptions and comments: `@uiw/react-md-editor` with `rehype-sanitize`.
- **No cluster, no crash**: when the API is unreachable (no response, 502/503/504/530) the client shows one toast and a Retry button and keeps the user logged in.
- **Errors**: Sentry, production builds only. Events go through the Worker at `/diagnostics` on the client's own origin, so ad blockers do not drop them and Sentry keeps receiving events while the cluster is off.

More detail, including the CSP hash rule and the Sentry tunnel, is in [`CLAUDE.md`](CLAUDE.md).

## Deployment

Merging to `main` runs `deploy-client`: it builds with the production environment, uploads source maps to Sentry (then deletes them from `dist/`), and runs `wrangler deploy` with [`wrangler.jsonc`](wrangler.jsonc). Roll back with `wrangler rollback`; reverting a commit does not roll back the client.

Editing an inline `<script>` in `index.html` changes its CSP hash. `scripts/check-csp-hashes.sh` (pre-commit and CI) fails with the new hash to paste into `public/_headers`.

The `Dockerfile` has only a `dev` stage, used by Tilt to run the Vite dev server on the kind dev cluster.
