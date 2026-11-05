# CountryDrive Vendor

The Vendor dashboard is a React single-page application built with Vite. Its existing dashboard, authentication, KYC, vehicle, booking, earnings, and support workflows call the CountryDrive backend at `/api/v1`.

## Development

Run the backend on port `4000`, then start the Vendor app:

```bash
npm install
npm run dev
```

Vite serves the app at `http://localhost:5175`, proxies `/api/v1` to `http://127.0.0.1:4000`, and provides the storage upload proxy required by MinIO presigned uploads.

## Production

Build and run the SPA with its lightweight Node server:

```bash
npm run build
npm start
```

The server serves `dist`, supports client-side route fallback, proxies `/api/*` to the backend, and retains the MinIO storage upload proxy. Set `PORT` or `API_PROXY_TARGET` to override its defaults.

## Source layout

- `src/App.tsx`: Vendor dashboard and tab orchestration.
- `src/components/`: Dashboard tabs, dialogs, and navigation.
- `src/lib/api.ts`: Vendor authentication and backend API client.
- `server/`: Node-only upload proxy used in development and production.
