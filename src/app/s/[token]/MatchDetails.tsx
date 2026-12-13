import type { Match } from "@/lib/server/data";
import { formatInr, genericGiftIdeas } from "@/lib/shopping";
import WishItemView, { ShopChips } from "@/components/WishItemView";

export default function MatchDetails({ match, budget }: { match: Match; budget: number }) {
  // Full name: a first word alone can be a title ("Dr.") or a shared first name.
  const name = match.name;
  if (match.wishlist.length) {
    return (
      <div className="fade-in" style={{ textAlign: "left" }}>
        <h3>🎁 {name}&apos;s wishlist</h3>
        <p className="muted small">
          Store links search each item within your {formatInr(budget)} budget (Myntra sorts by lowest price instead).
        </p>
        <ul className="wish-list stagger">
          {match.wishlist.map((item, i) => (
            <li key={i}><WishItemView item={item} index={i} budget={budget} /></li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="fade-in" style={{ textAlign: "left" }}>
      <div className="alert info">
        <span aria-hidden="true">📭</span>
        <span>{name} hasn&apos;t added a wishlist yet, check back later. Meanwhile, here are a few ideas within {formatInr(budget)}:</span>
      </div>
      <ul className="wish-list stagger">
        {genericGiftIdeas(budget).map((idea) => (
          <li key={idea} className="wish-item">
            <span className="wish-num idea" aria-hidden="true">💡</span>
            <div className="title">{idea}</div>
            <ShopChips query={idea} budget={budget} />
          </li>
        ))}
      </ul>
    </div>
  );
}
