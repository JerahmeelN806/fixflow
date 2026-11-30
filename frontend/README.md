# FixFlow frontend

Install dependencies with `pnpm install`, then start the development server with `pnpm dev`.

The Vite dev server runs on port 5173 and proxies `/api` requests to the local backend at `http://localhost:4000`. The browser only calls relative `/api/...` URLs, so cookie sessions remain handled by the backend.
