This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

**Note for Windows users:** If you encounter Turbopack errors (e.g., "Unable to write SST file"), the dev scripts are configured to use Webpack instead. If issues persist, you can manually use `next dev --webpack`.

### Dev terminal logging (QA)

When `NODE_ENV=development` and `NEXT_PUBLIC_DEBUG_TERMINAL_LOG=true` (see `.env.local`), selected API calls and trader dev OTP are forwarded to the **Next.js dev server terminal** via `POST /api/devlog`. Secrets (`access`, `refresh`, `password`, `secret`, `iban`, etc.) are redacted. OTP appears in the `[DEV OTP][TRADER]` line and is redacted in verify-otp API request/response logs. **Do not set this flag in production.**

### Developer UI vs staging-like local (`app/_lib/runtime.ts`)

- **`NEXT_PUBLIC_ENABLE_DEV_TOOLS=true`** (aliases: `NEXT_PUBLIC_DEV_MODE`, `NEXT_PUBLIC_SHOW_DEV_TOOLS`) — **required** (with `npm run dev`) to show: portal dev banners, trader OTP “جلب آخر OTP” lab button, and similar chrome. If unset/false, the app stays visually close to production while still on localhost.
- **`NEXT_PUBLIC_DEV_BYPASS_AUTH=true`** — only affects **auth/mock** (entering portals without tokens in development). It does **not** show banners or the OTP lab button unless dev tools are also enabled.
- **`NEXT_PUBLIC_DEBUG_TERMINAL_LOG=true`** — server-terminal logging only; does **not** show the OTP lab button by itself.

### Production deployment (security)

- **Never** set `NEXT_PUBLIC_DEV_BYPASS_AUTH`, `NEXT_PUBLIC_DEBUG_TERMINAL_LOG`, or any dev-tools flag (`NEXT_PUBLIC_ENABLE_DEV_TOOLS`, etc.) to `"true"` in production. Dev auth bypass, terminal logging, and dev chrome are off when `NODE_ENV=production`, but omitting those variables avoids confusion and leaks in tooling.
- Local-only Next routes (`/api/devlog`, `/api/config`, `/api/market-stats`, `/api/market-movers`, `/api/debug/env`) return **404** in production builds.
- Public config/market data uses the backend only in production (`fetchPublicJson`); local mock routes are not called.

**Minimal production env (example):** `NEXT_PUBLIC_API_BASE_URL` (your API origin). Do not use any `VERIFY_*` or dev-bypass variables in production.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
