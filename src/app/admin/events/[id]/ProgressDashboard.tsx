import type { AdminParticipant } from "@/lib/server/data";
import type { EventInfo } from "@/lib/messages";
import Reminders from "./Reminders";

type Tone = "green" | "gold" | "red" | "blue";

function Stat({ icon, label, value, total, tone }: { icon: string; label: string; value: number; total?: number; tone: Tone }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className={`stat ${tone}`}>
      <div className="label"><span aria-hidden="true">{icon}</span> {label}</div>
      <div className="value">{value}{total !== undefined && <small> / {total}</small>}</div>
      {total !== undefined && (
        <div className="bar" role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <span style={{ "--pct": `${pct}%` } as React.CSSProperties} />
        </div>
      )}
    </div>
  );
}

/** One glance at the whole event: overall readiness, each step's progress, what to do next, and who needs a nudge. */
export default function ProgressDashboard({ participants, drawn, party, photos, min, event }: {
  participants: AdminParticipant[]; drawn: boolean; party: boolean; photos: number; min: number; event: EventInfo;
}) {
  const total = participants.length;
  const count = (f: (p: AdminParticipant) => boolean) => participants.filter(f).length;
  const opened = count((p) => p.opened);
  const wishlist = count((p) => p.wishlistFilled);
  const revealed = count((p) => p.revealed);
  const guessed = count((p) => p.guessed);
  const bought = count((p) => p.giftBought);
  const giftsDue = drawn && !party;

  // Readiness: each person opens, writes a wishlist and, once drawn, reveals and buys their gift.
  const steps = drawn ? 4 : 2;
  const done = opened + wishlist + (drawn ? revealed + bought : 0);
  const ready = total ? Math.round((done / (total * steps)) * 100) : 0;

  let next: string;
  if (total < min) next = `Add at least ${min} people to get started (${total} so far).`;
  else if (!drawn) next = "Everyone's added? Draw names next. You can still share links now so people can start their wishlists.";
  else if (opened < total) next = `${total - opened} ${total - opened === 1 ? "person hasn't" : "people haven't"} opened their link yet. Send them a reminder below.`;
  else if (revealed < total) next = `${total - revealed} still ${total - revealed === 1 ? "has" : "have"} to reveal their match.`;
  else if (wishlist < total) next = `${total - wishlist} ${total - wishlist === 1 ? "person still needs" : "people still need"} a wishlist.`;
  else if (giftsDue && bought < total) next = `${total - bought} ${total - bought === 1 ? "Santa still needs" : "Santas still need"} to get their gift.`;
  else if (!party) next = "All set! 🎁 On exchange day, start the party below.";
  else next = `The party is on! 🎉 ${photos} gift ${photos === 1 ? "photo" : "photos"} on the wall so far.`;

  return (
    <section className="card accent-green dashboard" aria-labelledby="progress-heading">
      <h2 id="progress-heading">📊 Progress</h2>
      <div className="dash-top">
        <div className="ring" role="img" aria-label={`${ready}% of all steps done`} style={{ "--pct": ready } as React.CSSProperties}>
          <span className="ring-value">{ready}%</span>
          <span className="ring-label">ready</span>
        </div>
        <div className="next-step">
          <div className="eyebrow-dark">Next step</div>
          <p>{next}</p>
        </div>
      </div>
      {total > 0 && (
        <div className="stats dash-stats">
          <Stat icon="🔗" label="Opened link" value={opened} total={total} tone="green" />
          <Stat icon="📝" label="Wishlists" value={wishlist} total={total} tone="gold" />
          {drawn && <Stat icon="🎁" label="Revealed" value={revealed} total={total} tone="red" />}
          {drawn && <Stat icon="🛍️" label="Gifts ready" value={bought} total={total} tone="green" />}
          {drawn && <Stat icon="🕵️" label="Guesses" value={guessed} total={total} tone="blue" />}
          {party && <Stat icon="📸" label="Photos" value={photos} total={total} tone="gold" />}
        </div>
      )}
      {total > 0 && <Reminders participants={participants} drawn={drawn} giftsDue={giftsDue} event={event} />}
    </section>
  );
}
