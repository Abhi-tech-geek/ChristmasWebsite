import type { Metadata } from "next";
import Link from "next/link";
import { isAdmin } from "@/lib/server/auth";
import { listEvents } from "@/lib/server/data";
import { formatInr } from "@/lib/shopping";
import LoginForm from "./LoginForm";
import EventForm from "./EventForm";
import { logoutAction } from "./actions";

export const metadata: Metadata = { title: "Secret Santa Admin" };

export default async function AdminPage() {
  if (!(await isAdmin())) {
    return (
      <>
        <header className="hero">
          <span className="ornament" aria-hidden="true">🔐</span>
          <h1>Santa&apos;s Workshop</h1>
          <p className="sub">Organiser login</p>
        </header>
        <div className="card" style={{ maxWidth: 440, margin: "0 auto" }}>
          <LoginForm />
        </div>
      </>
    );
  }

  const events = await listEvents();

  return (
    <>
      <header className="hero">
        <span className="ornament" aria-hidden="true">🎄</span>
        <h1>Santa&apos;s Workshop</h1>
        <form action={logoutAction}>
          <button type="submit" className="btn gold small">Log out</button>
        </form>
      </header>

      <section className="card" aria-labelledby="events-heading">
        <h2 id="events-heading">Your events</h2>
        {events.length === 0 ? (
          <p className="muted">No events yet. Create your first one below.</p>
        ) : (
          <ul className="events-list">
            {events.map((e) => (
              <li key={e.id}>
                <Link href={`/admin/events/${e.id}`}>
                  <div className="row between">
                    <strong>{e.name}</strong>
                    <span className={`pill ${e.pairs_generated_at ? "" : "gold"}`}>
                      {e.pairs_generated_at ? "Pairs drawn" : "Not drawn yet"}
                    </span>
                  </div>
                  <div className="muted small">
                    {formatInr(e.budget_inr)} · {e.exchange_date} · {e.participant_count} participant{e.participant_count === 1 ? "" : "s"}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card gold" aria-labelledby="new-heading">
        <h2 id="new-heading">Create an event</h2>
        <EventForm />
      </section>
    </>
  );
}
