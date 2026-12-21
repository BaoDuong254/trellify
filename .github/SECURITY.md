# Security Policy

## Supported versions

Only the latest release on `main` receives security fixes. Production (`trellify.duonggiabao.com` and `trellify-api.duonggiabao.com`) is always deployed from `main`.

## Reporting a vulnerability

**Please do not report security vulnerabilities through public GitHub issues, discussions, or pull requests.**

Report them privately, either:

- through GitHub: **Security → Report a vulnerability** on this repository, or
- by email to [duonggiabao254@gmail.com](mailto:duonggiabao254@gmail.com), with `SECURITY` in the subject line.

Please include as much of the following as you can:

- The type of issue (for example: injection, authentication bypass, broken access control on a board, exposed secret).
- The affected part (`apps/client`, `apps/server`, `packages/shared`, `infra/`) and the file paths, endpoints or socket events involved.
- Steps to reproduce, or a proof of concept.
- The impact: what an attacker could do with it.

Test against a local setup or your own account. Do not run load tests, scanners or denial-of-service attempts against the production site, and do not access other users' boards or data.

## What to expect

- We aim to acknowledge your report within **3 business days**.
- We will keep you updated while we investigate and fix the issue.
- Once a fix is released, we are happy to credit you in the release notes unless you prefer to stay anonymous.

## Maintainers

- [@BaoDuong254](https://github.com/BaoDuong254)
