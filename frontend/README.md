# Frontend

See the repository README for the complete setup and workflows.

```powershell
bun install --frozen-lockfile
npm run dev
npm test
npm run lint
npm run build
```

Node 24+ is needed for the test runner's native TypeScript support. Bun 1.3.5 can also run the production build with `bun --bun run build`.

The API defaults to `/api/v1`; Vite proxies this path to `127.0.0.1:8080`. A separate API origin can be configured with `VITE_API_URL` at build time. The production nginx image serves client routes and proxies API requests on the same origin.

The theme uses charcoal (`#1e1e1c`) and warm beige (`#d8cbb3`) as its primary colors, with blue (`#2f6bff`) for primary buttons, selected controls, and focus states. Light and dark modes use warm neutral surfaces, with darker or lighter blue shades for readable text links. Success, warning, and error states retain their semantic colors. Theme tokens and shared styles live in `src/index.css`.
