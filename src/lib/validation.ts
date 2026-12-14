import { isPastRetention, RETENTION_DAYS, utcToday } from "./privacy";

export const MAX_WISHLIST_ITEMS = 5;
export const LIMITS = {
  eventName: 100,
  participantName: 60,
  title: 100,
  note: 300,
  url: 500,
} as const;

export type WishlistItemInput = { title: string; note: string | null; url: string | null };

/**
 * Normalises user text: NFC, strips control and zero-width/bidi characters,
 * collapses whitespace (newlines allowed only where multiline=true), trims.
 * React escapes everything on render, so this is defence in depth and keeps
 * stored data tidy.
 */
export function cleanText(input: unknown, maxLen: number, multiline = false): string {
  if (typeof input !== "string") return "";
  let s = input.normalize("NFC");
  // Remove C0/C1 controls (keep \n if multiline), zero-width and bidi override chars.
  s = s.replace(multiline ? /[\u0000-\u0009\u000B-\u001F\u007F-\u009F]/g : /[\u0000-\u001F\u007F-\u009F]/g, multiline ? "" : " ");
  s = s.replace(/[​-‏‪-‮⁦-⁩﻿]/g, "");
  s = s.replace(/<|>/g, ""); // no angle brackets in plain-text fields
  s = multiline ? s.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n") : s.replace(/\s+/g, " ");
  s = s.trim();
  return Array.from(s).slice(0, maxLen).join("").trim();
}

/** Accepts only absolute http(s) URLs without credentials. Returns normalised URL or null. */
export function safeUrl(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const raw = input.trim();
  if (!raw || raw.length > LIMITS.url) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  if (!url.hostname || !url.hostname.includes(".")) return null;
  const out = url.toString();
  return out.length <= LIMITS.url ? out : null;
}

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

export function validateWishlist(input: unknown): ValidationResult<WishlistItemInput[]> {
  if (!Array.isArray(input)) return { ok: false, error: "Invalid wishlist." };
  if (input.length > MAX_WISHLIST_ITEMS) {
    return { ok: false, error: `You can add up to ${MAX_WISHLIST_ITEMS} items.` };
  }
  const items: WishlistItemInput[] = [];
  for (let i = 0; i < input.length; i++) {
    const raw = input[i] as Record<string, unknown> | null;
    if (!raw || typeof raw !== "object") return { ok: false, error: "Invalid wishlist item." };
    const title = cleanText(raw.title, LIMITS.title);
    const note = cleanText(raw.note, LIMITS.note, true);
    const urlRaw = typeof raw.url === "string" ? raw.url.trim() : "";
    // Skip completely empty rows.
    if (!title && !note && !urlRaw) continue;
    if (!title) return { ok: false, error: `Item ${i + 1}: please add a title.` };
    let url: string | null = null;
    if (urlRaw) {
      url = safeUrl(urlRaw);
      if (!url) return { ok: false, error: `Item ${i + 1}: link must be a full http:// or https:// address.` };
    }
    items.push({ title, note: note || null, url });
  }
  return { ok: true, value: items };
}

export function validateEventInput(input: {
  name: unknown;
  budget: unknown;
  budgetMin?: unknown;
  date: unknown;
}): ValidationResult<{ name: string; budgetInr: number; budgetMinInr: number | null; exchangeDate: string }> {
  const name = cleanText(input.name, LIMITS.eventName);
  if (!name) return { ok: false, error: "Event name is required." };
  const budgetInr = Number(input.budget);
  if (!Number.isInteger(budgetInr) || budgetInr < 1 || budgetInr > 1_000_000) {
    return { ok: false, error: "Budget must be a whole number of rupees between 1 and 10,00,000." };
  }
  // Optional minimum: empty means "up to" the maximum.
  const rawMin = typeof input.budgetMin === "string" ? input.budgetMin.trim() : input.budgetMin ?? "";
  let budgetMinInr: number | null = null;
  if (rawMin !== "" && rawMin !== null) {
    budgetMinInr = Number(rawMin);
    if (!Number.isInteger(budgetMinInr) || budgetMinInr < 0) {
      return { ok: false, error: "Minimum budget must be a whole number of rupees (or leave it empty)." };
    }
    if (budgetMinInr === 0) budgetMinInr = null;
    else if (budgetMinInr >= budgetInr) {
      return { ok: false, error: "The minimum budget must be less than the maximum (for example ₹500 to ₹1,000)." };
    }
  }
  const date = typeof input.date === "string" ? input.date : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date + "T00:00:00Z"))) {
    return { ok: false, error: "Please choose a valid exchange date." };
  }
  if (isPastRetention(date, utcToday())) {
    return { ok: false, error: `That date is more than ${RETENTION_DAYS} days ago. Events are deleted ${RETENTION_DAYS} days after the exchange, so pick a later date.` };
  }
  return { ok: true, value: { name, budgetInr, budgetMinInr, exchangeDate: date } };
}

/** Accepts one name or many separated by newlines/commas. */
export function parseParticipantNames(input: unknown): string[] {
  if (typeof input !== "string") return [];
  const seen = new Set<string>();
  const names: string[] = [];
  for (const part of input.split(/[\n,]/)) {
    const name = cleanText(part, LIMITS.participantName);
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    names.push(name);
  }
  return names;
}

/** base64url, 32 random bytes => 43 chars. */
export const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
export function isWellFormedToken(token: unknown): token is string {
  return typeof token === "string" && TOKEN_PATTERN.test(token);
}

export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUuid(v: unknown): v is string {
  return typeof v === "string" && UUID_PATTERN.test(v);
}
