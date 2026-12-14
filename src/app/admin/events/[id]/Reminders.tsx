"use client";

import { useState } from "react";
import type { AdminParticipant } from "@/lib/server/data";
import { useToast } from "@/components/Toast";
import { copyText, localToday, pendingSteps, reminderMessage, STEP_LABEL, type EventInfo } from "@/lib/messages";

/** Everyone who still has something to do, each with a personal reminder ready to paste in Teams. */
export default function Reminders({ participants, drawn, giftsDue, event }: {
  participants: AdminParticipant[]; drawn: boolean; giftsDue: boolean; event: EventInfo;
}) {
  const toast = useToast();
  const [copied, setCopied] = useState<string | null>(null);
  const [manual, setManual] = useState<{ name: string; text: string } | null>(null);

  const pending = participants
    .map((p) => ({ p, steps: pendingSteps(p, drawn, giftsDue) }))
    .filter((x) => x.steps.length > 0);

  if (!pending.length) {
    return (
      <div className="alert ok" role="status">
        <span aria-hidden="true">🎉</span>
        <span>Everyone is up to date. No reminders needed!</span>
      </div>
    );
  }

  const copy = async (p: AdminParticipant, steps: ReturnType<typeof pendingSteps>) => {
    if (!p.token) return;
    const text = reminderMessage(p.name, `${window.location.origin}/s/${p.token}`, steps, event, drawn, localToday());
    setManual(null);
    if (!(await copyText(text))) {
      setManual({ name: p.name, text });
      return;
    }
    toast(`Copied reminder for ${p.name}. Send it to them privately.`);
    setCopied(p.id);
    setTimeout(() => setCopied((c) => (c === p.id ? null : c)), 2000);
  };

  return (
    <div className="reminders">
      <h3>🔔 Needs a nudge ({pending.length})</h3>
      <p className="muted small">
        Each reminder has that person&apos;s own link, so send it to them in a private chat, not a group.
      </p>
      {manual && (
        <div className="field">
          <label htmlFor="reminder-text">Clipboard is blocked. Select all and copy the reminder for {manual.name}:</label>
          <textarea id="reminder-text" readOnly rows={manual.text.split("\n").length + 1} value={manual.text}
            onFocus={(e) => e.currentTarget.select()} autoFocus />
        </div>
      )}
      <ul className="reminder-list">
        {pending.map(({ p, steps }) => (
          <li key={p.id}>
            <div className="who">
              <strong>{p.name}</strong>
              <span className="tags">
                {steps.map((s) => <span key={s} className={`tag ${s}`}>{STEP_LABEL[s]}</span>)}
              </span>
            </div>
            {p.token ? (
              <button type="button" className="btn gold small" onClick={() => copy(p, steps)}
                aria-label={`Copy a reminder message for ${p.name}`}>
                {copied === p.id ? "✓ Copied" : "📋 Copy reminder"}
              </button>
            ) : (
              <span className="muted small">Link unreadable, make a new one</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
