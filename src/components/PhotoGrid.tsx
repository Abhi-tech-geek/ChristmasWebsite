import type { Photo } from "@/lib/server/data";

/** The photo wall itself. `action` renders an optional button under a photo (remove, etc.). */
export default function PhotoGrid({ photos, action }: {
  photos: Photo[];
  action?: (photo: Photo) => React.ReactNode;
}) {
  if (!photos.length) {
    return (
      <div className="empty-state">
        <span className="emoji" aria-hidden="true">📸</span>
        <p className="muted">No photos yet. Be the first to show off your gift!</p>
      </div>
    );
  }
  return (
    <ul className="photo-grid stagger">
      {photos.map((p) => (
        <li key={p.id} className="photo-card">
          {/* Plain <img>: photos come from our own signed route, not next/image. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.url} alt={p.caption ? `${p.by}'s gift: ${p.caption}` : `${p.by}'s gift`} loading="lazy" decoding="async" />
          <div className="photo-meta">
            {p.caption && <p className="caption">{p.caption}</p>}
            <p className="by">🎁 {p.by}</p>
            {action?.(p)}
          </div>
        </li>
      ))}
    </ul>
  );
}
