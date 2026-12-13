"use client";

import { useState, useTransition } from "react";
import type { Person } from "@/lib/server/data";
import { useToast } from "@/components/Toast";
import { playDing, unlockAudio } from "@/lib/sound";
import { setGuessAction } from "./actions";

/** Before the party: pick who you think your Secret Santa is. Can be changed until the organiser starts the party. */
export default function GuessSanta({ token, options, initialGuessId }: {
  token: string; options: Person[]; initialGuessId: string | null;
}) {
  const [saved, setSaved] = useState<string | null>(initialGuessId);
  const [choice, setChoice] = useState<string>(initialGuessId ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const savedName = options.find((o) => o.id === saved)?.name;

  const save = (guessId: string | null) => {
    setError(null);
    unlockAudio();
    startTransition(async () => {
      const res = await setGuessAction(token, guessId);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSaved(guessId);
      setChoice(guessId ?? "");
      if (guessId) playDing();
      toast(guessId ? "Guess locked in! 🕵️ We'll see on party day." : "Guess cleared.");
    });
  };

  return (
    <section className="card accent-red" aria-labelledby="guess-heading">
      <div className="card-head">
        <h2 id="guess-heading">🕵️ Guess your Santa</h2>
        {saved && <span className="pill">Guessed</span>}
      </div>
      <p className="muted small">
        Who do you think is buying <em>your</em> gift? Pick a name. On party day everyone finds out, and the
        people who guessed right make the 🏆 Super sleuths list. You can change your guess until then.
      </p>

      {savedName && (
        <div className="alert ok">
          <span aria-hidden="true">🔒</span>
          <span>Your guess: <strong>{savedName}</strong></span>
        </div>
      )}

      <form
        className="guess-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (choice) save(choice);
        }}
      >
        <div className="field" style={{ marginBottom: 0 }}>
          <label htmlFor="guess-select">My Secret Santa is…</label>
          <select id="guess-select" value={choice} onChange={(e) => setChoice(e.target.value)} disabled={pending}>
            <option value="">Choose a name</option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>{o.name}</option>
            ))}
          </select>
        </div>
        <div className="row">
          <button type="submit" className="btn red" disabled={pending || !choice || choice === saved}>
            {pending ? "Saving…" : saved ? "Change guess" : "Lock in my guess"}
          </button>
          {saved && (
            <button type="button" className="btn ghost" disabled={pending} onClick={() => save(null)}>
              Clear
            </button>
          )}
        </div>
      </form>
      {error && <div className="alert error" role="alert"><span aria-hidden="true">⚠️</span><span>{error}</span></div>}
    </section>
  );
}
