import type { WishlistItem } from "@/lib/server/data";
import { shoppingLinks } from "@/lib/shopping";
import { safeUrl } from "@/lib/validation";

/** Renders one wishlist item. Links are re-validated before rendering (http/https only). */
export default function WishItemView({ item, budget }: { item: WishlistItem; budget?: number }) {
  const url = item.url ? safeUrl(item.url) : null;
  let host = "";
  if (url) {
    try { host = new URL(url).hostname.replace(/^www\./, ""); } catch { /* ignore */ }
  }
  return (
    <div className="wish-item">
      <div className="title">{item.title}</div>
      {item.note && <p className="note">{item.note}</p>}
      {url && (
        <a className="link" href={url} target="_blank" rel="noopener noreferrer nofollow">
          View product on {host} ↗
        </a>
      )}
      {budget !== undefined && (
        <div className="shops" aria-label={`Search for ${item.title} in stores`}>
          {shoppingLinks(item.title, budget).map((s) => (
            <a key={s.store} className="shop" href={s.href} target="_blank" rel="noopener noreferrer nofollow"
              title={s.note ? `${s.store} (${s.note})` : `${s.store}, filtered to your budget`}>
              🔍 {s.store}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
