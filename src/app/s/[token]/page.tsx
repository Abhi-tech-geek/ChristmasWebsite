import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { authenticateToken } from "@/lib/server/participantAuth";
import { getLeaderboard, getMatch, getMySanta, listGuessOptions, listPhotos } from "@/lib/server/data";
import { formatBudget, toBudget } from "@/lib/shopping";
import PrivacyNote from "@/components/PrivacyNote";
import Countdown from "@/components/Countdown";
import ParticipantApp from "./ParticipantApp";
import GuessSanta from "./GuessSanta";
import SantaReveal from "./SantaReveal";
import PhotoWall from "./PhotoWall";

export const metadata: Metadata = { title: "Your Secret Santa" };

export default async function ParticipantPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const auth = await authenticateToken(token);

  if (auth.status === "rate_limited") {
    return (
      <div className="card accent-red center">
        <span className="lock" aria-hidden="true">🦌</span>
        <h1>Whoa, slow down, reindeer!</h1>
        <p>Too many requests. Please wait a minute and refresh.</p>
      </div>
    );
  }
  if (auth.status === "not_found") notFound();

  const p = auth.participant;
  const drawn = !!p.event.pairs_generated_at;
  const party = drawn && !!p.event.santas_revealed_at;
  const budget = toBudget(p.event.budget_inr, p.event.budget_min_inr);
  const [match, options, santa, leaderboard, photos] = await Promise.all([
    p.revealed ? getMatch(p.id) : null,
    drawn ? listGuessOptions(p.eventId, p.id) : [],
    party ? getMySanta(p.id) : null,
    party ? getLeaderboard(p.eventId) : null,
    party ? listPhotos(p.eventId) : [],
  ]);
  const guessName = options.find((o) => o.id === p.guessId)?.name ?? null;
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
          <span className="pill glass gold">💰 Budget {formatBudget(budget)}</span>
          <span className="pill glass">📅 {date}</span>
          <Countdown date={p.event.exchange_date} />
        </div>
      </header>
      {party && leaderboard && (
        <SantaReveal
          participantId={p.id}
          myName={p.name}
          santaName={santa?.name ?? null}
          guessName={guessName}
          correct={!!santa && santa.id === p.guessId}
          leaderboard={leaderboard}
        />
      )}
      {party && <PhotoWall token={token} participantId={p.id} initialPhotos={photos} />}
      <ParticipantApp
        token={token}
        budget={budget}
        drawn={drawn}
        initialWishlist={p.wishlist}
        initialMatch={match}
      />
      {drawn && !party && <GuessSanta token={token} options={options} initialGuessId={p.guessId} />}
      <PrivacyNote exchangeDate={p.event.exchange_date} />
    </>
  );
}
