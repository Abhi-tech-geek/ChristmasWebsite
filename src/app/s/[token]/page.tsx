import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { authenticateToken } from "@/lib/server/participantAuth";
import { getMatch } from "@/lib/server/data";
import { formatInr } from "@/lib/shopping";
import Countdown from "@/components/Countdown";
import ParticipantApp from "./ParticipantApp";

export const metadata: Metadata = { title: "Your Secret Santa" };

export default async function ParticipantPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const auth = await authenticateToken(token);

  if (auth.status === "rate_limited") {
    return (
      <div className="card accent-red center">
        <span className="lock" aria-hidden="true">🦌</span>
        <h1>Whoa, slow down, reindeer!</h1>
        <p>Too many requests from your network. Please wait a few minutes and refresh.</p>
      </div>
    );
  }
  if (auth.status === "not_found") notFound();

  const p = auth.participant;
  const match = p.revealed ? await getMatch(p.id) : null;
  const date = new Date(p.event.exchange_date + "T00:00:00").toLocaleDateString("en-IN", {
    weekday: "short", day: "numeric", month: "short",
  });

  return (
    <>
      <header className="hero">
        <span className="ornament" aria-hidden="true">🎅</span>
        <div className="eyebrow">{p.event.name}</div>
        <h1>Ho ho ho, {p.name}!</h1>
        <p className="sub">Your Secret Santa adventure starts here.</p>
        <div className="chips">
          <span className="pill glass gold">💰 Budget {formatInr(p.event.budget_inr)}</span>
          <span className="pill glass">📅 {date}</span>
          <Countdown date={p.event.exchange_date} />
        </div>
      </header>
      <ParticipantApp
        token={token}
        budget={p.event.budget_inr}
        drawn={!!p.event.pairs_generated_at}
        initialWishlist={p.wishlist}
        initialMatch={match}
      />
    </>
  );
}
