# FixFlow frontend

Install dependencies with `pnpm install`, then start the development server with `pnpm dev`.

The Vite dev server runs on port 5173 and proxies `/api` requests to the local backend at `http://localhost:4000`. The browser only calls relative `/api/...` URLs, so cookie sessions remain handled by the backend.

## Deployment

Deploy this directory to Vercel with `frontend` as the root directory and `pnpm build` as the build command. Before deploying, replace the clearly marked Render URL placeholder in `vercel.json`. The rewrite keeps all browser API calls relative to `/api/...` and forwards them to the Render backend.
