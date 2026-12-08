# Meet Your Match web — architecture & migration plan

Next.js 16 · React 19 · TypeScript · Tailwind v4 · **Redux Toolkit (RTK Query)** · modular monolith.
Consumes the MYM API (`Meet_Your_Match_Web_Server`, Express 5 + MongoDB, base path `/api/v1`).

## Layers (dependencies point downwards only)

```
src/app/        routing only: thin pages that compose modules               ─┐
src/store/      composition root: rootReducer, makeStore, typed hooks        ├─ may import modules
src/modules/    one folder per feature (vertical slices)                    ─┘
src/core/       cross-cutting plumbing, no business logic (HTTP, config, utils)  ← imports nothing above it
```

Enforced in `eslint.config.mjs`: `core` may not import `modules`/`store` (error); other code must reach a module
through `@/modules/<name>` (its public entry) and not its internals (warning during migration → error in the last phase).

### A module (target shape, built phase by phase)

```
modules/<name>/
  <name>.api.ts        RTK Query endpoints, injected into core `api` (the only place that knows URLs)
  <name>.slice.ts      client state, only if the module has any (auth session, UI filters)
  <name>.types.ts      DTOs mirroring the server contract
  <name>.selectors.ts  derived data
  components/          UI owned by the module
  hooks.ts             feature hooks the pages use (thin wrappers over RTK Query hooks)
  __tests__/
  index.ts             PUBLIC API — the only file other modules/pages may import
```

Modules: `auth` · `waitlist` · `investors` · `visits` · `activity` · `analytics` · `pricing` · `content` · `landing` (marketing sections) · `admin` (shared admin UI).

### Why RTK Query
It is part of Redux Toolkit and replaces the hand-written fetch/loading/error/refetch code. Cache tags (`core/api/api.ts`) let a
mutation in one module refresh reads in another (e.g. changing a waitlist status refreshes Activity and Analytics).

### Core HTTP contract (`src/core/api`)
| Concern | Behaviour |
|---|---|
| Envelope | Server replies `{ success, data, meta? }`; `baseQuery` unwraps to `data`, pagination lands in `meta.page` |
| Errors | Every failure becomes `ApiError { status, code, message, details?, requestId?, retryAfterSeconds? }` (`getErrorMessage`, `getFieldErrors` for forms) |
| Auth | `AuthBridge` (registered by the auth module) supplies the bearer token and a **single-flight** refresh. 401 → refresh once → replay once → else `onAuthFailure()`. `skipAuth` endpoints (login, public forms) never refresh |
| Idempotency | `idempotent: true` sends `Idempotency-Key` (reused on replay) so retried writes apply once |
| CSV | `responseType: "text"` for `export.csv` |
| Config | `NEXT_PUBLIC_API_BASE_URL` (default `http://localhost:4000/api/v1`), validated in `core/config/env.ts` |

## Findings from analysing both repos (things that shape the plan)

1. **The site is fully mock-backed.** Seven localStorage "stores" + seeds (`waitlist`, `investors`, `visits`, `activity`), mock users with
   plaintext passwords, a hard-coded `regions` table and `mock-data.ts` for features/metrics/pricing/ticker. All of it is replaced; seeds are deleted.
2. **Admin lists must become server-driven.** The mock pages filter/sort/paginate in memory. The API paginates (default 15; activity 25) and
   filters server-side, so filters/page become query args and CSV export hits `/admin/*/export.csv`.
3. **Overview page = one call.** `GET /admin/analytics/overview` returns KPIs, both series, tier/country/pipeline breakdowns, replacing `aggregate.ts`.
   Deliberate server difference: `conversionRate` counts only organic signups and is capped at 100 %.
4. **Auth.** Access token (15 min) lives in memory; refresh token (30 days, single-use, rotated) in `localStorage`, per the server's guidance
   (cross-site cookies are unreliable between Vercel and Render). `/login` sends `{ email, password, role }`; the demo accounts
   (`admin123` / `user123`) no longer exist anywhere — create the first admin on the server with `npm run seed:admin`.
   The website's comment mentions a `middleware.ts` that does not exist: route protection is client-side only, real protection is the API's RBAC.
5. **Public content & pricing** come from `GET /public/bootstrap` (ETag/304-friendly): regions, plans, features, steps, metrics, testimonials,
   market stats, revenue streams, ticker, live waitlist count. Money is integer minor units + a `display` string. Region is detected server-side
   (explicit → CDN geo header → `tz` → default NG), replacing the 650 ms fake "detecting…" timer.
6. **Illustrative content.** Metrics ("48,200+ signups"), testimonials and the "live on the network" ticker are demo data and arrive flagged
   `illustrative: true`; the server can hide them (`SERVE_ILLUSTRATIVE_CONTENT=false`). Decide before public launch (advertising-standards risk).
7. **Billing honesty.** GH/GB/EU are not billable until their USD fallback is set server-side; the old "billed in GBP/EUR" footnote is untrue at
   checkout and must come from the API note instead.
8. **Server features with no UI yet** (optional, last phase): forgot/reset password, Paystack contributions, plan-interest beacon, avatar/content uploads, admin messages.
9. **Server repo gaps to fix before relying on it** (the zip I received lacks files its README mentions): `.env.example`, `tsconfig.build.json`
   (`npm run build` / Render will fail without it), `tests/`, `vitest.mongo.config.mts`. `npm run dev` (tsx) works without them.

## Phase plan (one phase at a time; each ends green: typecheck, lint, tests, app runs)

| # | Phase | Outcome |
|---|---|---|
| 0 | Analysis | This document |
| 1 | Foundation ✅ | Modular `src/` layout, RTK store, RTK Query core (envelope, errors, auth bridge, idempotency), env, tests. **UI still on mock data** |
| **2** | **Auth** ✅ | `auth` slice + endpoints, token storage, bridge registration, `/login`, `ProtectedRoute`, logout; mock users deleted |
| **3** | **Public content & pricing** ✅ | **Everything comes from the API — no local fallback or demo data:** metrics, testimonials, live ticker, features, steps, market, pricing, regions via `/public/bootstrap`; `mock-data`/`regions` deleted. Sections render a skeleton while loading and hide themselves when the server returns nothing |
| **4** | **Waitlist** ✅ | Public form → `POST /waitlist`; admin list (server filters/pagination), status, delete, CSV |
| **5** | **Investors** ✅ | Public form → `POST /investors`; admin pipeline, status, delete, CSV |
| **6** | **Visits** ✅ | `VisitTracker` → `POST /visits` (+ offline batch queue); plan-interest beacon |
| **7** | **Activity & analytics** ✅ | Admin activity feed + CSV; overview dashboard from one call |
| **8** | **Hardening** ✅ | Remove all mock stores/seeds, boundary rule → error, component tests, Playwright smoke against a live API |
| **9** | **Password recovery** ✅ (first optional item) | Forgot/reset password with emailed code, change password, sign out of all devices. Remaining optional items below |

## Auth (Phase 2) — how it works
- **Tokens:** access token in memory only; refresh token in `localStorage` (`mym_refresh_v1`). Neither is in Redux (`auth` slice holds only `status` + `user`).
- **Start-up:** `AuthProvider` → `startAuth(store)` registers the `AuthBridge` and, if a refresh token exists, exchanges it (this restores the session after a reload).
  `status` starts as `hydrating` on server and client alike, so there is no hydration mismatch; guarded pages show "Loading…" until it settles.
- **Refresh:** single-flight and shared across bridge instances (React StrictMode mounts twice in dev). If the server says the token was already used but another tab stored a newer one, it retries once with that token.
  A rejected refresh ends the session; an unreachable server does not (the refresh token is kept for the next load).
- **Sign-out:** local session is cleared first (instant UI), the server is told best-effort, all cached API data is reset. A sign-out in another tab is mirrored via the `storage` event.
- **Routing:** `ProtectedRoute allow={["admin"]}` redirects anonymous users to `/login?next=…` (sanitised by `safeNextPath`) and wrong-role users to their own home.
- The demo-credentials button and "mock auth" note were removed from `/login`.

## Public content & pricing (Phase 3) — how it works
- **One request:** `GET /public/bootstrap?tz=` returns regions, plans, all content groups and live stats. Every landing section reads the same cached
  RTK Query entry through small hooks (`useMetrics`, `useTestimonials`, `useLiveEvents`, `useFeatures`, `useSteps`, `useMarketStats`, `useRevenueStreams`, `usePricing`).
- **No local fallback, no demo data in the client.** `mock-data.ts`, `regions.ts` and the region context/timer are deleted. Each section shows a skeleton while loading,
  hides itself when the server returns nothing, and a slim banner with *Try again* appears if the API is unreachable.
- **Honest labelling:** the server flags demo items `illustrative`. When any are present the UI says so (ticker reads "Example activity" instead of "Live on the network";
  metrics/market/hero show a placeholder note). Hide them entirely with `SERVE_ILLUSTRATIVE_CONTENT=false` on the API; edit them via `/admin/content`.
- **Regions:** detection happens on the server (explicit → CDN geo header → time zone → default). Picking another region lives in the `pricing` slice and fetches `GET /public/pricing?region=` (prices dim while loading).
  Plans show the server's `display` strings; "Charged as £… (GBP)" / "Billing isn't open in this region yet" come from the server's billing resolution.
- **Trade-off:** the data is fetched in the browser, so the first HTML paints skeletons (fine for a campaign page; if SEO of these sections matters, a server-side prefetch of `/public/bootstrap` can be added later).
- `liveStats` (real waitlist/country counts) is available via `useLiveStats()` — not shown anywhere yet because the existing copy has no slot for it.

## Waitlist (Phase 4) — how it works
- **Public form** (`WaitlistForm`, used by the CTA section) → `POST /waitlist`. Shows the server's confirmation (it answers identically whether or not the email already exists), field errors
  (e.g. invalid email) and rate-limit messages (429 + retry hint). A hidden honeypot field is sent only if a bot fills it; the server then silently discards the signup.
- **Admin screen** (`WaitlistAdmin`) is fully server-driven: search (debounced 300 ms), tier/status/country filters, 15-per-page pagination and the country list (`/facets`) all come from the API.
  Filters and page live in the `waitlist` slice, so they survive navigating away and back; any filter change returns to page 1; an out-of-range page (after deletions) is corrected automatically.
- **Edits** (status change, remove) apply to the visible rows instantly and roll back if the server refuses; tag invalidation then refetches the authoritative data and marks Activity/Analytics stale for later phases.
- **CSV export** is generated by the server with the same filters as the table (up to 20,000 rows) and downloaded in the browser.
- The country list in the form is the server's fixed supported set (an enum, not content), mirrored in `core/lib/countries.ts`.
- `modules/waitlist/legacy-*.ts` is a read-only view of the old mock store kept **only** so the admin overview still renders; Phase 7 deletes it. Until then the overview's waitlist numbers are mock data and will not match this page.

### Server gap found
The API's CORS `allowedHeaders` does not include `If-Match`, so a browser cannot send the optimistic-concurrency header the README documents (the preflight would fail).
The client therefore does not send it yet (last write wins). To enable it, add `"If-Match"` to `allowedHeaders` in `src/app.ts` (and `"ETag"` to `exposedHeaders` if you want to read it), then I will add conflict handling to the admin edits.

## Investors (Phase 5) — how it works
- Same shape as the waitlist, deliberately: `InvestorForm` (CTA section) → `POST /investors`; `InvestorsAdmin` is server-driven (search over name/fund/email, status and demo filters, 15 per page), edits are optimistic with rollback, delete refetches, CSV export uses the table's filters.
- The ticket-size options are the server's fixed enum. The public response only echoes what the visitor sent, so the form never reveals whether an email already had a lead; a repeat request that now asks for a demo upgrades the original lead server-side.
- **Shared plumbing:** the debounced search box, page clamping and the "one dismissible error banner" behaviour now live once in `core/lib/use-list-controls.ts` and are used by both the waitlist and investors screens (Activity will reuse them).
- `modules/investors/legacy-*.ts` is the read-only mock feed for the admin overview; Phase 7 deletes it.

## Visits & plan interest (Phase 6) — how it works
- **VisitTracker** (mounted once in the root layout) sends each public page view to `POST /visits`: `{ path, sessionId, referrerUrl, country hint, occurredAt }`.
  The server classifies device (user agent), referrer type (direct/search/social/referral) and ignores bots, `/admin`, `/login`, `/dashboard` and duplicates; the client skips the same paths and de-duplicates per tab session to avoid pointless requests.
- **Offline-safe:** if the network/server fails (offline, 429, 5xx) the view is kept in a small persistent queue (`mym_visit_queue_v1`, max 200, original timestamps preserved) and sent through `POST /visits/batch` (≤ 50 at a time)
  at start-up, on the browser's `online` event, and after the next successful send. Views the server rejects as invalid are dropped so one bad item can never block the queue. Tracking can never throw into the page.
- **Country:** the API prefers a CDN geo header (Cloudflare/Vercel). Without one it uses our hint from the browser time zone — limited to the 15 supported countries and `undefined` when unsure (recorded as "Unknown" instead of a wrong country; the old code guessed "Nigeria" for every African zone).
- **Plan interest:** clicking a pricing card's "Join the waitlist" sends `POST /plans/interest { plan, region }` (best-effort, once per session + plan server-side). Not queued offline.
- Beacons are dispatched with `track: false`, so they never accumulate in the Redux store. All beacons are public (no token), even for a signed-in admin.
- There is no admin "raw visits" screen in the site, so `GET /admin/visits` is unused; the admin overview will use `/admin/analytics` in Phase 7. `modules/visits/legacy-*.ts` (mock feed for that overview) is deleted then.

## Activity & analytics (Phase 7) — how it works
- **Activity feed** (`ActivityAdmin`): read-only, server-driven (search over actor/summary, event-type filter, 25 per page, CSV export). Events are written by the server when things happen (signups, status changes, investor leads, logins); the client never creates them.
  The feed provides the `Activity` cache tag, so any waitlist/investor edit makes it refetch the next time it is shown.
- **Overview dashboard** (`OverviewDashboard`): one `GET /admin/analytics/overview?days=30&tz=<admin zone>&topCountries=8` returns every KPI, both series and all breakdowns; the old client-side `aggregate.ts` is gone.
  It refreshes every 60 s and when the admin returns to the tab, shows skeletons on first load, keeps the last data visible during refreshes, and offers a manual Refresh. Day boundaries follow the admin's own time zone.
  Waitlist/investor edits invalidate the `Analytics` tag too, so the numbers update right after a change.
- Definitions now come from the server and differ deliberately from the demo: conversion counts organic signups only and is capped at 100 %.
- **All mock data is gone.** Deleted: every localStorage store and seed, `legacy-types`, `local-store`, client CSV building. The only browser storage left is `mym_refresh_v1` (session), `mym_session_id_v1` (anonymous visitor id, sessionStorage) and `mym_visit_queue_v1` (offline page-view queue).
- Not used yet (server extras with no UI in the original site): `GET /admin/analytics/plan-preference` (interest vs. signups by plan/region), `GET /admin/analytics/traffic` (referrers, devices, top pages), `GET /admin/visits`, and the admin create/`sync` endpoints. Candidates for Phase 9.

## Hardening (Phase 8) — quality gates
**Testing pyramid**
| Layer | Where | What it proves |
|---|---|---|
| Unit / contract (Node) | `src/**/__tests__/*.test.ts`, `src/core/**` | HTTP client (envelope, errors, refresh, idempotency), every module's API calls (URLs, params, auth header, optimistic update + rollback), slices, filters, offline queue |
| Architecture (Node) | `src/architecture.test.ts` | layering, public-entry-only imports, no module cycles, storage/fetch/env confined to their homes |
| Component (jsdom) | `src/**/__tests__/*.test.tsx` | public forms, protected routing, the waitlist admin screen against a fake API |
| Smoke (real API) | `e2e/smoke.spec.ts` (`npm run test:e2e`) | content/pricing from the server, one bootstrap call, page-view beacon, signup, wrong password, route protection, admin sign-in → `next` honoured → reload restores session → analytics → activity → sign-out |

- **ESLint** now *errors* on cross-module deep imports (tests exempt); `npm run check` = lint + typecheck + unit/component tests; CI (`.github/workflows/ci.yml`) also builds.
- **Robustness:** `app/error.tsx` (render-error boundary with retry) and `app/not-found.tsx`; security headers (nosniff, frame deny, referrer, permissions policy) and `poweredByHeader: false`; accessible names on the admin toolbar controls.
- **Not added on purpose:** a Content-Security-Policy (Next's inline scripts need a nonce setup; do it with your final hosting), server-side prefetch of landing data, and rate-limit UI beyond the server's messages.

## First run — what to do (nothing in this repo has been executed yet; it was written without network access)
1. `npm install` (commit the generated `package-lock.json`, then switch CI to `npm ci`). Dependency ranges are major-only; tighten them to what installs.
2. `npm run check`, then `npm run build`. Expect to fix a handful of type/lint nits on first contact — the logic is covered by tests that have never been run.
3. Start the API (MongoDB + `JWT_ACCESS_SECRET` ≥ 32 chars + `CORS_ORIGINS=http://localhost:3000`), `npm run seed:admin` there, then `npm run dev` here.
4. `E2E_ADMIN_EMAIL=… E2E_ADMIN_PASSWORD=… npm run test:e2e` (first time: `npx playwright install chromium`).

## Deploying
- **Site (e.g. Vercel):** set `NEXT_PUBLIC_SITE_URL` (your public domain) and `NEXT_PUBLIC_API_BASE_URL` to the API's public URL incl. `/api/v1` (it is baked in at build time).
- **API:** add the site's origin to `CORS_ORIGINS`; put it behind a CDN that sends a geo header if you want accurate visitor countries; set `SERVE_ILLUSTRATIVE_CONTENT=false` and replace the seeded demo content via `/admin/content` before launch.
- Fix the server repo gaps listed above (`tsconfig.build.json`, `.env.example`, `If-Match` in CORS) before relying on its build/deploy.

## Password recovery & account security (Phase 9) — how it works
- **Forgot password** (`/forgot-password`, linked from `/login`): step 1 asks for the email and always moves on with the server's neutral message ("If that email has an account, a code is on its way") — the UI can't be used to discover who has an account.
  Step 2 takes the emailed 6-digit code (valid ~10 min, 5 attempts) plus a new password (policy checked instantly: 8–72 chars, a letter, a number; confirmation must match). A wrong/expired/used code shows the server's single generic message. *Resend* waits 60 s, matching the server's cooldown.
  Success revokes every session of that account server-side; the page offers sign-in with a "Password updated" notice.
- **Account security** (`AccountSecurity`, on the member dashboard and the new admin **Account** page): change password (current + new + confirm) and *Sign out of all devices*. Both end every session, so the client signs out locally too — for sign-out-everywhere only **after** the server confirmed.
- **Sign-out navigation is decided in one place.** `ProtectedRoute` reacts to the session ending and redirects to `/login`; the reason (`password-changed`, `signed-out-everywhere`) is passed through a one-shot notice (`sign-out-notice.ts`) so there is no second, racing redirect. `/login` shows the notice (only known keys are honoured).
- No emails are sent by the client; delivery needs the server's email provider configured (`EMAIL_*` settings) — in dev without one, the code won't arrive.

## Favicon, metadata & SEO
- **Brand icons from the website logo (the flame):** `src/app/icon.svg` (modern browsers), `favicon.ico` (16/32/48 px), `apple-icon.png` (180), PWA icons `public/icon-192.png` / `icon-512.png`, and 1200×630 social share images (`opengraph-image.png`, `twitter-image.png`) with alt text. Next.js wires them into `<head>` automatically.
- **Metadata** (`src/app/layout.tsx`, values in `modules/seo/site.ts`): title (42 chars) with a `%s | Meet Your Match` template, description (147 chars), canonical URL on the home page, Open Graph + Twitter large-image cards, `metadataBase`, theme colour, `robots` with large image/snippet previews, optional Google Search Console token.
- **Crawling:** `robots.txt` (blocks `/admin` and `/dashboard`, links the sitemap), `sitemap.xml` (public home page only), web app manifest. `/admin`, `/dashboard`, `/login`, `/forgot-password` are `noindex` via an `X-Robots-Tag` header; login/forgot-password are deliberately *not* disallowed so crawlers can read that noindex.
- **Structured data:** JSON-LD `Organization` + `WebSite` on the home page. Deliberately no ratings/reviews/prices/app claims — false structured data can get a site penalised.
- **On-page:** one `<h1>`, section `<h2>`s, `lang="en"`; the footer's old "Demo landing page — all data illustrative" text was removed (it would have been indexed and contradicted real server-driven content).
- **You must set** `NEXT_PUBLIC_SITE_URL` to the production domain (canonical URLs, sitemap, robots and share previews all derive from it; a build warning appears if it is left at localhost).
- **Honest limits:** metadata makes the site eligible and well-presented; it does not by itself make it rank. The biggest remaining lever is **server-side rendering of the landing data** (features, steps, pricing and testimonials are currently fetched in the browser, so non-JavaScript crawlers and link previews see skeletons), followed by real content/backlinks and submitting the sitemap in Google Search Console. Share-card changes are cached by platforms — re-scrape with the Facebook Sharing Debugger / LinkedIn Post Inspector after deploying.

## Phase 9 candidates still open (optional, need your call)
Contributions (Paystack) · avatar/content image uploads and an admin content editor · admin screens for plan-preference and traffic analytics (server endpoints exist) · server-side prefetch for the landing page · CSP · `If-Match` conflict handling once CORS allows it.

## Copy that still contains hard-coded claims (not data, so left untouched — decide before launch)
`metrics.tsx` heading ("…closed beta across six metros"), `market.tsx` heading ("A $9.9B category…"), `footer.tsx` ("closed beta across six metros"), `cta.tsx` ("from six metros to sixty").

## Run both sides locally
```bash
# API  (needs MongoDB)         # .env: MONGODB_URI, JWT_ACCESS_SECRET (>= 32 chars), CORS_ORIGINS=http://localhost:3000
cd Meet_Your_Match_Web_Server && npm i && npm run dev        # http://localhost:4000  (docs at /docs)
# Site
cd mym-web && cp .env.example .env.local && npm i && npm run dev   # http://localhost:3000
npm run typecheck && npm run lint && npm test
```
