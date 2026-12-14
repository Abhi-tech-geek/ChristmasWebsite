import type { Match } from "@/lib/server/data";
import { formatBudget, formatInr, type Budget } from "@/lib/shopping";
import WishItemView from "@/components/WishItemView";
import GiftIdeas from "@/components/GiftIdeas";

export default function MatchDetails({ match, budget }: { match: Match; budget: Budget }) {
  // Full name: a first word alone can be a title ("Dr.") or a shared first name.
  const name = match.name;
  if (match.wishlist.length) {
    return (
      <div className="fade-in" style={{ textAlign: "left" }}>
        <h3>🎁 {name}&apos;s wishlist</h3>
        <p className="muted small">
          Store links search each item within your {formatBudget(budget)} budget (Myntra sorts by lowest price instead).
        </p>
        <ul className="wish-list stagger">
          {match.wishlist.map((item, i) => (
            <li key={i}><WishItemView item={item} index={i} budget={budget} /></li>
          ))}
        </ul>
        <details className="more-ideas">
          <summary>💡 Want more ideas? Gifts {budget.min ? `for ${formatBudget(budget)}` : `under ${formatInr(budget.max)}`}</summary>
          <GiftIdeas budget={budget} />
        </details>
      </div>
    );
  }

  return (
    <div className="fade-in" style={{ textAlign: "left" }}>
      <div className="alert info">
        <span aria-hidden="true">📭</span>
        <span>{name} hasn&apos;t added a wishlist yet, check back later. Meanwhile, here are some ideas within {formatBudget(budget)}:</span>
      </div>
      <GiftIdeas budget={budget} />
    </div>
  );
}
