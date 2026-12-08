"use client";

import { useRef, useState, useTransition } from "react";
import type { WishlistItem } from "@/lib/server/data";
import { LIMITS, MAX_WISHLIST_ITEMS } from "@/lib/validation";
import { useToast } from "@/components/Toast";
import WishItemView from "@/components/WishItemView";
import { saveWishlistAction } from "./actions";

type Draft = { key: number; title: string; note: string; url: string };
let nextKey = 1;
const toDraft = (i: WishlistItem): Draft => ({ key: nextKey++, title: i.title, note: i.note ?? "", url: i.url ?? "" });
const emptyDraft = (): Draft => ({ key: nextKey++, title: "", note: "", url: "" });

const PLACEHOLDERS = ["A cosy winter scarf", "Dark chocolate box", "A good mystery novel", "Desk plant", "Fancy coffee mug"];

function Counter({ value, max }: { value: string; max: number }) {
  const n = Array.from(value).length;
  if (n < max * 0.6) return null;
  return <span className={`counter ${n >= max * 0.9 ? "near" : ""}`} aria-hidden="true">{n}/{max}</span>;
}

export default function WishlistEditor({ token, initial, onSaved }: {
  token: string; initial: WishlistItem[]; onSaved: (count: number) => void;
}) {
  const [saved, setSaved] = useState<WishlistItem[]>(initial);
  const [editing, setEditing] = useState(false);
  const [drafts, setDrafts] = useState<Draft[]>(() => (initial.length ? initial.map(toDraft) : [emptyDraft()]));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const sectionRef = useRef<HTMLElement>(null);

  const update = (key: number, field: keyof Omit<Draft, "key">, value: string) =>
    setDrafts((d) => d.map((x) => (x.key === key ? { ...x, [field]: value } : x)));

  const startEdit = () => {
    setDrafts(saved.length ? saved.map(toDraft) : [emptyDraft()]);
    setError(null);
    setEditing(true);
    requestAnimationFrame(() => sectionRef.current?.querySelector<HTMLInputElement>("input")?.focus());
  };

  const addRow = () => {
    const d = emptyDraft();
    setDrafts((all) => [...all, d]);
    requestAnimationFrame(() => document.getElementById(`t-${d.key}`)?.focus());
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await saveWishlistAction(token, drafts.map(({ title, note, url }) => ({ title, note, url })));
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSaved(res.wishlist);
      setEditing(false);
      onSaved(res.wishlist.length);
      toast(res.wishlist.length ? "Wishlist saved! Your Secret Santa will see it 🎁" : "Wishlist cleared.");
    });
  };

  return (
    <section ref={sectionRef} className="card accent-green" aria-labelledby="wishlist-heading">
      <div className="card-head">
        <h2 id="wishlist-heading">📝 My Wishlist</h2>
        <span className="pill" aria-label={`${editing ? drafts.length : saved.length} of ${MAX_WISHLIST_ITEMS} items`}>
          {editing ? drafts.length : saved.length}/{MAX_WISHLIST_ITEMS}
        </span>
      </div>
      <p className="muted small">
        Drop some hints! Your Secret Santa sees this list, but never who you&apos;re buying for. You can edit it anytime.
      </p>

      {!editing ? (
        saved.length ? (
          <>
            <ul className="wish-list stagger">
              {saved.map((item, i) => (
                <li key={i}><WishItemView item={item} index={i} /></li>
              ))}
            </ul>
            <div className="row" style={{ marginTop: 16 }}>
              <button type="button" className="btn ghost" onClick={startEdit}>✏️ Edit wishlist</button>
            </div>
          </>
        ) : (
          <div className="empty-state">
            <span className="emoji" aria-hidden="true">🧦</span>
            <p className="muted">Your wishlist is empty. Your Santa is counting on you for clues!</p>
            <button type="button" className="btn" onClick={startEdit}>+ Start my wishlist</button>
          </div>
        )
      ) : (
        <form onSubmit={save} noValidate>
          <div className="stack">
            {drafts.map((d, i) => (
              <fieldset key={d.key} className="edit-item">
                <div className="row between">
                  <legend>Wish #{i + 1}</legend>
                  <button
                    type="button"
                    className="btn ghost danger small"
                    onClick={() => setDrafts((all) => (all.length > 1 ? all.filter((x) => x.key !== d.key) : [emptyDraft()]))}
                    aria-label={`Remove wish ${i + 1}`}
                  >
                    ✕ Remove
                  </button>
                </div>
                <div className="field">
                  <div className="field-top">
                    <label htmlFor={`t-${d.key}`}>What would you love?</label>
                    <Counter value={d.title} max={LIMITS.title} />
                  </div>
                  <input id={`t-${d.key}`} type="text" maxLength={LIMITS.title} value={d.title}
                    onChange={(e) => update(d.key, "title", e.target.value)} placeholder={`e.g. ${PLACEHOLDERS[i % PLACEHOLDERS.length]}`} />
                </div>
                <div className="field">
                  <div className="field-top">
                    <label htmlFor={`n-${d.key}`}>Note <span className="hint">(optional: size, colour, brand…)</span></label>
                    <Counter value={d.note} max={LIMITS.note} />
                  </div>
                  <textarea id={`n-${d.key}`} maxLength={LIMITS.note} value={d.note}
                    onChange={(e) => update(d.key, "note", e.target.value)} rows={2} />
                </div>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label htmlFor={`u-${d.key}`}>Product link <span className="hint">(optional, starts with https://)</span></label>
                  <input id={`u-${d.key}`} type="url" inputMode="url" maxLength={LIMITS.url} value={d.url}
                    onChange={(e) => update(d.key, "url", e.target.value)} placeholder="https://www.amazon.in/…" />
                </div>
              </fieldset>
            ))}
          </div>

          {error && <div className="alert error" role="alert"><span aria-hidden="true">⚠️</span><span>{error}</span></div>}

          <div className="row" style={{ marginTop: 16 }}>
            {drafts.length < MAX_WISHLIST_ITEMS && (
              <button type="button" className="btn ghost" onClick={addRow}>+ Add another wish</button>
            )}
            <button type="submit" className="btn" disabled={pending}>
              {pending ? "Saving…" : "💾 Save wishlist"}
            </button>
            <button type="button" className="btn ghost" onClick={() => { setEditing(false); setError(null); }} disabled={pending}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
