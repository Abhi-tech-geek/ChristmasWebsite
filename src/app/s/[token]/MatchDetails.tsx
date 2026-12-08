import type { Match } from "@/lib/server/data";
import { formatInr, genericGiftIdeas, shoppingLinks } from "@/lib/shopping";
import WishItemView from "@/components/WishItemView";

export default function MatchDetails({ match, budget }: { match: Match; budget: number }) {
  if (match.wishlist.length) {
    return (
      <div className="fade-in" style={{ textAlign: "left", marginTop: 16 }}>
        <h3>🎁 {match.name}&apos;s wishlist</h3>
        <p className="muted small">Store links search for each item within your {formatInr(budget)} budget where the store supports it.</p>
        <ul className="wish-list">
          {match.wishlist.map((item, i) => (
            <li key={i}><WishItemView item={item} budget={budget} /></li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="fade-in" style={{ textAlign: "left", marginTop: 16 }}>
      <div className="alert info">
        {match.name} hasn&apos;t added a wishlist yet, check back later. Meanwhile, here are a few ideas within {formatInr(budget)}:
      </div>
      <ul className="wish-list">
        {genericGiftIdeas(budget).map((idea) => (
          <li key={idea} className="wish-item">
            <div className="title">{idea}</div>
            <div className="shops">
              {shoppingLinks(idea, budget).map((s) => (
                <a key={s.store} className="shop" href={s.href} target="_blank" rel="noopener noreferrer nofollow">
                  🔍 {s.store}
                </a>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
