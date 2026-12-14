import type { WishlistItem } from "@/lib/server/data";
import { shoppingLinks, type Budget } from "@/lib/shopping";
import { safeUrl } from "@/lib/validation";

export function ShopChips({ query, budget }: { query: string; budget: Budget }) {
  return (
    <div className="shops" aria-label={`Search for ${query} in stores`}>
      {shoppingLinks(query, budget).map((s) => (
        <a key={s.store} className="shop" data-store={s.store} href={s.href} target="_blank" rel="noopener noreferrer nofollow"
          title={s.note ? `${s.store} (${s.note})` : `${s.store}, filtered to your budget`}>
          <span className="dot" aria-hidden="true" /> {s.store}
          <span className="sr-only"> (opens in new tab)</span>
        </a>
      ))}
    </div>
  );
}

/** Renders one wishlist item. Links are re-validated before rendering (http/https only). */
export default function WishItemView({ item, index, budget }: { item: WishlistItem; index: number; budget?: Budget }) {
  const url = item.url ? safeUrl(item.url) : null;
  let host = "";
  if (url) {
    try { host = new URL(url).hostname.replace(/^www\./, ""); } catch { /* ignore */ }
  }
  return (
    <div className="wish-item">
      <span className="wish-num" aria-hidden="true">{index + 1}</span>
      <div className="title">{item.title}</div>
      {item.note && <p className="note">{item.note}</p>}
      {url && (
        <a className="link" href={url} target="_blank" rel="noopener noreferrer nofollow">
          🔗 View on {host} <span aria-hidden="true">↗</span><span className="sr-only"> (opens in new tab)</span>
        </a>
      )}
      {budget !== undefined && <ShopChips query={item.title} budget={budget} />}
    </div>
  );
}
