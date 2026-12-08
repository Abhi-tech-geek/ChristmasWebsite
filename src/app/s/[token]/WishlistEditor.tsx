"use client";

import { useState, useTransition } from "react";
import type { WishlistItem } from "@/lib/server/data";
import { LIMITS, MAX_WISHLIST_ITEMS } from "@/lib/validation";
import { saveWishlistAction } from "./actions";
import WishItemView from "@/components/WishItemView";

type Draft = { key: number; title: string; note: string; url: string };
let nextKey = 1;
const toDraft = (i: WishlistItem): Draft => ({ key: nextKey++, title: i.title, note: i.note ?? "", url: i.url ?? "" });
const emptyDraft = (): Draft => ({ key: nextKey++, title: "", note: "", url: "" });

export default function WishlistEditor({ token, initial }: { token: string; initial: WishlistItem[] }) {
  const [saved, setSaved] = useState<WishlistItem[]>(initial);
  const [editing, setEditing] = useState(initial.length === 0);
  const [drafts, setDrafts] = useState<Draft[]>(() => (initial.length ? initial.map(toDraft) : [emptyDraft()]));
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const update = (key: number, field: keyof Omit<Draft, "key">, value: string) =>
    setDrafts((d) => d.map((x) => (x.key === key ? { ...x, [field]: value } : x)));

  const startEdit = () => {
    setDrafts(saved.length ? saved.map(toDraft) : [emptyDraft()]);
    setError(null);
    setNotice(null);
    setEditing(true);
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await saveWishlistAction(
        token,
        drafts.map(({ title, note, url }) => ({ title, note, url })),
      );
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSaved(res.wishlist);
      setEditing(false);
      setNotice(res.wishlist.length ? "Wishlist saved! Your Secret Santa will see it. 🎁" : "Wishlist cleared.");
    });
  };

  return (
    <section className="card" aria-labelledby="wishlist-heading">
      <div className="row between">
        <h2 id="wishlist-heading">🎄 My Wishlist</h2>
        {!editing && (
          <button type="button" className="btn ghost small" onClick={startEdit}>
            {saved.length ? "Edit wishlist" : "Add items"}
          </button>
        )}
      </div>
      <p className="muted small">
        Add up to {MAX_WISHLIST_ITEMS} things you&apos;d love. Your Secret Santa sees this list, but never who you are buying for.
      </p>

      {notice && <div className="alert ok" role="status">{notice}</div>}

      {!editing ? (
        saved.length ? (
          <ul className="wish-list">
            {saved.map((item, i) => (
              <li key={i}><WishItemView item={item} /></li>
            ))}
          </ul>
        ) : (
          <p className="muted">Your wishlist is empty. Give your Secret Santa a hint!</p>
        )
      ) : (
        <form onSubmit={save} noValidate>
          <div className="stack">
            {drafts.map((d, i) => (
              <fieldset key={d.key} className="edit-item" style={{ margin: 0 }}>
                <div className="row between">
                  <legend style={{ fontWeight: 700, padding: 0 }}>Item {i + 1}</legend>
                  <button
                    type="button"
                    className="btn ghost danger small"
                    onClick={() => setDrafts((all) => (all.length > 1 ? all.filter((x) => x.key !== d.key) : [emptyDraft()]))}
                    aria-label={`Remove item ${i + 1}`}
                  >
                    Remove
                  </button>
                </div>
                <div className="field">
                  <label htmlFor={`t-${d.key}`}>Title</label>
                  <input id={`t-${d.key}`} type="text" maxLength={LIMITS.title} value={d.title}
                    onChange={(e) => update(d.key, "title", e.target.value)} placeholder="e.g. A cosy winter scarf" />
                </div>
                <div className="field">
                  <label htmlFor={`n-${d.key}`}>Note <span className="hint">(optional: size, colour, anything)</span></label>
                  <textarea id={`n-${d.key}`} maxLength={LIMITS.note} value={d.note}
                    onChange={(e) => update(d.key, "note", e.target.value)} rows={2} />
                </div>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label htmlFor={`u-${d.key}`}>Product link <span className="hint">(optional, must start with https://)</span></label>
                  <input id={`u-${d.key}`} type="url" inputMode="url" maxLength={LIMITS.url} value={d.url}
                    onChange={(e) => update(d.key, "url", e.target.value)} placeholder="https://" />
                </div>
              </fieldset>
            ))}
          </div>

          {error && <div className="alert error" role="alert">{error}</div>}

          <div className="row" style={{ marginTop: 16 }}>
            {drafts.length < MAX_WISHLIST_ITEMS && (
              <button type="button" className="btn ghost" onClick={() => setDrafts((d) => [...d, emptyDraft()])}>
                + Add another item
              </button>
            )}
            <button type="submit" className="btn" disabled={pending}>
              {pending ? "Saving…" : "Save wishlist"}
            </button>
            {saved.length > 0 && (
              <button type="button" className="btn ghost" onClick={() => { setEditing(false); setError(null); }} disabled={pending}>
                Cancel
              </button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
