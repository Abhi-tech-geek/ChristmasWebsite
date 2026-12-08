"use client";

import { useState, useTransition } from "react";
import type { AdminParticipant } from "@/lib/server/data";
import { regenerateLinkAction, removeParticipantAction } from "../../actions";

function YesNo({ value, label }: { value: boolean; label: string }) {
  return <span className={`status ${value ? "yes" : "no"}`} aria-label={`${label}: ${value ? "yes" : "no"}`}>{value ? "Yes" : "No"}</span>;
}

export default function ParticipantsTable({ eventId, drawn, participants }: {
  eventId: string; drawn: boolean; participants: AdminParticipant[];
}) {
  const [copied, setCopied] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  if (!participants.length) return <p className="muted">No participants yet.</p>;

  const linkFor = (token: string) => `${window.location.origin}/s/${token}`;

  const copy = async (p: AdminParticipant) => {
    if (!p.token) return;
    const url = linkFor(p.token);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt(`Copy ${p.name}'s link:`, url);
    }
    setCopied(p.id);
    setTimeout(() => setCopied((c) => (c === p.id ? null : c)), 2000);
  };

  const run = (fn: () => Promise<{ ok: boolean; error?: string; message?: string } | null>) =>
    startTransition(async () => {
      const res = await fn();
      if (res) setFeedback({ ok: res.ok, text: res.ok ? res.message ?? "Done." : res.error ?? "Failed." });
    });

  return (
    <>
      {feedback && <div className={`alert ${feedback.ok ? "ok" : "error"}`} role="status">{feedback.text}</div>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Opened link</th>
              <th scope="col">Wishlist</th>
              <th scope="col">Revealed</th>
              <th scope="col"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {participants.map((p) => (
              <tr key={p.id}>
                <th scope="row" style={{ textTransform: "none", fontSize: 15, color: "var(--ink)", letterSpacing: 0 }}>{p.name}</th>
                <td><YesNo value={p.opened} label="Opened link" /></td>
                <td><YesNo value={p.wishlistFilled} label="Wishlist filled" /></td>
                <td><YesNo value={p.revealed} label="Revealed" /></td>
                <td>
                  <div className="row" style={{ gap: 6, justifyContent: "flex-end" }}>
                    {p.token ? (
                      <button type="button" className="btn small" onClick={() => copy(p)} aria-label={`Copy secret link for ${p.name}`}>
                        {copied === p.id ? "Copied ✔" : "Copy link"}
                      </button>
                    ) : (
                      <span className="muted small">Link unreadable, regenerate</span>
                    )}
                    <button
                      type="button"
                      className="btn ghost small"
                      disabled={pending}
                      aria-label={`Regenerate secret link for ${p.name}`}
                      onClick={() => {
                        if (confirm(`Create a new link for ${p.name}? Their old link will stop working immediately.`)) {
                          run(() => regenerateLinkAction(eventId, p.id));
                        }
                      }}
                    >
                      New link
                    </button>
                    {!drawn && (
                      <button
                        type="button"
                        className="btn ghost danger small"
                        disabled={pending}
                        aria-label={`Remove ${p.name}`}
                        onClick={() => {
                          if (confirm(`Remove ${p.name} from this event? Their wishlist will be deleted.`)) {
                            run(() => removeParticipantAction(eventId, p.id));
                          }
                        }}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
