"use client";

import { useState, useTransition } from "react";
import { deleteEventAction, viewPairsAction } from "../../actions";

export default function DangerZone({ eventId, drawn, eventName }: { eventId: string; drawn: boolean; eventName: string }) {
  const [password, setPassword] = useState("");
  const [pairs, setPairs] = useState<{ giver: string; receiver: string }[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const view = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await viewPairsAction(eventId, password);
      setPassword("");
      if (res.ok) setPairs(res.pairs);
      else setError(res.error);
    });
  };

  const del = () => {
    if (!password) { setError("Enter the admin password first."); return; }
    if (!confirm(`Delete "${eventName}" permanently? All participants, wishlists and pairs will be erased.`)) return;
    setError(null);
    startTransition(async () => {
      const res = await deleteEventAction(eventId, password);
      setPassword("");
      if (res && !res.ok) setError(res.error ?? "Failed.");
    });
  };

  return (
    <section className="card danger accent-red" aria-labelledby="danger-heading">
      <h2 id="danger-heading">⚠️ Danger zone</h2>
      <p className="muted small">
        Viewing pairs spoils the surprise for you as the organiser. Only do this if something went wrong.
        Re-enter the admin password to continue.
      </p>
      <form onSubmit={view}>
        <div className="field" style={{ maxWidth: 360 }}>
          <label htmlFor="danger-password">Admin password</label>
          <input id="danger-password" type="password" autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <div className="row">
          {drawn && !pairs && (
            <button type="submit" className="btn red" disabled={pending || !password}>View all pairs</button>
          )}
          {pairs && <button type="button" className="btn ghost" onClick={() => setPairs(null)}>Hide pairs</button>}
          <button type="button" className="btn ghost danger" disabled={pending} onClick={del}>Delete event</button>
        </div>
      </form>
      {error && <div className="alert error" role="alert">{error}</div>}
      {pairs && (
        <div className="table-wrap" style={{ marginTop: 16 }}>
          <table>
            <thead><tr><th scope="col">Giver</th><th scope="col">gives to</th></tr></thead>
            <tbody>
              {pairs.map((p) => (
                <tr key={p.giver}><td>{p.giver}</td><td>🎁 {p.receiver}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
