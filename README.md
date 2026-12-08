# 🎅 Secret Santa

A small, secure Secret Santa app for an office team. **Next.js 16 (App Router, TypeScript)** · **Supabase Postgres** · **Vercel**.

- The organiser creates an event, adds names, clicks **Generate Pairs** and copies each person's secret link into Teams.
- Each person opens their link, fills a wishlist (up to 5 items) and clicks **Reveal** to see who they're gifting, along with that person's wishlist and Amazon.in / Flipkart / Myntra search links capped at the budget.
- No logins, no emails, no phone numbers. No third-party scripts, fonts or CDNs, so it works behind corporate proxies.
- Festive UI: twinkling garland, layered snowfall, a gift box that shakes, pops its lid and lifts out a name card, plus confetti. A progress tracker, a countdown to the exchange, and a **Hide name** button for nosy office neighbours. Everything calms down for `prefers-reduced-motion`.

---

## How it works

### Pages
| Route | Who | What |
|---|---|---|
| `/admin` | Organiser | Password login, list of events, create an event |
| `/admin/events/[id]` | Organiser | Add/remove names, generate/regenerate/reset pairs, copy links, regenerate one link, status table, danger zone |
| `/s/[token]` | Participant | Greeting, wishlist editor, reveal animation, match + wishlist + shopping links |

### Database schema (`supabase/migrations/0001_init.sql`)

```
events            id, name, budget_inr, exchange_date, pairs_generated_at, created_at
participants      id, event_id → events, name, token_hash (SHA-256, unique), token_encrypted (AES-GCM),
                  opened_at, revealed_at, wishlist_updated_at, created_at
wishlist_items    id, participant_id → participants, position (0–4 ⇒ max 5), title, note, url (http/https only)
assignments       event_id → events, giver_id (PK) → participants, receiver_id (UNIQUE) → participants,
                  CHECK giver_id <> receiver_id
rate_limits       key (PK), count, window_start
```

Postgres functions (callable only by `service_role`): `replace_assignments` and `reset_assignments` (atomic draw/reset, which also clears reveals), `replace_wishlist` (atomic save), and `rate_limit_hit` (fixed-window limiter).

### Assignment: Sattolo's algorithm
`src/lib/assignment.ts` builds a **single random cycle** over all participants using `crypto.randomInt`. Because everyone sits in one cycle of length *n*:
- nobody draws themselves,
- everyone gives exactly once and receives exactly once,
- there are no mutual pairs (A→B and B→A) when *n* ≥ 3.

It needs at least 3 people, runs only on the server, and the result is stored in `assignments`. The participant API returns **only that participant's receiver**. The full list is never sent to a browser, except through the admin danger zone after the password is entered again.

### Security
- **All DB access is server-side** with the Supabase service-role key (`import "server-only"` guards). RLS is enabled and forced on every table with **no policies**, and all grants are revoked from `anon`/`authenticated`, so the public API exposes nothing even if the anon key leaks.
- **Secret links** use 32 random bytes from the OS CSPRNG (43-char base64url). The DB stores the **SHA-256 hash** for lookups. So the admin can copy links again, it also stores an AES-256-GCM ciphertext encrypted with a key derived from `APP_SECRET`, which exists only in Vercel. A DB dump alone does not reveal any link.
- **Rate limiting** is Postgres-backed, so it works across serverless instances:
  - token route: 60 requests/min per IP, plus 10 unknown-token attempts per 15 min per IP
  - admin password: 5 failures per 15 min per IP, 50 per hour globally
- **Admin session**: an HMAC-signed, `HttpOnly`, `Secure`, `SameSite=Strict` cookie (`__Host-` prefix) that lasts 8 hours. Changing `ADMIN_PASSWORD` or `APP_SECRET` logs everyone out. Password checks are constant-time.
- **Input handling**: text is normalised, control/bidi characters and `<>` are stripped, and lengths are capped. URLs must be absolute `http(s)` with no credentials, and are checked in the app, the DB (CHECK constraint) and again at render. All external links use `target="_blank" rel="noopener noreferrer nofollow"`.
- **Headers**: a per-request nonce CSP (`script-src 'nonce-…' 'strict-dynamic'`, `frame-ancestors 'none'`, `connect-src 'self'`), `X-Frame-Options: DENY`, **`Referrer-Policy: no-referrer`** (tokens never leak to shops), HSTS, `nosniff`, a locked-down Permissions-Policy, and `Cache-Control: no-store` on `/s` and `/admin`.
- **No indexing**: `<meta name="robots" content="noindex,nofollow">`, an `X-Robots-Tag` header, and a `robots.txt` that disallows everything.
- **Link previews**: Teams unfurls links. "Opened link" is recorded by a call from the browser after the page loads, so preview bots don't flip it to yes.

---

## Setup

### 1. Create a Supabase project
1. Go to <https://supabase.com> → **New project**. The Mumbai (`ap-south-1`) region is closest for an Indian team.
2. Wait for it to finish provisioning.

### 2. Run the migration
1. In the Supabase dashboard open **SQL Editor** → **New query**.
2. Paste the entire contents of `supabase/migrations/0001_init.sql` and click **Run**. You should see "Success. No rows returned".
3. Optional check: **Table Editor** should list `events`, `participants`, `wishlist_items`, `assignments` and `rate_limits`, each marked "RLS enabled".

> With the Supabase CLI instead: `supabase link --project-ref <ref>` then `supabase db push`.

### 3. Collect your keys
In **Project Settings → API** (or **API Keys**), copy:
- **Project URL** → `SUPABASE_URL`
- **service_role** secret key (or the new `sb_secret_…` key) → `SUPABASE_SERVICE_ROLE_KEY`

⚠️ The service-role key bypasses RLS. Put it only in server env vars, never in a `NEXT_PUBLIC_*` variable, and never commit it.

### 4. Run locally (optional)
```bash
npm install
cp .env.example .env.local     # then fill in the values
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"   # paste as APP_SECRET
npm run dev                    # http://localhost:3000/admin
npm test                       # assignment + validation tests
```

### 5. Deploy to Vercel
1. Push this repo to GitHub.
2. In <https://vercel.com/new>, import the repo. The framework is detected as Next.js, so keep the default build settings.
3. Under **Environment Variables**, add these four for Production (and Preview if you use it):

   | Name | Value |
   |---|---|
   | `SUPABASE_URL` | your project URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | service-role / secret key |
   | `ADMIN_PASSWORD` | a long passphrase |
   | `APP_SECRET` | 32+ random chars (command above) |
4. Click **Deploy**, then open `https://<your-app>.vercel.app/admin`.

> Keep `APP_SECRET` stable. If you change it, existing links can't be shown in the admin any more (they still work for participants). Use **New link** for each person to re-issue them.

### 6. Run your exchange
1. `/admin` → log in → **Create event** (name, budget in ₹, date).
2. Paste names, one per line → **Add participants**.
3. **🎲 Generate Pairs** (needs 3 or more people).
4. Click **Copy link** for each person and send it to them privately on Teams.
5. Or click **📋 Copy all links** to copy every "Name: link" line at once (handy for keeping your own list).
6. Watch the status columns fill in: opened, wishlist, revealed.
7. If a link leaks, click **New link** for that person. The old link stops working immediately.
8. **Regenerate pairs** redraws everyone (people who already revealed will see their new match next time). **Reset pairs** clears the draw so you can edit the list.

---

## Notes & limits
- Shopping links: Amazon.in and Flipkart are filtered by price in the URL. Myntra has no URL price filter, so its links are sorted by lowest price instead.
- The organiser technically holds every link, so they could open someone's page and see their match. That's inherent to "admin distributes links". The app just avoids showing pairs by default.
- Opening a link in the admin's own browser marks it as "opened".

## Project layout
```
supabase/migrations/0001_init.sql   schema, RLS lockdown, RPC functions
src/proxy.ts                        per-request CSP nonce
next.config.ts                      static security headers
src/lib/assignment.ts               Sattolo cycle (pure, unit-tested)
src/lib/validation.ts               sanitising & validation (shared)
src/lib/shopping.ts                 store links, gift ideas, ₹ formatting
src/lib/server/*                    env, Supabase client, crypto, auth, rate limits, data access
src/app/admin/**                    admin UI + server actions
src/app/s/[token]/**                participant UI + server actions
src/components/                     snow, garland, confetti, toast, countdown, wishlist item
src/fonts/                          self-hosted Fraunces + Nunito (SIL OFL), served from /_next
tests/                              vitest suites (10,000-run assignment checks)
```
