"use client";

import { useEffect, useState } from "react";
import type { Match, WishlistItem } from "@/lib/server/data";
import type { Budget } from "@/lib/shopping";
import { markOpenedAction } from "./actions";
import WishlistEditor from "./WishlistEditor";
import Reveal from "./Reveal";

type Props = {
  token: string;
  budget: Budget;
  drawn: boolean;
  initialWishlist: WishlistItem[];
  initialMatch: Match | null;
};

function Steps({ revealed, hasWishlist, giftBought }: { revealed: boolean; hasWishlist: boolean; giftBought: boolean }) {
  const steps = [
    { label: "Reveal your match", icon: "🎁", done: revealed },
    { label: "Add your wishlist", icon: "📝", done: hasWishlist },
    { label: "Pick a gift", icon: "🛍️", done: giftBought },
  ];
  const current = steps.findIndex((s) => !s.done);
  return (
    <ol className="steps" aria-label="Your progress">
      {steps.map((s, i) => (
        <li key={s.label} className={s.done ? "done" : i === current ? "current" : ""} aria-current={i === current ? "step" : undefined}>
          <span className="dot" aria-hidden="true">{s.done ? "✓" : s.icon}</span>
          <span>{s.label}<span className="sr-only">{s.done ? " (done)" : ""}</span></span>
        </li>
      ))}
    </ol>
  );
}

export default function ParticipantApp({ token, budget, drawn, initialWishlist, initialMatch }: Props) {
  const [revealed, setRevealed] = useState(!!initialMatch);
  const [hasWishlist, setHasWishlist] = useState(initialWishlist.length > 0);
  const [giftBought, setGiftBought] = useState(!!initialMatch?.giftBought);

  useEffect(() => {
    // Runs only in a real browser, so link-preview bots don't mark the link as opened.
    markOpenedAction(token).catch(() => {});
  }, [token]);

  return (
    <>
      <Steps revealed={revealed} hasWishlist={hasWishlist} giftBought={giftBought} />
      <Reveal token={token} budget={budget} drawn={drawn} initialMatch={initialMatch}
        onRevealed={() => setRevealed(true)} onGiftChange={setGiftBought} />
      <WishlistEditor token={token} initial={initialWishlist} onSaved={(n) => setHasWishlist(n > 0)} />
    </>
  );
}
