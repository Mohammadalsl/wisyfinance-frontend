# Frontend Production Environment Setup

This frontend is a Next.js app. The runtime behavior of many features is controlled via environment variables.

## Required variables (before going to production)

1. `NEXT_PUBLIC_API_BASE_URL`
   - Set to your public Django API origin (e.g. `https://api.example.com`)
   - Required for production builds and for production runtime (the app does **not** fall back to `http://127.0.0.1:8000` in production).
2. `NODE_ENV`
   - Must be `production` for production builds and deployment.

## Warning: `NEXT_PUBLIC_*` variables are build-time (Next.js behavior)

In Next.js, `NEXT_PUBLIC_*` values are embedded into the client bundle at build time.

Practical guidance:
- Set `NEXT_PUBLIC_API_BASE_URL` (and any other `NEXT_PUBLIC_*`) in the environment used for `next build`.
- Keep the same values at runtime for the deployed container/server unless you intentionally rebuild.

## Dev flags: ensure they stay OFF in production

These variables should not be enabled in production:
- `NEXT_PUBLIC_DEV_BYPASS_AUTH`
- `NEXT_PUBLIC_DEBUG_TERMINAL_LOG`
- `NEXT_PUBLIC_ENABLE_DEV_TOOLS`
- `NEXT_PUBLIC_DEV_MODE`
- `NEXT_PUBLIC_SHOW_DEV_TOOLS`

Although the code also guards dev behaviors with `NODE_ENV`, the safest operational posture is to keep these variables set to `false` (or unset) in production.

## Notes on templates

Do not commit any real `.env.production` file with secrets.

Use:
- `.env.production.example` for a safe, shareable template in the repo
- a local `.env.production` (or deployment platform env vars) for real values

For deployment, use your platform’s secret store / environment configuration mechanism rather than committing env files.
