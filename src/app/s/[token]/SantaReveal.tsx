"use client";

import { useEffect, useRef, useState } from "react";
import type { Leaderboard as LeaderboardData } from "@/lib/party";
import { burstConfetti } from "@/components/confetti";
import { playJingle } from "@/lib/sound";
import Holly from "@/components/Holly";
import Leaderboard from "@/components/Leaderboard";

/** Party day: who was my Santa, did I guess right, and who are the super sleuths. */
export default function SantaReveal({ participantId, myName, santaName, guessName, correct, leaderboard }: {
  participantId: string;
  myName: string;
  santaName: string | null;
  guessName: string | null;
  correct: boolean;
  leaderboard: LeaderboardData;
}) {
  // Per person, so two people sharing one browser each get their own reveal moment.
  const key = `ss-santa-seen-${participantId}`;
  const [shown, setShown] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    try { if (localStorage.getItem(key) === "1") setShown(true); } catch { /* storage blocked */ }
  }, [key]);

  const reveal = () => {
    setShown(true);
    playJingle();
    try { localStorage.setItem(key, "1"); } catch { /* ignore */ }
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const r = btnRef.current?.getBoundingClientRect();
      burstConfetti(r ? { x: r.left + r.width / 2, y: r.top } : undefined);
    }
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  return (
    <section className="card accent-gold reveal party" aria-labelledby="santa-heading">
      <Holly />
      <div className="eyebrow-dark">🎉 It&apos;s party time!</div>
      {!shown ? (
        <>
          <h2 id="santa-heading">Who was your Secret Santa?</h2>
          <p className="muted small">The secret is out. Tap to find out who bought your gift.</p>
          <button ref={btnRef} type="button" className="btn gold big shimmer" onClick={reveal}>
            🎅 Reveal my Santa
          </button>
        </>
      ) : (
        <div className="fade-in">
          <p className="match-label">Your Secret Santa was</p>
          <h2 id="santa-heading" ref={headingRef} tabIndex={-1} className="match-name">
            {santaName ?? "a mystery elf"}
          </h2>
          {guessName ? (
            <div className={`alert ${correct ? "ok" : "info"}`} style={{ justifyContent: "center" }}>
              <span aria-hidden="true">{correct ? "✅" : "🙈"}</span>
              <span>
                {correct
                  ? <>You guessed <strong>{guessName}</strong>. Spot on, {myName}! You&apos;re a super sleuth.</>
                  : <>You guessed <strong>{guessName}</strong>. Not this time!</>}
              </span>
            </div>
          ) : (
            <p className="muted small">You didn&apos;t make a guess this year.</p>
          )}
        </div>
      )}
      <hr className="divider" />
      <Leaderboard data={leaderboard} highlight={myName} />
    </section>
  );
}
