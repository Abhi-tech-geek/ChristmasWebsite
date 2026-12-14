import type { Metadata } from "next";
import { after } from "next/server";
import Link from "next/link";
import { isAdmin } from "@/lib/server/auth";
import { getSetupStatus } from "@/lib/server/setup";
import SetupChecklist from "./SetupChecklist";
import { listEvents, purgeExpiredEvents } from "@/lib/server/data";
import { deletionDate } from "@/lib/privacy";
import { formatExchangeDate } from "@/lib/messages";
import { formatBudget, toBudget } from "@/lib/shopping";
import Holly from "@/components/Holly";
import LoginForm from "./LoginForm";
import EventForm from "./EventForm";
import { logoutAction } from "./actions";

export const metadata: Metadata = { title: "Secret Santa Admin" };

export default async function AdminPage() {
  // First run: guide the organiser through missing settings instead of showing an error.
  const setup = await getSetupStatus();
  if (!setup.ready) return <SetupChecklist status={setup} />;

  if (!(await isAdmin())) {
    return (
      <div className="login-wrap">
        <header className="hero">
          <span className="ornament" aria-hidden="true">🎄</span>
          <div className="eyebrow">Organiser only</div>
          <h1>Santa&apos;s Workshop</h1>
        </header>
        <div className="card accent-gold">
          <Holly />
          <span className="lock" aria-hidden="true">🔐</span>
          <LoginForm />
        </div>
      </div>
    );
  }

  // Backup for the daily cleanup job: clear out events past their deletion date after this page is sent.
  after(() => purgeExpiredEvents().catch(() => { /* retried by the next visit or the daily job */ }));
  const events = await listEvents();

  return (
    <>
      <div className="admin-top">
        <span className="pill glass gold">🧝 Organiser</span>
        <form action={logoutAction}>
          <button type="submit" className="btn ghost light small">Log out</button>
        </form>
      </div>
      <header className="hero">
        <span className="ornament" aria-hidden="true">🎄</span>
        <h1>Santa&apos;s Workshop</h1>
        <p className="sub">Create an event, add your team, draw names, send links.</p>
      </header>

      <section className="card accent-green" aria-labelledby="events-heading">
        <h2 id="events-heading">Your events</h2>
        {events.length === 0 ? (
          <div className="empty-state">
            <span className="emoji" aria-hidden="true">🎁</span>
            <p className="muted">No events yet. Create your first one below.</p>
          </div>
        ) : (
          <ul className="events-list stagger">
            {events.map((e) => (
              <li key={e.id}>
                <Link href={`/admin/events/${e.id}`}>
                  <div className="row between">
                    <span className="name">{e.name}</span>
                    <span className={`pill ${e.pairs_generated_at ? "" : "gold"}`}>
                      {e.pairs_generated_at ? "✓ Pairs drawn" : "Not drawn yet"}
                    </span>
                  </div>
                  <div className="muted small" style={{ marginTop: 4 }}>
                    💰 {formatBudget(toBudget(e.budget_inr, e.budget_min_inr))} · 📅 {e.exchange_date} · 👥 {e.participant_count} participant{e.participant_count === 1 ? "" : "s"}
                  </div>
                  <div className="muted small">🗑️ Auto-deletes on {formatExchangeDate(deletionDate(e.exchange_date))}</div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card accent-gold" aria-labelledby="new-heading">
        <Holly />
        <h2 id="new-heading">✨ Create an event</h2>
        <EventForm />
      </section>
    </>
  );
}
