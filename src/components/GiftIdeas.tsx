"use client";

import { useState } from "react";
import { formatBudget, formatInr, giftIdeasByCategory, type Budget } from "@/lib/shopping";
import { ShopChips } from "./WishItemView";

/** Gift ideas that fit the budget, grouped into categories the Santa can flip through. */
export default function GiftIdeas({ budget }: { budget: Budget }) {
  const groups = giftIdeasByCategory(budget);
  const [active, setActive] = useState(groups[0]?.category.id ?? "");
  if (!groups.length) return null;
  const current = groups.find((g) => g.category.id === active) ?? groups[0];

  return (
    <div className="gift-ideas">
      <div className="idea-tabs" role="tablist" aria-label="Gift idea categories">
        {groups.map(({ category }) => (
          <button key={category.id} type="button" role="tab" id={`tab-${category.id}`}
            aria-selected={category.id === current.category.id} aria-controls="idea-panel"
            className={`idea-tab ${category.id === current.category.id ? "on" : ""}`}
            onClick={() => setActive(category.id)}>
            <span aria-hidden="true">{category.emoji}</span> {category.label}
          </button>
        ))}
      </div>
      <ul id="idea-panel" role="tabpanel" aria-labelledby={`tab-${current.category.id}`} className="wish-list idea-list" key={current.category.id}>
        {current.ideas.map((idea) => (
          <li key={idea.name} className="wish-item">
            <span className="wish-num idea" aria-hidden="true">{current.category.emoji}</span>
            <div className="title">
              {idea.name} <span className="idea-price">around {formatInr(idea.price)}</span>
            </div>
            <ShopChips query={idea.name} budget={budget} />
          </li>
        ))}
      </ul>
      <p className="muted small" style={{ margin: "8px 0 0" }}>
        Prices are rough guides. Store links only show items within {formatBudget(budget)} where the store allows it.
      </p>
    </div>
  );
}
