"use client";

import { useEffect, useRef, useState } from "react";
import type { Match } from "@/lib/server/data";
import type { Budget } from "@/lib/shopping";
import { burstConfetti } from "@/components/confetti";
import { playJingle, playShake, unlockAudio } from "@/lib/sound";
import Holly from "@/components/Holly";
import MatchDetails from "./MatchDetails";
import GiftBought from "./GiftBought";
import { revealAction } from "./actions";

type Phase = "idle" | "shaking" | "open" | "revealed";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const MESSAGES = ["Shaking the box…", "Asking the elves…", "Checking the nice list…", "Almost there…"];
const HIDE_KEY = "ss-hide-name";

// Precomputed sparkle directions (deterministic, so server and client markup match).
const SPARKLES = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2;
  const dist = 90 + (i % 3) * 30;
  return {
    "--dx": `${Math.round(Math.cos(a) * dist)}px`,
    "--dy": `${Math.round(Math.sin(a) * dist)}px`,
    "--delay": `${(i % 4) * 0.05}s`,
  } as React.CSSProperties;
});

function GiftBox() {
  return (
    <div className="giftbox">
      <div className="shadow" />
      <div className="box" />
      <div className="lid">
        <div className="bow"><i /><i /><b /></div>
      </div>
      <div className="tag">For you</div>
    </div>
  );
}

export default function Reveal({ token, budget, drawn, initialMatch, onRevealed, onGiftChange }: {
  token: string; budget: Budget; drawn: boolean; initialMatch: Match | null; onRevealed: () => void;
  onGiftChange: (bought: boolean) => void;
}) {
  const [match, setMatch] = useState<Match | null>(initialMatch);
  const [phase, setPhase] = useState<Phase>(initialMatch ? "revealed" : "idle");
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState(0);
  const [hidden, setHidden] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    try { setHidden(localStorage.getItem(HIDE_KEY) === "1"); } catch { /* storage blocked */ }
  }, []);

  useEffect(() => {
    if (phase !== "shaking") return;
    setMsg(0);
    const id = setInterval(() => setMsg((m) => Math.min(m + 1, MESSAGES.length - 1)), 650);
    return () => clearInterval(id);
  }, [phase]);

  const toggleHidden = () => {
    setHidden((h) => {
      try { localStorage.setItem(HIDE_KEY, h ? "0" : "1"); } catch { /* ignore */ }
      return !h;
    });
  };

  const reveal = async () => {
    if (phase !== "idle") return;
    setError(null);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    unlockAudio(); // inside the click, so the jingle can play after the wait below
    if (!reduced) playShake();
    setPhase("shaking");
    const [res] = await Promise.all([revealAction(token), wait(reduced ? 0 : 2200)]);
    if (!res.ok) {
      setError(res.error);
      setPhase("idle");
      return;
    }
    setMatch(res.match);
    if (!reduced) {
      setPhase("open");
      playJingle();
      await wait(300);
      const rect = stageRef.current?.getBoundingClientRect();
      burstConfetti(rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height * 0.45 } : undefined);
      await wait(2000);
    }
    if (reduced) playJingle();
    setPhase("revealed");
    onRevealed();
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  if (phase === "revealed" && match) {
    return (
      <section className="card accent-gold reveal" aria-labelledby="match-heading">
        <Holly />
        <div className="avatar" aria-hidden="true">{hidden ? "?" : match.name.trim().charAt(0).toUpperCase()}</div>
        <p className="match-label">You are the Secret Santa for</p>
        <h2 id="match-heading" ref={headingRef} tabIndex={-1} className={`match-name ${hidden ? "hidden-name" : ""}`}
          aria-label={hidden ? "Name hidden" : match.name}>
          {match.name}
        </h2>
        <div className="secret-note muted small">
          <span>Shh 🤫 keep it secret until the exchange!</span>
          <button type="button" className="btn ghost small" onClick={toggleHidden} aria-pressed={hidden}>
            {hidden ? "👀 Show name" : "🙈 Hide name"}
          </button>
        </div>
        <GiftBought token={token} initial={match.giftBought} onChange={onGiftChange} />
        <hr className="divider" />
        <MatchDetails match={match} budget={budget} />
      </section>
    );
  }

  const busy = phase !== "idle";
  return (
    <section className="card accent-gold reveal" aria-labelledby="reveal-heading">
      <Holly />
      <h2 id="reveal-heading">Who are you gifting?</h2>
      <p className="muted small" style={{ marginBottom: 0 }}>
        {drawn ? "Tap the gift (or the button) to unwrap your match." : "The elves are still drawing names."}
      </p>

      <div ref={stageRef} className={`stage ${phase}`}>
        <div className="rays" aria-hidden="true" />
        <button type="button" className="giftbox-btn" onClick={reveal} disabled={!drawn || busy}
          aria-label="Unwrap the gift to reveal your match" tabIndex={-1}>
          <GiftBox />
        </button>
        <div className="sparkles" aria-hidden="true">{SPARKLES.map((s, i) => <span key={i} style={s} />)}</div>
        {match && phase === "open" && (
          <div className="rise-card" aria-hidden="true">
            <small>You&apos;re gifting</small>
            <strong>{match.name}</strong>
          </div>
        )}
      </div>

      <div className="status-line" role="status" aria-live="polite">
        {phase === "shaking" && <span key={msg}>{MESSAGES[msg]}</span>}
        {phase === "open" && <span>🎉 Ta-da!</span>}
      </div>

      {drawn ? (
        <button type="button" className={`btn red big ${busy ? "" : "shimmer"}`} onClick={reveal} disabled={busy}>
          {busy ? "Unwrapping…" : "🎁 Reveal My Secret Santa Match"}
        </button>
      ) : (
        <div className="alert info" role="status">
          <span aria-hidden="true">🧝</span>
          <span>Names haven&apos;t been drawn yet. Add your wishlist below and check back soon!</span>
        </div>
      )}
      {error && <div className="alert error" role="alert">{error}</div>}
    </section>
  );
}
