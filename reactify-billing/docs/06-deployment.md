# Deployment — production

Last updated: 17 December 2026.
Production URL: https://www.digitalbillingsystem.reactifysofttech.com.np/

## Where it runs

| Part | Value |
| --- | --- |
| Domain | `digitalbillingsystem.reactifysofttech.com.np` and `www...` |
| DNS | A record to `178.105.225.22` (both apex and www) |
| Host | Coolify on `178.105.225.22` |
| HTTPS | Let's Encrypt certificate on the Coolify proxy |
| App | Docker image from `Dockerfile`, Next.js on port 3000 |
| Database | PostgreSQL 16 (Coolify service or the compose `db` service) |

On 17 December 2026 both hostnames returned HTTP 503 "Site not available" from
the Coolify proxy. That page means the proxy is up and the app container is not.

## Production environment variables

Set these in Coolify → the app → Environment Variables. See
`.env.production.example` for the full list.

| Name | Value |
| --- | --- |
| `DATABASE_URL` | PostgreSQL URL (use the internal hostname, not a public IP) |
| `BETTER_AUTH_SECRET` | Random 32+ character string (`openssl rand -base64 32`) |
| `BETTER_AUTH_URL` | `https://www.digitalbillingsystem.reactifysofttech.com.np` |
| `NEXT_PUBLIC_APP_URL` | `https://www.digitalbillingsystem.reactifysofttech.com.np` |
| `NEXT_PUBLIC_ROOT_DOMAIN` | `digitalbillingsystem.reactifysofttech.com.np` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | First Super Admin login for seeding (8+ characters) |

Payment and SMS keys are optional. Leave them empty to keep those methods off.

`NEXT_PUBLIC_*` values are written into the browser bundle at build time. Set
them before the first build, and rebuild after a change.

## What was fixed for production

1. **Build needed a database.** `app/(public)/layout.tsx` reads the header menu
   from the database, and the pages below it were pre-rendered at build time.
   Without a database reachable during `docker build`, the build failed with
   Prisma error P1001. The layout now has `export const dynamic =
   "force-dynamic"`. `npm run build` passes with an unreachable `DATABASE_URL`.
2. **Server Action origins.** `next.config.ts` listed only dev preview hosts as
   allowed origins. Production now trusts only the real site hosts, and dev
   keeps the preview hosts.
3. **Apex to www.** `proxy.ts` sends
   `https://digitalbillingsystem.reactifysofttech.com.np` to `www...` with a
   308 redirect in production, so login cookies live on one host.
4. **Health check.** `GET /api/health` is a liveness check. It returns
   `{"ok":true}` with 200 and does not touch the database, so a database
   outage does not make the host restart the container.
4b. **Startup env check.** `instrumentation.ts` prints the names of missing
   required variables (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`)
   and keeps the server running. It does not exit, so hosts such as Coolify do
   not restart the container in a loop.
5. **Safe seed.** `prisma/seed.ts` needs `ADMIN_PASSWORD` in production and
   skips the demo shop and demo users unless `SEED_DEMO=true`. Plans, the Super
   Admin and the default site text still get created.
6. **Env example.** `.env.production.example` lists every variable with no
   secrets.

## Vercel deployment

1. Import `arjunramtel56/new-repo` in Vercel.
2. Set **Root Directory** to `reactify-billing`. The repo root has no
   `package.json`; without this setting the build fails.
3. Framework preset: Next.js. Node.js version: 22.x. Build command
   `npm run build`, output handled by Next.js.
4. Add the environment variables from the table above for Production and
   Preview. Use the real deployment URL in `BETTER_AUTH_URL` and
   `NEXT_PUBLIC_APP_URL`. Use a database URL that is reachable from the
   internet, with SSL if the provider needs it (a pooled URL is best for
   serverless).
5. Apply migrations once before the first deploy: run
   `npx prisma migrate deploy` with `DATABASE_URL` set. The build and start
   commands do not migrate or seed.
6. Deploy. The first Super Admin comes from `npx prisma db seed` with
   `ADMIN_EMAIL` and `ADMIN_PASSWORD` set.

## Deploy steps

1. Push `main` to the repository that Coolify builds
   (`reactifysofttech/digitalbillingsystemweb`).
2. In Coolify, check the app:
   - Build pack: Dockerfile (`Dockerfile` in `reactify-billing/`).
   - Port: 3000.
   - Domain: `https://www.digitalbillingsystem.reactifysofttech.com.np,https://digitalbillingsystem.reactifysofttech.com.np`.
   - Environment variables: table above.
3. Deploy. The container command `npx prisma migrate deploy && npm run start`
   applies all migrations before the server starts.
4. First time only, open the app terminal in Coolify and run:
   `npx prisma db seed`
   with `ADMIN_EMAIL` and `ADMIN_PASSWORD` set. Then log in at `/login` as that
   Super Admin and change nothing else — the password stays the one you set.
5. Check `https://www.digitalbillingsystem.reactifysofttech.com.np/api/health`.
6. Log in in `/login`, open `/dashboard`, `/dashboard/pos`, `/dashboard/invoices`
   and `/dashboard/reports`. Try one invoice and its print page.

## Security notes for the server

- Port 5432 (PostgreSQL) and 8000/6001/6002 (Coolify) are reachable from the
  public internet. Close 5432 in the firewall; only the app network needs it.
- Keep `BETTER_AUTH_SECRET` private and different from the local dev file.
- Do not set `SEED_DEMO=true` on a live site with real customers.

## Local production test (what was run)

```
npm ci
npx prisma generate
DATABASE_URL="postgresql://nouser:nopass@127.0.0.1:1/nodb?schema=public" npm run build
PORT=3100 npm run start
```

- Build passed with no database reachable.
- `/`, `/about`, `/features`, `/pricing`, `/contact`, `/terms`, `/privacy`,
  `/login`, `/register`, `/store/sunrise-traders` returned 200.
- `/dashboard` and `/admin` redirected to `/login` without a session.
- `/api/health` returned `{"ok":true,"database":"up"}`.
- Security headers were present (`X-Frame-Options`, `X-Content-Type-Options`,
  `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`,
  `Content-Security-Policy`).
- Sign-in with `owner@demo.np` returned 200 with a session cookie; the session
  endpoint returned the owner, and `/dashboard`, `/dashboard/invoices`,
  `/dashboard/pos`, `/dashboard/reports` returned 200. `/admin` sent the owner
  back to `/dashboard` (role check works).
