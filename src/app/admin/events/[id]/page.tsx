import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/server/auth";
import { getEvent, listParticipantsForAdmin } from "@/lib/server/data";
import { formatInr } from "@/lib/shopping";
import { isUuid } from "@/lib/validation";
import { MIN_PARTICIPANTS } from "@/lib/assignment";
import EventForm from "../../EventForm";
import AddParticipants from "./AddParticipants";
import ParticipantsTable from "./ParticipantsTable";
import PairControls from "./PairControls";
import DangerZone from "./DangerZone";

export const metadata: Metadata = { title: "Manage event · Secret Santa Admin" };

export default async function EventAdminPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const event = await getEvent(id);
  if (!event) notFound();
  const participants = await listParticipantsForAdmin(id);
  const drawn = !!event.pairs_generated_at;

  const counts = {
    opened: participants.filter((p) => p.opened).length,
    wishlist: participants.filter((p) => p.wishlistFilled).length,
    revealed: participants.filter((p) => p.revealed).length,
  };

  return (
    <div>
      <p><Link href="/admin" className="btn gold small">← All events</Link></p>
      <header className="hero">
        <h1>{event.name}</h1>
        <div className="row" style={{ justifyContent: "center" }}>
          <span className="pill gold">Budget {formatInr(event.budget_inr)}</span>
          <span className="pill">Exchange {event.exchange_date}</span>
          <span className={`pill ${drawn ? "" : "gold"}`}>{drawn ? "Pairs drawn ✔" : "Not drawn yet"}</span>
        </div>
      </header>

      <section className="card gold" aria-labelledby="pairs-heading">
        <h2 id="pairs-heading">Draw names</h2>
        <PairControls eventId={id} drawn={drawn} count={participants.length} min={MIN_PARTICIPANTS} />
      </section>

      <section className="card" aria-labelledby="people-heading">
        <div className="row between">
          <h2 id="people-heading">Participants ({participants.length})</h2>
          {participants.length > 0 && (
            <span className="muted small">
              Opened {counts.opened}/{participants.length} · Wishlists {counts.wishlist}/{participants.length} · Revealed {counts.revealed}/{participants.length}
            </span>
          )}
        </div>
        <ParticipantsTable eventId={id} drawn={drawn} participants={participants} />
        {!drawn ? (
          <AddParticipants eventId={id} />
        ) : (
          <p className="muted small" style={{ marginTop: 12 }}>
            The participant list is locked because pairs are drawn. Reset pairs to add or remove people.
          </p>
        )}
      </section>

      <section className="card" aria-labelledby="edit-heading">
        <details>
          <summary id="edit-heading">Edit event details</summary>
          <div style={{ marginTop: 12 }}>
            <EventForm event={event} />
          </div>
        </details>
      </section>

      <DangerZone eventId={id} drawn={drawn} eventName={event.name} />
    </div>
  );
}
