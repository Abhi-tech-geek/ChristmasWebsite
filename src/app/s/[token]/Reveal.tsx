"use client";

import { useRef, useState } from "react";
import type { Match } from "@/lib/server/data";
import { burstConfetti } from "@/components/confetti";
import MatchDetails from "./MatchDetails";
import { revealAction } from "./actions";

type Phase = "idle" | "shaking" | "opening" | "revealed";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function Reveal({ token, budget, drawn, initialMatch }: {
  token: string; budget: number; drawn: boolean; initialMatch: Match | null;
}) {
  const [match, setMatch] = useState<Match | null>(initialMatch);
  const [phase, setPhase] = useState<Phase>(initialMatch ? "revealed" : "idle");
  const [error, setError] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const reveal = async () => {
    if (phase !== "idle") return;
    setError(null);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPhase("shaking");
    const [res] = await Promise.all([revealAction(token), wait(reduced ? 0 : 1600)]);
    if (!res.ok) {
      setError(res.error);
      setPhase("idle");
      return;
    }
    setMatch(res.match);
    if (!reduced) {
      setPhase("opening");
      const rect = boxRef.current?.getBoundingClientRect();
      await wait(250);
      burstConfetti(rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 3 } : undefined);
      await wait(700);
    }
    setPhase("revealed");
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  if (phase === "revealed" && match) {
    return (
      <section className="card gold reveal" aria-labelledby="match-heading">
        <p className="muted" style={{ marginBottom: 0 }}>You are the Secret Santa for</p>
        <h2 id="match-heading" ref={headingRef} tabIndex={-1} className="match-name">{match.name}</h2>
        <p className="muted small">Shh 🤫 keep it a secret until the exchange!</p>
        <MatchDetails match={match} budget={budget} />
      </section>
    );
  }

  return (
    <section className="card gold reveal" aria-labelledby="reveal-heading">
      <h2 id="reveal-heading">Who are you gifting?</h2>
      <div
        ref={boxRef}
        className={`giftbox ${phase === "idle" ? "idle" : phase === "shaking" ? "shaking" : "open"}`}
        aria-hidden="true"
      >
        <div className="glow" />
        <div className="box" />
        <div className="lid"><div className="bow" /></div>
      </div>
      {drawn ? (
        <>
          <button type="button" className="btn red big" onClick={reveal} disabled={phase !== "idle"}>
            {phase === "idle" ? "🎁 Reveal My Secret Santa Match" : "Unwrapping…"}
          </button>
          <p className="sr-only" role="status" aria-live="polite">{phase !== "idle" ? "Unwrapping your match" : ""}</p>
        </>
      ) : (
        <div className="alert info" role="status">
          The names haven&apos;t been drawn yet. Fill in your wishlist below and check back soon!
        </div>
      )}
      {error && <div className="alert error" role="alert">{error}</div>}
    </section>
  );
}
