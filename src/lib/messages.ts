/** Ready-to-paste messages the organiser sends on Teams. Pure, so it is unit-tested. */

import { formatBudget, type Budget } from "./shopping";

export type EventInfo = { name: string; budget: Budget; date: string };
export type Progress = { opened: boolean; revealed: boolean; wishlistFilled: boolean; giftBought?: boolean };
export type PendingStep = "open" | "reveal" | "wishlist" | "gift";


/** "Thu, 24 Dec" from "2026-12-24", independent of the viewer's time zone. */
export function formatExchangeDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", {
    weekday: "short", day: "numeric", month: "short", timeZone: "UTC",
  });
}

/** Today's date as YYYY-MM-DD in the viewer's own time zone. */
export const localToday = () => new Date().toLocaleDateString("en-CA");

/** Copies text; returns false when the clipboard is blocked, so the caller can show it for manual copying. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Whole days from `today` (YYYY-MM-DD) to the exchange date. */
export function daysUntil(date: string, today: string): number {
  const ms = (s: string) => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((ms(date) - ms(today)) / 86_400_000);
}

function whenLine(event: EventInfo, today: string): string {
  const days = daysUntil(event.date, today);
  const left = days > 1 ? ` (${days} days to go)` : days === 1 ? " (that's tomorrow!)" : days === 0 ? " (that's today!)" : "";
  return `📅 Exchange day: ${formatExchangeDate(event.date)}${left}`;
}

/** First message with someone's personal link. */
export function inviteMessage(name: string, link: string, event: EventInfo, drawn: boolean, today: string): string {
  return [
    `Hi ${name}! 🎅`,
    "",
    `You're in the "${event.name}" Secret Santa.`,
    drawn
      ? "Open your personal link to see who you're gifting and add your wishlist:"
      : "Open your personal link to add your wishlist. You'll see who you're gifting once names are drawn:",
    link,
    "",
    `💰 Budget: ${formatBudget(event.budget)}`,
    whenLine(event, today),
    "",
    "This link is just for you, so please don't share it. 🤫",
  ].join("\n");
}

/**
 * What this person still has to do, most important first. "open" already covers revealing.
 * `giftsDue` (names drawn, party not started) adds buying the gift once they know who it's for.
 */
export function pendingSteps(p: Progress, drawn: boolean, giftsDue = false): PendingStep[] {
  const steps: PendingStep[] = [];
  if (!p.opened) steps.push("open");
  else if (drawn && !p.revealed) steps.push("reveal");
  if (!p.wishlistFilled) steps.push("wishlist");
  if (giftsDue && p.revealed && !p.giftBought) steps.push("gift");
  return steps;
}

const STEP_TEXT: Record<PendingStep, string> = {
  open: "Open your link and find out who you're gifting",
  reveal: "Reveal who you're gifting (you haven't unwrapped your match yet)",
  wishlist: "Add a few wishlist ideas so your Santa gets it right",
  gift: "Get your gift (there are ideas within budget on your page), then tap \"I've bought the gift\"",
};
export const STEP_LABEL: Record<PendingStep, string> = {
  open: "Hasn't opened link",
  reveal: "Hasn't revealed",
  wishlist: "No wishlist",
  gift: "Gift not bought",
};

/** Friendly nudge listing only what this person still has to do. */
export function reminderMessage(name: string, link: string, steps: PendingStep[], event: EventInfo, drawn: boolean, today: string): string {
  const lines = steps.map((s) => `• ${s === "open" && !drawn ? "Open your link and start your wishlist" : STEP_TEXT[s]}`);
  return [
    `Hi ${name}! 🎄 A friendly Secret Santa reminder for "${event.name}":`,
    "",
    ...lines,
    "",
    `Your personal link: ${link}`,
    whenLine(event, today),
    "",
    "(Just for you, please don't share it.) 🎁",
  ].join("\n");
}
