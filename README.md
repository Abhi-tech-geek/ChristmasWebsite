<p align="center">
  <img src="docs/images/hero.jpg" alt="Secret Santa app: participant pages showing the greeting, the gift unwrapping and the revealed match" width="100%">
</p>

<h1 align="center">🎅 Secret Santa</h1>

<p align="center">
  <b>A festive, secure Secret Santa web app for office teams, friends and families.</b><br>
  Draw names fairly, send each person a private link, collect wishlists and reveal matches with a gift-unwrapping animation.
</p>

<p align="center">
  <a href="https://github.com/Abhi-tech-geek/ChristmasWebsite/actions/workflows/ci.yml"><img src="https://github.com/Abhi-tech-geek/ChristmasWebsite/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-e0a92e" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs" alt="Next.js 16">
  <img src="https://img.shields.io/badge/Supabase-Postgres-3ecf8e?logo=supabase&logoColor=white" alt="Supabase Postgres">
  <img src="https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white" alt="TypeScript">
</p>

<p align="center">
  <a href="https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FAbhi-tech-geek%2FChristmasWebsite&env=SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY,ADMIN_PASSWORD,APP_SECRET&envDescription=Your%20Supabase%20URL%20and%20service-role%20key%2C%20an%20admin%20password%2C%20and%20a%20random%20APP_SECRET%20of%2032%2B%20characters.&envLink=https%3A%2F%2Fgithub.com%2FAbhi-tech-geek%2FChristmasWebsite%2Fblob%2Fmain%2Fdocs%2FSETUP_GUIDE.md&project-name=secret-santa&repository-name=secret-santa"><img src="https://vercel.com/button" alt="Deploy with Vercel"></a>
</p>

<p align="center">
  <b>📖 <a href="docs/SETUP_GUIDE.md">Setup guide</a></b> (no coding, ~15 min) ·
  <b><a href="docs/SETUP_GUIDE.hi.md">Hinglish guide</a></b> ·
  <b>🎅 <a href="docs/ORGANISER_GUIDE.md">Organiser guide</a></b> (with ready-to-send messages)
</p>

---

## Why this one?

- **No sign-ups.** People get a personal link on Teams, Slack or WhatsApp and that's it. No emails or phone numbers are collected.
- **Fair and private draw.** Nobody gets themselves, there are no A↔B swaps, and even the organiser doesn't see who got whom.
- **Wishlists that help.** Every wish comes with Amazon.in, Flipkart and Myntra search links filtered to your ₹ budget (or budget range).
- **Free to run.** It fits comfortably in the free tiers of Supabase and Vercel.
- **Corporate-network friendly.** No third-party scripts, fonts, CDNs or analytics.
- **Privacy by design.** Names only (emails and phone numbers are refused), no participant accounts, and everything is **deleted automatically 30 days after the exchange**.

## See it in action

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/images/reveal.gif" alt="Animation: the gift box shakes, the lid flies off, confetti bursts and a card shows the match name" width="260"><br><sub><b>Unwrap your match</b></sub></td>
    <td align="center" width="33%"><img src="docs/images/match.jpg" alt="Revealed match with the receiver's wishlist and budget-filtered store links" width="260"><br><sub><b>Their wishlist + shopping links</b></sub></td>
    <td align="center" width="33%"><img src="docs/images/wishlist.jpg" alt="Wishlist editor with title, note and product link fields" width="260"><br><sub><b>Add up to 5 wishes</b></sub></td>
  </tr>
</table>

<table>
  <tr>
    <td align="center" width="50%"><img src="docs/images/gift-ideas.jpg" alt="Gift ideas within a 1,000 rupee budget, in category tabs (food and drinks, gadgets, home and desk, fun and games, self-care, books), each with a rough price and Amazon, Flipkart and Myntra links" width="400"><br><sub><b>Gift ideas that fit the budget</b></sub></td>
    <td align="center" width="50%"><img src="docs/images/gift-ready.jpg" alt="Match card for Vikram Singh with a green Gift ready banner and Undo button above his wishlist" width="400"><br><sub><b>Tick off "I've bought the gift"</b></sub></td>
  </tr>
</table>

<table>
  <tr>
    <td align="center" width="50%"><img src="docs/images/admin.jpg" alt="Organiser progress card: 72% ready, next step, counts for opened link, wishlists, revealed, gifts ready and guesses, and a Needs a nudge list with Copy reminder buttons" width="400"><br><sub><b>Progress at a glance + one-click reminders</b></sub></td>
    <td align="center" width="50%"><img src="docs/images/admin-links.jpg" alt="Participant list with opened, wishlist and revealed status and Copy message, Link only and New link buttons for each person" width="400"><br><sub><b>Send each person a ready-made message</b></sub></td>
  </tr>
</table>

## Features

**For participants**
- A personal greeting, a countdown to the exchange and a progress tracker
- Wishlist of up to 5 items, each with a title, an optional note and an optional product link, editable anytime
- A big reveal: the gift box shakes, the lid pops, light rays and confetti fly, and a name card rises out
- After the reveal: the receiver's wishlist with store search links within budget, plus **gift ideas by category** (food, gadgets, home, games, self-care, books) that fit the budget
- **🛍️ "I've bought the gift"** tick, so the organiser sees who's ready (never what the gift is)
- The reveal is remembered, and a **Hide name** button keeps it safe from office neighbours
- Falling snow and little sleigh-bell sounds on the big moments, each with an on/off switch (❄️ 🔔) remembered per device

**For the organiser**
- Password-protected admin with multiple events (name, ₹ budget, exchange date). The budget can be a single amount ("up to ₹1,000") or a **range** like ₹500 – ₹1,000, so nobody overspends or underspends
- Add names in bulk, draw pairs in one click, regenerate or reset any time
- **✉️ Copy message:** a ready-to-send Teams message with the person's link, budget and date (or copy just the link, or all links at once)
- **📊 Progress dashboard:** % ready, the next step to take, and counts for opened link, wishlist, revealed, gifts ready, guesses and photos. **Who got whom stays hidden**, except in a password-protected danger zone.
- **🔔 Needs a nudge:** everyone with something left to do, each with a personal reminder message ready to copy
- **New link** for a person whose link leaked. The old one stops working instantly.

**Party day**
- **🕵️ Guess your Santa:** before the exchange, everyone can guess who's buying their gift
- **🎉 Start the party** (organiser): everyone unwraps who their Santa was, sees if their guess was right, and a 🏆 Super sleuths list shows who guessed correctly
- **📸 Gift photo wall:** each person posts one photo of the gift they got. Photos are shrunk on the phone (location data stripped), stored in a private bucket and shown only through short-lived signed links. The organiser can remove any photo.

**Under the hood**
- Pairing uses Sattolo's algorithm, which forms one random cycle, with a cryptographically secure RNG. It's tested over 10,000 runs.
- Secret links are stored hashed, every table has Row Level Security on, and requests are rate limited
- Strict Content Security Policy, `no-referrer`, `noindex`
- Mobile-first, keyboard accessible, and respects `prefers-reduced-motion`

## Setup

**New to this? Follow the [step-by-step setup guide](docs/SETUP_GUIDE.md)** ([Hinglish](docs/SETUP_GUIDE.hi.md)). No coding needed. In short:

1. **Database:** create a free [Supabase](https://supabase.com) project, then run [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) then [`0002_party.sql`](supabase/migrations/0002_party.sql), then [`0003_gift_bought.sql`](supabase/migrations/0003_gift_bought.sql), then [`0004_budget_range.sql`](supabase/migrations/0004_budget_range.sql) in its **SQL Editor**. Updating an older install? Run the ones you haven't yet; `/admin` tells you if the database needs an update.
2. **Website:** click **Deploy with Vercel** above and fill in four variables:

   | Variable | What to put |
   |---|---|
   | `SUPABASE_URL` | Supabase → Project Settings → Data API → Project URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API Keys → secret key (`sb_secret_…`) or the legacy `service_role` key |
   | `ADMIN_PASSWORD` | A long passphrase for `/admin` |
   | `APP_SECRET` | 32+ random characters. The setup page can generate one for you. |
3. **Region (for speed):** [`vercel.json`](vercel.json) runs the server in **Mumbai (`bom1`)**, next to a Supabase project in Mumbai. If your Supabase project is in another region, change `bom1` to the [Vercel region](https://vercel.com/docs/regions) closest to it (for example `sin1` for Singapore or `fra1` for Frankfurt). A far-away server makes every page slower.
4. **Open `/admin`.** If anything is missing or wrong, a **Finish setting up** checklist tells you exactly what to fix (settings, wrong key, database not created, paused project). It never shows secret values.

> ⚠️ The service-role key bypasses database security. Keep it only in Vercel's environment variables. Never commit it or put it in a `NEXT_PUBLIC_` variable.

### Run locally (for developers)
```bash
git clone https://github.com/Abhi-tech-geek/ChristmasWebsite.git
cd ChristmasWebsite
npm install
cp .env.example .env.local   # fill in the four values
npm run dev                  # http://localhost:3000/admin
npm run check                # typecheck + tests
```

## Running your exchange

The [Organiser guide](docs/ORGANISER_GUIDE.md) has a suggested timeline and copy-paste messages for Teams, Slack or WhatsApp. The basics:

1. Go to `/admin`, log in and click **Create event**.
2. Paste everyone's names, one per line. Names or nicknames only: the app refuses emails and phone numbers.
3. Click **🎲 Generate Pairs** (you need at least 3 people).
4. Send each person **only their own link** using **✉️ Copy message** (a ready-to-send message with their link, budget and date), or grab them all with **📋 Copy all links**.
5. Watch the **📊 Progress** card: % ready, the next step, and who **needs a nudge**. **📋 Copy reminder** gives you a message listing only what that person has left, with their own link.
6. On exchange day, after the gifts are handed out, click **🎉 Start the party** to reveal every Santa, show the 🏆 Super sleuths and open the 📸 photo wall.
7. Something wrong? **New link** re-issues one person's link, **Regenerate pairs** redraws everyone, and **Reset pairs** clears the draw so you can edit the list.

## How it works

### The draw
`src/lib/assignment.ts` arranges everyone into **one random cycle** using [Sattolo's algorithm](https://en.wikipedia.org/wiki/Fisher%E2%80%93Yates_shuffle#Sattolo's_algorithm) and `crypto.randomInt`. Because the cycle includes everyone:
- nobody draws themselves,
- everyone gives exactly once and receives exactly once,
- there are no mutual pairs (A→B and B→A) with 3 or more people.

The draw runs only on the server. A participant's page receives **only their own match**, never the full list.

### Database
```
events          id, name, budget_inr, budget_min_inr (optional), exchange_date, pairs_generated_at, santas_revealed_at
participants    id, event_id, name, token_hash (SHA-256), token_encrypted (AES-256-GCM),
                opened_at, revealed_at, wishlist_updated_at, guess_id, guessed_at
wishlist_items  participant_id, position 0–4 (max 5), title, note, url (http/https only)
assignments     event_id, giver_id (unique), receiver_id (unique), gift_bought_at, CHECK giver ≠ receiver
gift_photos     event_id, participant_id (unique: one photo each), storage_path, mime_type, caption
rate_limits     key, count, window_start
```
Draws, resets, wishlist saves and guesses each run as a single Postgres function (one transaction). Gift photos live in a **private** Supabase Storage bucket (`gift-photos`, 2 MB, JPEG/PNG/WebP only).

### Security
| Area | What it does |
|---|---|
| Database | Every query runs on the server with the service-role key. RLS is enabled and forced with **no policies**, and grants are revoked from `anon`/`authenticated`. |
| Secret links | 32 random bytes (43 characters). The DB stores the SHA-256 hash for lookup, plus an AES-GCM copy keyed from `APP_SECRET` so the admin can copy links again. A database dump alone reveals no links. |
| Brute force | Postgres-backed rate limits: 60 requests/min **per link** (so colleagues behind one office IP don't block each other), 600/min per IP, and 30 wrong links per 15 min per IP; 5 wrong admin passwords per 15 min per IP and 50/hour overall; 10 photo uploads per hour per person. |
| Gift photos | Shrunk in the browser (location data stripped), then checked on the server by their actual bytes, not the file name. Served only through HMAC-signed links that expire within hours; a changed, expired or unsigned link returns 404. Deleting an event deletes its photos. |
| Admin session | HMAC-signed `__Host-` cookie: `HttpOnly`, `Secure`, `SameSite=Strict`, valid 8 hours. Password checks are constant-time. |
| Input | Text is sanitised and length-capped. Links must be http(s), checked in the app, the database and at render, and open with `rel="noopener noreferrer"`. |
| Headers | Nonce-based CSP, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, HSTS, `no-store` on private pages. |
| Privacy | Stores names only, never emails or phone numbers (they're refused). Everything in an event is **deleted 30 days after the exchange** by a daily job (`/api/cleanup`, scheduled in `vercel.json`; rate limited per IP, and an optional `CRON_SECRET` env var lets Vercel's own call skip the limit), and links stop working from that day even before it runs. Each participant page explains what's stored and who sees it. `noindex` meta, `X-Robots-Tag` and a disallow-all `robots.txt`. No analytics. Link previews (e.g. Teams unfurling) don't count as "opened". |

Found a problem? See [SECURITY.md](SECURITY.md).

## FAQ

**What happens to our data?** Only names (as the organiser types them), wishlists, guesses and optional gift photos are stored, in the organiser's own Supabase project. There are no participant accounts, emails or phone numbers. Everything is deleted automatically 30 days after the exchange, or straight away with **Delete event**.

**Can the organiser cheat?** The organiser holds every link, so they *could* open someone's page. The app never shows pairs by default, and viewing them needs the password again. For a fully blind draw, ask someone who isn't playing to run the admin.

**Can I use it for friends or family instead of an office?** Yes. Share the links on WhatsApp or anywhere else. The ₹ budget is just a number, so any currency works in practice, though the store links target Indian shops.

**Does it cost anything?** A small group fits well within Supabase's and Vercel's free plans. Free Supabase projects pause after about a week without activity; just open the project to resume it.

**Can people turn off the snow or the sounds?** Yes. The ❄️ and 🔔 buttons in the bottom corner switch them off, and the choice is remembered on that device. Snow is also off for anyone whose device asks for reduced motion.

**The site feels slow. Why?** Usually the server and the database are far apart. Check that the region in `vercel.json` matches your Supabase region (see Setup step 3). The first visit after a quiet spell can also take a second while the server wakes up.

**Why don't Myntra links filter by price?** Myntra doesn't support a price filter in the URL, so those links are sorted by lowest price instead. Amazon.in and Flipkart links are filtered to your budget.

**Can I run several exchanges?** Yes. Create as many events as you like from the same admin.

## Project structure
```
supabase/migrations/   schema, RLS lockdown, transactional functions
src/proxy.ts           per-request CSP nonce
vercel.json            server region (keep it next to your database), daily clean-up job
src/lib/assignment.ts  Sattolo draw (pure, unit-tested)
src/lib/party.ts       photo type check, guess leaderboard (pure, unit-tested)
src/lib/messages.ts    invite and reminder messages (pure, unit-tested)
src/lib/privacy.ts     30-day deletion dates, email/phone check for names (pure, unit-tested)
src/lib/sound.ts       sleigh-bell sounds made with Web Audio, snow/sound switches
src/lib/validation.ts  sanitising and validation
src/lib/shopping.ts    store links, gift ideas, ₹ formatting
src/lib/server/        Supabase client, crypto, auth, rate limits, data access
src/app/admin/         organiser pages, progress dashboard, reminders, server actions
src/app/s/[token]/     participant page, wishlist, reveal, guess, Santa reveal, photo wall
src/app/photo/[id]/    serves gift photos behind signed, expiring links
src/app/api/cleanup/   deletes events 30 days after their exchange (run daily by Vercel Cron)
src/components/        snow, garland, confetti, toast, countdown, leaderboard, photo grid
src/fonts/             self-hosted Fraunces and Nunito (SIL OFL)
tests/                 Vitest suites
docs/                  setup guide (English + Hinglish), organiser guide, images
```

**Built with** Next.js 16 (App Router), React 19, TypeScript, Supabase Postgres and Vitest. There's no UI framework: just hand-written CSS and a little canvas.

## Contributing
Ideas, bug reports and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License
[MIT](LICENSE). Use it, fork it and run it for your team. Fonts are under the SIL Open Font License (see `src/fonts/`).

<p align="center">Made with 🎄 · If this made your office exchange easier, a ⭐ helps others find it.</p>
