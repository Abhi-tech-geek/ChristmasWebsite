import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/server/auth";
import { getEvent, getLeaderboard, listParticipantsForAdmin, listPhotos } from "@/lib/server/data";
import { formatBudget, toBudget } from "@/lib/shopping";
import { isUuid } from "@/lib/validation";
import { MIN_PARTICIPANTS } from "@/lib/assignment";
import { deletionDate } from "@/lib/privacy";
import { formatExchangeDate } from "@/lib/messages";
import Countdown from "@/components/Countdown";
import Holly from "@/components/Holly";
import EventForm from "../../EventForm";
import AddParticipants from "./AddParticipants";
import ParticipantsTable from "./ParticipantsTable";
import PairControls from "./PairControls";
import DangerZone from "./DangerZone";
import PartyControls from "./PartyControls";
import ProgressDashboard from "./ProgressDashboard";

export const metadata: Metadata = { title: "Manage event · Secret Santa Admin" };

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
  const opened = participants.filter((p) => p.opened).length;
  const eventInfo = { name: event.name, budget: toBudget(event.budget_inr, event.budget_min_inr), date: event.exchange_date };

  const enough = total >= MIN_PARTICIPANTS;
  const allSent = drawn && opened === total;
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
          <span className="pill glass gold">💰 {formatBudget(eventInfo.budget)}</span>
          <span className="pill glass">📅 {event.exchange_date}</span>
          <Countdown date={event.exchange_date} />
          <span className="pill glass" title="Everything in this event (people, wishlists, pairs, guesses, photos) is deleted automatically 30 days after the exchange">
            🗑️ Auto-deletes {formatExchangeDate(deletionDate(event.exchange_date))}
          </span>
        </div>
      </header>

      <ProgressDashboard participants={participants} drawn={drawn} party={party} photos={photos.length}
        min={MIN_PARTICIPANTS} event={eventInfo} />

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
        <ParticipantsTable eventId={id} drawn={drawn} participants={participants}
          event={eventInfo} />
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
