import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/server/auth";
import { getEvent, getLeaderboard, listParticipantsForAdmin, listPhotos } from "@/lib/server/data";
import { formatInr } from "@/lib/shopping";
import { isUuid } from "@/lib/validation";
import { MIN_PARTICIPANTS } from "@/lib/assignment";
import Countdown from "@/components/Countdown";
import Holly from "@/components/Holly";
import EventForm from "../../EventForm";
import AddParticipants from "./AddParticipants";
import ParticipantsTable from "./ParticipantsTable";
import PairControls from "./PairControls";
import DangerZone from "./DangerZone";
import PartyControls from "./PartyControls";

export const metadata: Metadata = { title: "Manage event · Secret Santa Admin" };

function Stat({ label, value, total, tone }: { label: string; value: number; total: number; tone?: "gold" | "red" }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className={`stat ${tone ?? ""}`}>
      <div className="label">{label}</div>
      <div className="value">{value}<small> / {total}</small></div>
      <div className="bar" role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <span style={{ "--pct": `${pct}%` } as React.CSSProperties} />
      </div>
    </div>
  );
}

export default async function EventAdminPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const event = await getEvent(id);
  if (!event) notFound();
  const participants = await listParticipantsForAdmin(id);
  const drawn = !!event.pairs_generated_at;
  const party = drawn && !!event.santas_revealed_at;
  const [leaderboard, photos] = await Promise.all([
    party ? getLeaderboard(id) : null,
    party ? listPhotos(id) : [],
  ]);
  const total = participants.length;
  const counts = {
    opened: participants.filter((p) => p.opened).length,
    wishlist: participants.filter((p) => p.wishlistFilled).length,
    revealed: participants.filter((p) => p.revealed).length,
  };

  const enough = total >= MIN_PARTICIPANTS;
  const allSent = drawn && counts.opened === total;
  const timeline = [
    { label: "Add people", done: enough },
    { label: "Draw names", done: drawn },
    { label: "Send links", done: allSent },
  ];
  const current = timeline.findIndex((t) => !t.done);

  return (
    <>
      <div className="admin-top">
        <Link href="/admin" className="btn ghost light small">← All events</Link>
      </div>
      <header className="hero">
        <div className="eyebrow">Event</div>
        <h1>{event.name}</h1>
        <div className="chips">
          <span className="pill glass gold">💰 {formatInr(event.budget_inr)}</span>
          <span className="pill glass">📅 {event.exchange_date}</span>
          <Countdown date={event.exchange_date} />
        </div>
      </header>

      <section className="card accent-gold" aria-labelledby="pairs-heading">
        <Holly />
        <h2 id="pairs-heading">🎲 Draw names</h2>
        <ol className="timeline" aria-label="Setup progress">
          {timeline.map((t, i) => (
            <li key={t.label} className={t.done ? "done" : i === current ? "current" : ""} aria-current={i === current ? "step" : undefined}>
              <span className="n" aria-hidden="true">{t.done ? "✓" : i + 1}</span>{t.label}
            </li>
          ))}
        </ol>
        <PairControls eventId={id} drawn={drawn} count={total} min={MIN_PARTICIPANTS} />
      </section>

      <section className="card accent-green" aria-labelledby="people-heading">
        <div className="card-head">
          <h2 id="people-heading">👥 Participants ({total})</h2>
        </div>
        {total > 0 && (
          <div className="stats">
            <Stat label="Opened link" value={counts.opened} total={total} />
            <Stat label="Wishlists" value={counts.wishlist} total={total} tone="gold" />
            <Stat label="Revealed" value={counts.revealed} total={total} tone="red" />
          </div>
        )}
        <ParticipantsTable eventId={id} drawn={drawn} participants={participants} />
        {!drawn ? (
          <AddParticipants eventId={id} />
        ) : (
          <p className="muted small" style={{ marginTop: 12 }}>
            🔒 The list is locked because names are drawn. Reset pairs to add or remove people.
          </p>
        )}
      </section>

      {drawn && (
        <PartyControls
          eventId={id}
          started={party}
          guessed={participants.filter((p) => p.guessed).length}
          total={total}
          leaderboard={leaderboard}
          photos={photos}
        />
      )}

      <section className="card" aria-labelledby="edit-heading">
        <details>
          <summary id="edit-heading">Edit event details</summary>
          <div style={{ marginTop: 14 }}>
            <EventForm event={event} />
          </div>
        </details>
      </section>

      <DangerZone eventId={id} drawn={drawn} eventName={event.name} />
    </>
  );
}
