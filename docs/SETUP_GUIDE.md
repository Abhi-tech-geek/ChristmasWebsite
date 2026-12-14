# 🎄 Setup guide (no coding needed)

This guide gets your own Secret Santa website online in about **15 minutes**. You don't need to write any code. Each team gets its own private copy: your names, wishlists and pairs live only in your own database.

> हिंदी/Hinglish mein padhna hai? → [SETUP_GUIDE.hi.md](SETUP_GUIDE.hi.md)

**Contents**
1. [Create free accounts](#1-create-free-accounts-5-min)
2. [Set up the database (Supabase)](#2-set-up-the-database-supabase-5-min)
3. [Put the website online (Vercel)](#3-put-the-website-online-vercel-5-min)
4. [Log in and check everything](#4-log-in-and-check-everything)
5. [Troubleshooting](#troubleshooting)
6. [Getting updates later](#getting-updates-later)

---

## 1. Create free accounts (5 min)

You need three free accounts. You can sign up for Supabase and Vercel using your GitHub account.

| Service | What it's for | Sign up |
|---|---|---|
| **GitHub** | Stores your copy of the code | https://github.com/signup |
| **Supabase** | The database (names, wishlists, pairs) | https://supabase.com/dashboard |
| **Vercel** | Runs the website | https://vercel.com/signup |

## 2. Set up the database (Supabase, 5 min)

1. In the Supabase dashboard, click **New project**.
   - **Name:** anything, e.g. `secret-santa`
   - **Database password:** click *Generate* (you won't need it again for this app)
   - **Region:** pick the one closest to your team (for India: *Mumbai*)
2. Wait 1–2 minutes until the project is ready.
3. In the left menu, open **SQL Editor** and click **+ New query**.
4. Open [`supabase/migrations/0001_init.sql`](../supabase/migrations/0001_init.sql), click the **Copy raw file** button (📋 at the top right of the file), paste it into the SQL editor and click **Run**.
   You should see *"Success. No rows returned"*.
   Then do the same with [`supabase/migrations/0002_party.sql`](../supabase/migrations/0002_party.sql) (guessing game and photo wall). If Supabase warns about "destructive operations", that's the `drop constraint if exists` line; it deletes no data, so click **Run this query**. Finally run [`supabase/migrations/0003_gift_bought.sql`](../supabase/migrations/0003_gift_bought.sql) the same way (the "I've bought the gift" tick), and then [`supabase/migrations/0004_budget_range.sql`](../supabase/migrations/0004_budget_range.sql) (budget ranges like ₹500 – ₹1,000).
5. Collect two values and keep them in a notepad for the next step:
   - **Project URL:** *Project Settings → Data API*. It looks like `https://abcdxyz.supabase.co`
   - **Secret key:** *Project Settings → API Keys*. Use a **secret key** (starts with `sb_secret_`; click *Reveal* to copy it). On older projects, use the **service_role** key from the *Legacy API keys* tab instead.

> ⚠️ **Never share the secret key** or post it anywhere. It gives full access to your database. Don't use the *anon* or *publishable* key: the app will tell you if you do.

## 3. Put the website online (Vercel, 5 min)

1. Click this button:

   [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FAbhi-tech-geek%2FChristmasWebsite&env=SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY,ADMIN_PASSWORD,APP_SECRET&envDescription=Your%20Supabase%20URL%20and%20service-role%20key%2C%20an%20admin%20password%2C%20and%20a%20random%20APP_SECRET%20of%2032%2B%20characters.&envLink=https%3A%2F%2Fgithub.com%2FAbhi-tech-geek%2FChristmasWebsite%2Fblob%2Fmain%2Fdocs%2FSETUP_GUIDE.md&project-name=secret-santa&repository-name=secret-santa)

2. Vercel asks you to connect GitHub and choose a name for your copy. Keep `secret-santa` or pick your own, then click **Create**.
3. Vercel then asks for four **environment variables**:

   | Name | What to paste |
   |---|---|
   | `SUPABASE_URL` | The Project URL from step 2.5 |
   | `SUPABASE_SERVICE_ROLE_KEY` | The secret key from step 2.5 |
   | `ADMIN_PASSWORD` | A password **you choose** for the organiser page (at least 8 characters, longer is better) |
   | `APP_SECRET` | 32+ random characters (see below) |

   **How to get an `APP_SECRET`:** any password generator works. Ask for 40 characters with letters and numbers. You can also type anything for now: the website's setup page has a **🎲 Generate** button, and you can change the value later.

4. Click **Deploy** and wait about 2 minutes. 🎉 You'll get a link like `https://secret-santa-abc.vercel.app`.

## 4. Log in and check everything

1. Open `https://<your-link>.vercel.app/admin`.
2. If something isn't set up right, you'll see a **"Finish setting up"** page that tells you exactly what's missing, with a fix for each item:

   <img src="images/setup-check.jpg" alt="Setup checklist showing which settings are missing, with hints and an APP_SECRET generator" width="640">

   To change a setting: in Vercel open **your project → Settings → Environment Variables**, edit it, then go to **Deployments → ⋯ (on the latest one) → Redeploy**. Changes only apply after a redeploy.
3. When everything is right, you'll see the **Santa's Workshop** login. Enter your `ADMIN_PASSWORD`.

**You're done!** Now follow the [Organiser guide](ORGANISER_GUIDE.md) to run your exchange. It includes ready-to-send messages for Teams, Slack or WhatsApp.

---

## Troubleshooting

| What you see | What to do |
|---|---|
| **"Finish setting up" → Not set** | Add that variable in Vercel (Settings → Environment Variables), then **Redeploy**. |
| **"Database tables not found"** | Run step 2.4 again: paste the whole `0001_init.sql` and click Run, then `0002_party.sql`. |
| **Guessing or the photo wall shows an error** | You probably skipped `0002_party.sql`. Run it in the SQL Editor (it's safe to run again). |
| **"Your database needs an update"** | Run `0002_party.sql`, `0003_gift_bought.sql` and `0004_budget_range.sql` in the SQL Editor, in that order (all are safe to run again). |
| **"Supabase rejected the key"** | You used the anon/publishable key, or a key from a different project. Copy the **secret / service_role** key again. |
| **"Couldn't reach Supabase"** | Check the URL has no extra text (no `/rest/v1`). Free Supabase projects **pause after ~7 days without use**: open the project in Supabase and click *Restore*. |
| **"Too many failed attempts"** on login | Wait 15 minutes. This protects against password guessing. |
| **"Hmm, that link doesn't work"** for a participant | The link was mistyped or replaced. Open the admin page and use **Copy link** (or **New link**) for that person again. |
| **Error: `relation ... already exists`** when running the SQL | The tables were already created, so you can skip this step. |
| **Changed `APP_SECRET` and links show "unreadable"** | Participant links still work. To see them in the admin page again, click **New link** for each person and resend. |

> 💡 **Tip:** if your exchange is more than a week away, open your Supabase project (or the website) once a week so the free project doesn't pause.

## Getting updates later

The **Deploy** button creates an independent copy of the code in your GitHub account. That's the quickest start, but it won't pull in future improvements on its own.

**Want one-click updates?** Use a fork instead of the button:
1. On this repo click **Fork** (top right).
2. Go to https://vercel.com/new, **Import** your fork, add the same four environment variables and click **Deploy**.
3. Later, open your fork on GitHub and click **Sync fork → Update branch**. Vercel redeploys automatically.

Either way, your data stays in Supabase and isn't affected by updates. If an update adds a new file in `supabase/migrations/`, run that file in the SQL Editor too. The release notes will say so.

Still stuck? [Open an issue](https://github.com/Abhi-tech-geek/ChristmasWebsite/issues/new/choose). Please never paste keys, passwords or participant links.
