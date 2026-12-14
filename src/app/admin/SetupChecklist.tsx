import type { SetupStatus } from "@/lib/server/setup";
import Holly from "@/components/Holly";
import SecretGenerator from "./SecretGenerator";

const GUIDE = "https://github.com/Abhi-tech-geek/ChristmasWebsite/blob/main/docs/SETUP_GUIDE.md";

const HINTS: Record<string, string> = {
  SUPABASE_URL: "Supabase → Project Settings → Data API → Project URL",
  SUPABASE_SERVICE_ROLE_KEY: "Supabase → Project Settings → API Keys → a secret key (sb_secret_…) or the legacy service_role key",
  ADMIN_PASSWORD: "Any long passphrase you'll remember. You'll use it to log in here.",
  APP_SECRET: "32+ random characters. Use the generator below.",
};

const DB_MESSAGES: Record<Exclude<SetupStatus["db"], "ok" | "skipped">, { title: string; fix: string }> = {
  missing_tables: {
    title: "Database tables not found",
    fix: "In Supabase open SQL Editor → New query, paste the whole supabase/migrations/0001_init.sql file from the repo and click Run.",
  },
  needs_update: {
    title: "Your database needs an update",
    fix: "A new version added features. In Supabase open SQL Editor → New query and run each of these files from the repo that you haven't run yet, in order: supabase/migrations/0002_party.sql, then 0003_gift_bought.sql, then 0004_budget_range.sql. They're safe to run again.",
  },
  bad_key: {
    title: "Supabase rejected the key",
    fix: "SUPABASE_SERVICE_ROLE_KEY must be the secret / service_role key (not the anon or publishable key), from the same project as SUPABASE_URL.",
  },
  unreachable: {
    title: "Couldn't reach Supabase",
    fix: "Check SUPABASE_URL is your project's URL and that the project isn't paused (free projects pause after a week of inactivity: open it in Supabase to resume).",
  },
};

/** First-run helper shown on /admin until the app is fully configured. Shows names only, never values. */
export default function SetupChecklist({ status }: { status: SetupStatus }) {
  const envOk = status.env.every((e) => e.ok);
  const dbIssue = status.db !== "ok" && status.db !== "skipped" ? DB_MESSAGES[status.db] : null;
  return (
    <>
      <header className="hero">
        <span className="ornament" aria-hidden="true">🛠️</span>
        <div className="eyebrow">Almost there</div>
        <h1>Finish setting up</h1>
        <p className="sub">A few things are missing before the workshop can open.</p>
      </header>

      <section className="card accent-gold" aria-labelledby="env-heading">
        <Holly />
        <h2 id="env-heading">1. Environment variables</h2>
        <p className="muted small">
          Add these in <b>Vercel → your project → Settings → Environment Variables</b> (or <code>.env.local</code> when running locally).
        </p>
        <ul className="wish-list">
          {status.env.map((e) => (
            <li key={e.name} className="wish-item">
              <span className={`wish-num ${e.ok ? "idea" : ""}`} aria-hidden="true">{e.ok ? "✓" : "!"}</span>
              <div className="title"><code>{e.name}</code> <span className="sr-only">{e.ok ? "is set" : "needs attention"}</span></div>
              <p className="note">{e.ok ? "Looks good." : <><b>{e.problem}.</b> {HINTS[e.name]}</>}</p>
            </li>
          ))}
        </ul>
        {!status.env.find((e) => e.name === "APP_SECRET")?.ok && <SecretGenerator />}
        {!envOk && (
          <div className="alert info">
            <span aria-hidden="true">🔁</span>
            <span>On Vercel, new or changed variables apply only after a redeploy: <b>Deployments → ⋯ → Redeploy</b>.</span>
          </div>
        )}
      </section>

      <section className="card accent-green" aria-labelledby="db-heading">
        <h2 id="db-heading">2. Database</h2>
        {status.db === "skipped" && <p className="muted">Checked once the variables above are set.</p>}
        {dbIssue && (
          <div className="alert error" role="alert">
            <span aria-hidden="true">⚠️</span>
            <span><b>{dbIssue.title}.</b> {dbIssue.fix}</span>
          </div>
        )}
      </section>

      <p className="center">
        <a className="btn gold" href={GUIDE} target="_blank" rel="noopener noreferrer">📖 Open the step-by-step setup guide</a>
      </p>
    </>
  );
}
