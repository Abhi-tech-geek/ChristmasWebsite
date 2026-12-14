"use client";

import { useState, useTransition } from "react";
import { useToast } from "@/components/Toast";
import { playDing, unlockAudio } from "@/lib/sound";
import { setGiftBoughtAction } from "./actions";

/** The Santa ticks off "I've bought the gift" so the organiser knows who's ready. */
export default function GiftBought({ token, initial, onChange }: {
  token: string; initial: boolean; onChange: (bought: boolean) => void;
}) {
  const [bought, setBought] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const toast = useToast();

  const save = (next: boolean) => {
    setError(null);
    if (next) unlockAudio();
    startTransition(async () => {
      const res = await setGiftBoughtAction(token, next);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setBought(next);
      onChange(next);
      if (next) {
        playDing();
        toast("Nice one, Santa! 🎀 Now wrap it up.");
      } else {
        toast("Okay, marked as not bought yet.");
      }
    });
  };

  return (
    <div className={`gift-bought ${bought ? "done" : ""}`} role="group" aria-labelledby="gift-bought-label">
      {bought ? (
        <>
          <p id="gift-bought-label"><span aria-hidden="true">✅</span> <strong>Gift ready!</strong> Wrap it up and bring it on exchange day. 🎀</p>
          <button type="button" className="btn ghost small" disabled={pending} onClick={() => save(false)}>
            {pending ? "Saving…" : "Undo"}
          </button>
        </>
      ) : (
        <>
          <p id="gift-bought-label"><span aria-hidden="true">🛍️</span> Got the gift? Let your organiser know (only that it&apos;s done, not what it is).</p>
          <button type="button" className="btn small" disabled={pending} onClick={() => save(true)}>
            {pending ? "Saving…" : "✓ I've bought the gift"}
          </button>
        </>
      )}
      {error && <div className="alert error" role="alert">{error}</div>}
    </div>
  );
}
