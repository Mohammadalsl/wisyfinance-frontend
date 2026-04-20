# DEBUG / development lockdown report

Generated as part of a production-safety pass on the WisyFinance payments frontend and the WisyFinance Django API. If your deployed backend lives elsewhere, port the same settings changes to that repository’s `config/settings.py` (or equivalent).

## Summary

| Area | Status |
|------|--------|
| Frontend production build (`NODE_ENV=production`) | Dev bypass, dev tools UI, and dev terminal logging flags are **forced off** even if `NEXT_PUBLIC_*` were mis-set. |
| Frontend dev-only API routes | `/api/debug/env` and `/api/devlog` return **404** outside `NODE_ENV=development`. `/api/market-movers` and `/api/market-stats` were already dev-only (404 in production). |
| Partner portal mock data | Shown **only** when `devBypassEnabled` is true (development + `NEXT_PUBLIC_DEV_BYPASS_AUTH=true`). Otherwise missing token → **redirect to login** (fixes infinite loading in `PartnerShell` when token absent). |
| Trader contact-us | If session claims no real token and dev bypass is off → **redirect to login**. |
| Backend `ENVIRONMENT=production` | **`DEBUG=True` is rejected** at startup (`ImproperlyConfigured`). |
| Backend API renderers | When `DEBUG=False`, **JSON only** (no DRF browsable HTML). |
| Backend OTP / dev-last-otp | Already gated: `dev-last-otp` URL registered **only if `settings.DEBUG`**. OTP stdout only in `config/otp_debug.py` when `DEBUG`. |

## Frontend changes made

- `app/_lib/runtime.ts` — `isProductionBuild`; all dev flags require `!isProductionBuild` and `isDev`.
- `app/_lib/devlog.ts` — `fetchTraderDevOtpToTerminal` returns immediately when `NODE_ENV === "production"`.
- `app/partner/(portal)/_components/PartnerShell.tsx` — no token and no dev bypass → `router.replace("/partner/login")` and end loading (no infinite spinner).
- `app/partner/(portal)/integration/page.tsx`, `home/page.tsx`, `webhooks/page.tsx`, `developers/page.tsx` — mock branches only if `devBypassEnabled`; else redirect to login.
- `app/trader/(portal)/contact-us/page.tsx` — safeguard redirect when not dev bypass and no real token.

## Backend changes made (Django API)

File: `config/settings.py`

1. After `DEBUG = ...`, if `ENVIRONMENT == "production"` and `DEBUG` is true → raise `ImproperlyConfigured`.
2. If `not DEBUG` → `REST_FRAMEWORK["DEFAULT_RENDERER_CLASSES"]` = JSON only.

Existing protections (verified, not modified): `NAFATH_USE_MOCK` requires `DEBUG`; `apps/traders/auth_urls.py` appends `dev-last-otp/` only when `DEBUG`; email console backend only when `DEBUG`; Spectacular `SERVE_PERMISSIONS` tightened when `not DEBUG and not RELAX_LOCAL_HTTP`.

## Dev-only behaviors (how they are guarded)

| Behavior | Guard |
|----------|--------|
| Trader/partner portal without token (mock UI) | `devBypassEnabled` (frontend) |
| Dev banner (trader/partner) | `devToolsUiEnabled && devBypassEnabled && !hasRealToken` |
| OTP “جلب آخر OTP” button | `devToolsUiEnabled` (frontend) |
| Dev terminal API logging + devlog POST | `devLogEnabled` + `NODE_ENV=development` for route |
| `fetchTraderDevOtpToTerminal` | `devLogEnabled` + not production (client) |
| Backend OTP print / dev-last-otp | `settings.DEBUG` |

## Environment variables (required for real production)

### Frontend (build/runtime)

- Do **not** set in production: `NEXT_PUBLIC_DEV_BYPASS_AUTH`, `NEXT_PUBLIC_DEBUG_TERMINAL_LOG`, `NEXT_PUBLIC_ENABLE_DEV_TOOLS`, `NEXT_PUBLIC_DEV_MODE`, `NEXT_PUBLIC_SHOW_DEV_TOOLS` (must be absent or not `"true"`).
- Set as appropriate: `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_CONFIG_PATH`, `NEXT_PUBLIC_MARKET_STATS_PATH`, `NEXT_PUBLIC_REFRESH_PATH`, etc.

### Backend (Django)

- **Required:** `ENVIRONMENT=production`, `DEBUG=False`, strong `SECRET_KEY`, `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS` (for HTTPS admin/API), real `EMAIL_*` or provider.
- **TLS (when not using runserver / local relax):** `SECURE_SSL_REDIRECT`, HSTS, secure cookies — already env-driven via `BROWSER_TLS_RELAXED` logic in `settings.py`.
- **Behind reverse proxy:** `USE_TLS_PROXY_HEADERS=true` when terminating TLS at proxy.

## Verification performed

- `npm run build` (frontend): **passed** after changes.
- Full manual E2E of all 14 backend + 9 frontend checklist items: **not executed in this session** (requires running stack + credentials). Use `npm run verify:backend` for basic API presence checks.

## Manual actions

1. Confirm the **same** `settings.py` edits are applied to the backend repository you actually deploy.
2. Run Django with `ENVIRONMENT=production` and `DEBUG=False` on a staging host and smoke-test auth, partner integration, funding, webhooks.
3. Ensure production frontend build uses `NODE_ENV=production` (default for `next build` / hosting).

## Confirmation

- **Frontend:** With a standard production Next.js build, dev bypass / dev tools / devlog client paths are **off**; partner mock pages **do not** appear without explicit dev bypass.
- **Backend (patched tree):** `DEBUG=True` is **disallowed** when `ENVIRONMENT=production`; browsable API is **off** when `DEBUG=False`.
- **OTP:** Not returned via normal auth serializers; dev-last-otp and stdout OTP require **`DEBUG=True`** in the audited backend.
