# Frontend session and token storage

## Current model

- **Access tokens (JWT)** are stored in `localStorage` under `trader_access`, `partner_access`, and backoffice keys (`backoffice_access`, `admin_access`).
- **Refresh tokens** are stored in **`sessionStorage`** (`trader_refresh`, `partner_refresh`). They no longer persist in `localStorage`; any legacy `localStorage` refresh value is migrated once into `sessionStorage` and removed. Closing all tabs ends the session unless the user signs in again.
- Pre-auth OTP context uses `sessionStorage` only.

## Risk: XSS and `localStorage`

Any script that runs in the page context (XSS) can read `localStorage` and `sessionStorage` for that origin. **Refresh tokens in `sessionStorage` reduce exposure** (not shared across tabs, cleared when the tab is closed) but do **not** remove XSS risk while the tab is open.

**Access tokens remain in `localStorage`**, so a full cookie-based or BFF session (httpOnly `Secure` cookies, short-lived access) is the long-term hardening target. That requires coordinated backend changes.

## What we avoid

- Tokens are **not** written to React state for display, **not** logged in production devtools paths, and **not** included in URLs. Dev-only logging uses path-based allowlists and redacts keys matching token/secret patterns (`app/_lib/devlog.ts`).

## Logout and 401 handling

Always clear tokens through `clearTraderTokens` / `clearPartnerTokens` / backoffice equivalents so both storage locations are cleared where applicable.
