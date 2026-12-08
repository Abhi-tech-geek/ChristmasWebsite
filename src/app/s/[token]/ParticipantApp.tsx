"use client";

import { useEffect } from "react";
import type { Match, WishlistItem } from "@/lib/server/data";
import { markOpenedAction } from "./actions";
import WishlistEditor from "./WishlistEditor";
import Reveal from "./Reveal";

type Props = {
  token: string;
  budget: number;
  drawn: boolean;
  initialWishlist: WishlistItem[];
  initialMatch: Match | null;
};

export default function ParticipantApp({ token, budget, drawn, initialWishlist, initialMatch }: Props) {
  useEffect(() => {
    // Runs only in a real browser, so link-preview bots don't mark the link as opened.
    markOpenedAction(token).catch(() => {});
  }, [token]);

  return (
    <>
      <Reveal token={token} budget={budget} drawn={drawn} initialMatch={initialMatch} />
      <WishlistEditor token={token} initial={initialWishlist} />
    </>
  );
}
