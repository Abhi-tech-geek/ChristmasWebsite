"use client";

import { useState, useTransition } from "react";
import { generatePairsAction, resetPairsAction, type ActionState } from "../../actions";
import { burstConfetti } from "@/components/confetti";
import { useToast } from "@/components/Toast";

export default function PairControls({ eventId, drawn, count, min }: {
  eventId: string; drawn: boolean; count: number; min: number;
}) {
  const [state, setState] = useState<ActionState>(null);
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const run = (fn: () => Promise<ActionState>, celebrate = false) =>
    startTransition(async () => {
      const res = await fn();
      setState(res?.ok ? null : res);
      if (res?.ok) {
        toast(res.message ?? "Done.");
        if (celebrate) burstConfetti();
      }
    });

  return (
    <div>
      {!drawn ? (
        <>
          <p className="muted">
            When everyone is added, draw names. Each person gets exactly one person to gift, nobody gets themselves,
            and there are no swaps (A→B and B→A).
          </p>
          {count < min && <div className="alert info">Add at least {min} participants to draw names ({count} so far).</div>}
          <button type="button" className={`btn red big ${pending || count < min ? "" : "shimmer"}`} disabled={pending || count < min}
            onClick={() => run(() => generatePairsAction(eventId), true)}>
            {pending ? "Drawing…" : "🎲 Generate Pairs"}
          </button>
        </>
      ) : (
        <>
          <p className="muted">Names are drawn. Use ✉️ Copy message below for each person and send it to them privately on Teams.</p>
          <div className="row">
            <button type="button" className="btn ghost" disabled={pending}
              onClick={() => {
                if (confirm("Regenerate all pairs? Everyone gets a new match and anyone who already revealed will need to reveal again.")) {
                  run(() => generatePairsAction(eventId), true);
                }
              }}>
              🔄 Regenerate pairs
            </button>
            <button type="button" className="btn ghost danger" disabled={pending}
              onClick={() => {
                if (confirm("Reset pairs? All matches are deleted so you can edit participants. Links stay the same.")) {
                  run(() => resetPairsAction(eventId));
                }
              }}>
              Reset pairs
            </button>
          </div>
        </>
      )}
      {state?.error && <div className="alert error" role="alert"><span aria-hidden="true">⚠️</span><span>{state.error}</span></div>}
    </div>
  );
}
