"use client";

import { useState, useTransition } from "react";
import type { Photo } from "@/lib/server/data";
import type { Leaderboard as LeaderboardData } from "@/lib/party";
import { burstConfetti } from "@/components/confetti";
import { useToast } from "@/components/Toast";
import { playJingle, unlockAudio } from "@/lib/sound";
import Leaderboard from "@/components/Leaderboard";
import PhotoGrid from "@/components/PhotoGrid";
import { deletePhotoAction, setPartyAction } from "../../actions";

export default function PartyControls({ eventId, started, guessed, total, leaderboard, photos }: {
  eventId: string;
  started: boolean;
  guessed: number;
  total: number;
  leaderboard: LeaderboardData | null;
  photos: Photo[];
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const toast = useToast();

  const run = (fn: () => ReturnType<typeof setPartyAction>, celebrate = false) =>
    startTransition(async () => {
      setError(null);
      if (celebrate) unlockAudio();
      const res = await fn();
      if (!res?.ok) {
        setError(res?.error ?? "Something went wrong.");
        return;
      }
      toast(res.message ?? "Done.");
      if (celebrate) { burstConfetti(); playJingle(); }
    });

  const pct = total ? Math.round((guessed / total) * 100) : 0;

  return (
    <>
      <section className="card accent-red" aria-labelledby="party-heading">
        <h2 id="party-heading">🎉 Party time</h2>
        {!started ? (
          <>
            <p className="muted">
              On exchange day, once the gifts are handed out, start the party. Everyone then sees who their Secret Santa
              was, finds out if their guess was right, and can post a photo of their gift on the wall. Guesses lock at that point.
            </p>
            <div className="stats" style={{ gridTemplateColumns: "1fr" }}>
              <div className="stat gold">
                <div className="label">Guesses made</div>
                <div className="value">{guessed}<small> / {total}</small></div>
                <div className="bar" role="progressbar" aria-label="Guesses made" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                  <span style={{ "--pct": `${pct}%` } as React.CSSProperties} />
                </div>
              </div>
            </div>
            <button type="button" className={`btn red big ${pending ? "" : "shimmer"}`} disabled={pending}
              onClick={() => {
                if (confirm("Start the party? Everyone will see who their Secret Santa was. Do this only after the gifts are exchanged.")) {
                  run(() => setPartyAction(eventId, true), true);
                }
              }}>
              {pending ? "Starting…" : "🎉 Start the party"}
            </button>
          </>
        ) : (
          <>
            <div className="alert ok">
              <span aria-hidden="true">🥳</span>
              <span>The party is on! Everyone can see their Santa and post photos.</span>
            </div>
            {leaderboard && <Leaderboard data={leaderboard} />}
            <div className="row" style={{ marginTop: 12 }}>
              <button type="button" className="btn ghost danger small" disabled={pending}
                onClick={() => {
                  if (confirm("Undo the party? Santas are hidden again and guessing reopens. Photos stay but the wall is hidden.")) {
                    run(() => setPartyAction(eventId, false));
                  }
                }}>
                Undo party
              </button>
            </div>
          </>
        )}
        {error && <div className="alert error" role="alert"><span aria-hidden="true">⚠️</span><span>{error}</span></div>}
      </section>

      {started && (
        <section className="card accent-green" aria-labelledby="admin-wall-heading">
          <div className="card-head">
            <h2 id="admin-wall-heading">📸 Gift photo wall</h2>
            <span className="pill">{photos.length}</span>
          </div>
          <p className="muted small">Photos everyone has shared. You can remove any photo that shouldn&apos;t be here.</p>
          <PhotoGrid
            photos={photos}
            action={(p) => (
              <button type="button" className="btn ghost danger small" disabled={pending}
                onClick={() => {
                  if (confirm(`Remove ${p.by}'s photo?`)) run(() => deletePhotoAction(eventId, p.id));
                }}>
                Remove
              </button>
            )}
          />
        </section>
      )}
    </>
  );
}
