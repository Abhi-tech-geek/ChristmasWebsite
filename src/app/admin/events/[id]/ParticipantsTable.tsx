"use client";

import { useState, useTransition } from "react";
import type { AdminParticipant } from "@/lib/server/data";
import { useToast } from "@/components/Toast";
import { copyText, inviteMessage, localToday, type EventInfo } from "@/lib/messages";
import { regenerateLinkAction, removeParticipantAction } from "../../actions";

const AVATAR_COLORS = ["#1f5c36", "#a3112a", "#b07d12", "#2d6a8a", "#7a3f8f", "#c25a1b"];
const colorFor = (name: string) => AVATAR_COLORS[Array.from(name).reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_COLORS.length];

function YesNo({ value }: { value: boolean }) {
  return <span className={`status ${value ? "yes" : "no"}`}>{value ? "✓ Yes" : "No"}</span>;
}

export default function ParticipantsTable({ eventId, drawn, participants, event }: {
  eventId: string; drawn: boolean; participants: AdminParticipant[]; event: EventInfo;
}) {
  const [copied, setCopied] = useState<string | null>(null);
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [allCopied, setAllCopied] = useState(false);
  const [manualCopy, setManualCopy] = useState<string | null>(null);
  const toast = useToast();

  if (!participants.length) {
    return (
      <div className="empty-state">
        <span className="emoji" aria-hidden="true">🧑‍🤝‍🧑</span>
        <p className="muted">No participants yet. Add your team below.</p>
      </div>
    );
  }

  const linkFor = (token: string) => `${window.location.origin}/s/${token}`;

  const copy = async (p: AdminParticipant) => {
    if (!p.token) return;
    const url = linkFor(p.token);
    try {
      await navigator.clipboard.writeText(url);
      toast(`Copied ${p.name}'s link`);
    } catch {
      window.prompt(`Copy ${p.name}'s link:`, url);
    }
    setCopied(p.id);
    setTimeout(() => setCopied((c) => (c === p.id ? null : c)), 2000);
  };

  /** Copies a ready-to-send invite with this person's link, budget and date. */
  const copyMessage = async (p: AdminParticipant) => {
    if (!p.token) return;
    const text = inviteMessage(p.name, linkFor(p.token), event, drawn, localToday());
    setManualCopy(null);
    if (!(await copyText(text))) {
      setManualCopy(text);
      return;
    }
    toast(`Copied message for ${p.name}. Paste it in their Teams chat.`);
    setCopiedMsg(p.id);
    setTimeout(() => setCopiedMsg((c) => (c === p.id ? null : c)), 2000);
  };

  /** Copies "Name: link" for everyone, one per line, ready to paste into Teams or a notes file. */
  const copyAll = async () => {
    const withLinks = participants.filter((p) => p.token);
    const missing = participants.length - withLinks.length;
    const text = withLinks.map((p) => `${p.name}: ${linkFor(p.token!)}`).join("\n");
    setManualCopy(null);
    try {
      await navigator.clipboard.writeText(text);
      setAllCopied(true);
      setTimeout(() => setAllCopied(false), 2500);
      if (missing === 0) toast(`Copied ${withLinks.length} links. Send each person only their own!`);
      else toast(`Copied ${withLinks.length} links. ${missing} couldn't be read, use "New link" for them.`, "error");
    } catch {
      // Clipboard blocked (e.g. browser policy): show the text so it can be copied by hand.
      setManualCopy(text);
    }
  };

  const run = (fn: () => Promise<{ ok: boolean; error?: string; message?: string } | null>) =>
    startTransition(async () => {
      const res = await fn();
      if (res) toast(res.ok ? res.message ?? "Done." : res.error ?? "Failed.", res.ok ? "ok" : "error");
    });

  return (
    <>
      <div className="row end" style={{ margin: "4px 0 8px" }}>
        <button type="button" className="btn gold small" onClick={copyAll} aria-label="Copy all participant names with their secret links">
          {allCopied ? "✓ Copied all" : "📋 Copy all links"}
        </button>
      </div>
      {manualCopy !== null && (
        <div className="field">
          <label htmlFor="all-links">Clipboard is blocked. Select all and copy:</label>
          <textarea id="all-links" readOnly rows={Math.min(12, Math.max(participants.length, manualCopy.split("\n").length) + 1)} value={manualCopy}
            onFocus={(e) => e.currentTarget.select()} autoFocus />
        </div>
      )}
      <div className="table-wrap">
        <table className="responsive">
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
                <th scope="row">
                  <span className="person">
                    <span className="initial" style={{ "--bg": colorFor(p.name) } as React.CSSProperties} aria-hidden="true">
                      {p.name.trim().charAt(0).toUpperCase()}
                    </span>
                    {p.name}
                  </span>
                </th>
                <td data-label="Opened link"><YesNo value={p.opened} /></td>
                <td data-label="Wishlist"><YesNo value={p.wishlistFilled} /></td>
                <td data-label="Revealed"><YesNo value={p.revealed} /></td>
                <td>
                  <div className="actions">
                    {p.token ? (
                      <>
                        <button type="button" className="btn small" onClick={() => copyMessage(p)}
                          aria-label={`Copy a ready-to-send message with ${p.name}'s secret link`}
                          title="Copies a friendly message with their link, budget and date">
                          {copiedMsg === p.id ? "✓ Copied" : "✉️ Copy message"}
                        </button>
                        <button type="button" className="btn ghost small" onClick={() => copy(p)} aria-label={`Copy secret link for ${p.name}`}>
                          {copied === p.id ? "✓ Copied" : "🔗 Link only"}
                        </button>
                      </>
                    ) : (
                      <span className="muted small">Link unreadable, make a new one →</span>
                    )}
                    <button
                      type="button"
                      className="btn ghost small"
                      disabled={pending}
                      aria-label={`Regenerate secret link for ${p.name}`}
                      title="Use if this person's link leaked: the old link stops working"
                      onClick={() => {
                        if (confirm(`Create a new link for ${p.name}? Their old link will stop working immediately.`)) {
                          run(() => regenerateLinkAction(eventId, p.id));
                        }
                      }}
                    >
                      ♻️ New link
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
