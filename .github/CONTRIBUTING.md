# Contributing

Thanks for contributing to Trellify! This guide covers how we work: from setting up your machine to getting a pull request merged.

Please read and follow our [Code of Conduct](CODE_OF_CONDUCT.md). To report a security issue, follow [SECURITY.md](SECURITY.md) instead of opening a public issue.

## Before you start

- **Small fixes** (typos, docs, obvious bugs): open a pull request directly.
- **Anything larger** (new features, dependency or architecture changes, anything under `infra/`): open an issue first, or ask a maintainer, so we agree on the approach before you write code.

Maintainer: [@BaoDuong254](https://github.com/BaoDuong254).

## Development setup

Follow [Project Installation](../README.md#-project-installation) in the README. In short:

```sh
pnpm install                                   # also installs the lefthook git hooks
cp apps/server/.env.example apps/server/.env   # then fill in the values
cp apps/client/.env.example apps/client/.env
pnpm start:dev                                 # client (5173), API (3000) and BullMQ worker
```

- **Node and pnpm** are pinned in the root `package.json`: pnpm `12.15.0` via `packageManager`, and Node `26.13.0` via `devEngines.runtime`, which pnpm downloads and uses for every script whatever `node -v` says.
- **gitleaks** must be on `PATH` for the pre-commit hook (`winget install Gitleaks.Gitleaks`, or see the [gitleaks releases](https://github.com/gitleaks/gitleaks/releases)).
- **Docker** is needed for the server integration tests and the E2E suite.

If the hooks are missing, run `pnpm exec lefthook install`.

## Pull request workflow

### 1. Create a branch

Always branch off an up-to-date `main`. Never commit directly to `main`: it is protected and only accepts pull requests.

```sh
git switch main
git pull
git switch -c feature/board-filters
```

| Prefix      | Use for                  |
| ----------- | ------------------------ |
| `feature/*` | a new feature            |
| `bugfix/*`  | a bug fix                |
| `hotfix/*`  | an urgent production fix |

### 2. Commit

Commits must follow [Conventional Commits](https://www.conventionalcommits.org). commitlint (`@commitlint/config-conventional`) checks every message in the `commit-msg` hook, and release-please builds the changelog and the version bump from them.

```text
<type>(<optional scope>): <description>

[optional body]

[optional footer, e.g. "Closes #123" or "BREAKING CHANGE: ..."]
```

Types: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `style`, `build`, `ci`, `chore`, `revert`. Use the workspace or area as the scope when it helps: `client`, `server`, `shared`, `infra`, `e2e`, `k6`, `deps`, `ci`.

```text
feat(client): add due-date filter to the board header
fix(server): return 404 when a card belongs to another board
build(deps): bump mongodb to 7.8.0
feat(server)!: rename the /invitations endpoint to /invites
```

A `!` after the type/scope, or a `BREAKING CHANGE:` footer, marks a breaking change. Not sure about the format? Run `pnpm cz` for a guided prompt.

On every commit, the `pre-commit` hook (`lefthook.yaml`) runs:

| Check            | What it does                                              |
| ---------------- | --------------------------------------------------------- |
| gitleaks         | blocks the commit if the staged diff contains a secret    |
| check-lockfile   | fails if `pnpm-lock.yaml` is out of sync                  |
| check-csp-hashes | fails if an inline script in `index.html` changed its CSP |
| knip             | fails on unused files, exports and dependencies           |
| Prettier         | formats the staged files                                  |
| ESLint           | `pnpm lint:fix` on JS/TS changes                          |

Fixes from Prettier and ESLint are re-staged automatically. Tests are not part of any hook, because the integration and E2E suites need Docker.

**Do not skip the hooks** with `--no-verify`. If a hook fails, fix the problem. A gitleaks hit means the secret must be rotated, never allowlisted.

### 3. Check locally before pushing

These are the steps the `ci` job runs, in order:

```sh
pnpm lint
pnpm knip && pnpm knip:production
pnpm format
bash scripts/check-csp-hashes.sh
pnpm pkg:build
pnpm typecheck
pnpm apps:build
pnpm test                 # every Vitest suite, needs Docker
```

When you touch user flows, also run the E2E suite:

```sh
pnpm e2e:up && pnpm test:e2e && pnpm e2e:down
```

While iterating, the narrower commands are faster: `pnpm be test:unit` (no Docker), `pnpm be test:integration`, `pnpm fe test`, `pnpm shared test`.

### 4. Keep your branch up to date

Rebase on `main` instead of merging `main` into your branch, so the history stays linear:

```sh
git fetch origin
git rebase origin/main
git push --force-with-lease
```

Use `--force-with-lease`, never plain `--force`: it refuses to overwrite commits you haven't seen.

### 5. Open the pull request

- Target `main`.
- **Title**: use the Conventional Commits format, e.g. `feat(client): add due-date filter`. When the PR is squash-merged, the title becomes the commit message on `main`, and release-please reads it.
- **Description**: fill in the [PR template](pull_request_template.md). Explain _what_ changed and _why_, and link the issue (`Closes #123`) so it closes on merge.
- **Size**: keep pull requests small and focused on one change.
- **Drafts**: open a draft PR if you want early feedback. Mark it **Ready for review** when it's done.
- **UI changes**: add screenshots or a short recording.
- **New environment variable**: add it to the Zod schema, `.env.example`, and `infra/apps/trellify/base/config-server.env` (or SealedSecrets) in the same PR, or the pods fail validation at startup.

### 6. CI

These checks must pass before a PR can be merged into `main`:

| Check      | Workflow                      | What it runs                                                                                          |
| ---------- | ----------------------------- | ----------------------------------------------------------------------------------------------------- |
| `ci`       | `.github/workflows/ci.yml`    | dependency audit, lint, knip, format, CSP hashes, build, typecheck, Vitest with coverage, SonarCloud  |
| `e2e`      | `.github/workflows/ci.yml`    | Playwright against a local stack, plus a report-only ZAP baseline scan                                |
| `validate` | `.github/workflows/infra.yml` | `kustomize build` + `kubeconform -strict` on every kustomization, then a blocking `trivy config` scan |
| `CodeQL`   | GitHub code scanning          | static analysis                                                                                       |

If CI fails, open the failed step's log, reproduce the failure locally with the same `pnpm` command, and push a fix. A failing `e2e` job uploads the Playwright report as the `playwright-report` artifact; see [Tests in CI](../README.md#tests-in-ci).

### 7. Review

- Code owners (see [CODEOWNERS](CODEOWNERS)) are requested for review automatically.
- At least **one approval** is required, and every review conversation must be resolved before merging.
- Pushing new commits dismisses earlier approvals, so re-request review after you push.
- During review, push new commits instead of force-pushing, so reviewers can see what changed. Rebase only when you need the latest `main`.

Reviewers look for:

- Correctness and tests for the changed behaviour.
- Consistency with the conventions below.
- No secrets, tokens or personal data in the code, logs, responses or test fixtures.

### 8. Merge

- Prefer **Squash and merge** once CI is green and the PR is approved. Check that the final commit title is still a valid Conventional Commit.
- Delete the branch after merging.
- Merging to `main` deploys: the server image is built and pinned in `infra/`, ArgoCD rolls it out, and the client is deployed to Cloudflare Workers. See [Deployment](../README.md#-deployment).

## Project conventions

The full rules live in [CLAUDE.md](../CLAUDE.md) and the area files it links to (`apps/server/CLAUDE.md`, `apps/client/CLAUDE.md`, `infra/CLAUDE.md`, ...). The short version:

- **Imports**: absolute imports through the `src/*` alias, `@workspace/*` for internal packages, no deep relative paths (`../../../`). `@workspace/shared` is imported only through its subpath exports (`@workspace/shared/schemas/*`, `utils/*`, `constants/*`).
- **Type safety**: no `any` (use `unknown`), explicit return types, no `as` assertions unless unavoidable.
- **Validation**: every Zod schema lives in `packages/shared/src/schemas/`, and input is validated both at the route and before database writes.
- **Dependencies**: versions are pinned **only** in the `catalog:` of `pnpm-workspace.yaml`; workspace `package.json` files use `"catalog:"` (internal packages use `"workspace:*"`). Run `pnpm install` from the root afterwards.
- **Shared code**: run `pnpm pkg:build` after changing `packages/shared`, because the apps consume its `dist/`.
- **Tests**: Vitest everywhere except E2E. Unit and component tests sit next to the code as `*.spec.ts(x)`; server integration tests live in `apps/server/test/integration/`; Playwright tests live in `e2e/tests/` as `*.e2e.ts`.
- **Infrastructure**: production is changed only by committing to `infra/`; ArgoCD reverts anything applied by hand.

## Dependency updates

[Renovate](https://docs.renovatebot.com) opens grouped pull requests (all patch, all minor, all major updates, plus weekly lockfile maintenance) after a 3-day minimum release age. Review them like any other PR: check the changelog for breaking changes and make sure CI passes.

## Reporting bugs and requesting features

Search [existing issues](https://github.com/BaoDuong254/trellify/issues) first to avoid duplicates, then open a new issue with:

- **Bugs**: what you did, what you expected, what happened, and the browser or environment.
- **Features**: the problem you want solved, not only the solution you have in mind.

Never report a security vulnerability in a public issue; see [SECURITY.md](SECURITY.md).
