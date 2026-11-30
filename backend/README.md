# FixFlow backend

## Deployment

Deploy this directory to Render as a Node web service with `backend` as the root directory. Configure these environment variables in Render:

```text
NODE_ENV=production
DATABASE_URL=<hosted PostgreSQL connection string>
ALLOWED_ORIGINS=https://<vercel-url>
TRUST_PROXY=2
SESSION_TTL_DAYS=7
LOG_LEVEL=info
```

Render Build Command: `pnpm install --frozen-lockfile && pnpm build`

Render Start Command: `pnpm start`

Use `GET /api/v1/health` as the Render health check. It is public and does not access the database.

For hosted migrations, create a Neon project, copy its **direct** connection string, then run locally from `backend`:

```powershell
pnpm db:migrate:hosted
```

The script keeps the connection string in process memory only and runs `prisma migrate deploy` followed by `prisma migrate status`. Every new migration needs the same command around each deploy. Do not use `migrate dev` or `migrate reset` against a hosted database.
