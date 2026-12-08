import "server-only";
import { db } from "./db";
import { decryptToken, encryptToken, hashToken, newToken } from "./crypto";
import { createSecretSantaCycle, MIN_PARTICIPANTS } from "../assignment";
import type { WishlistItemInput } from "../validation";

export type EventRow = {
  id: string;
  name: string;
  budget_inr: number;
  exchange_date: string;
  pairs_generated_at: string | null;
  created_at: string;
};

export type WishlistItem = { title: string; note: string | null; url: string | null };

export type AdminParticipant = {
  id: string;
  name: string;
  token: string | null; // null only if APP_SECRET changed
  opened: boolean;
  wishlistFilled: boolean;
  revealed: boolean;
};

export class UserError extends Error {}

function fail(error: { message: string } | null, context: string): void {
  if (error) {
    console.error(context, error.message);
    throw new Error(`Database error (${context})`);
  }
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

export async function listEvents(): Promise<(EventRow & { participant_count: number })[]> {
  const { data, error } = await db()
    .from("events")
    .select("*, participants(count)")
    .order("created_at", { ascending: false });
  fail(error, "listEvents");
  return (data ?? []).map((e: EventRow & { participants: { count: number }[] }) => {
    const { participants, ...rest } = e;
    return { ...rest, participant_count: participants?.[0]?.count ?? 0 };
  });
}

export async function getEvent(eventId: string): Promise<EventRow | null> {
  const { data, error } = await db().from("events").select("*").eq("id", eventId).maybeSingle();
  fail(error, "getEvent");
  return data;
}

export async function createEvent(input: { name: string; budgetInr: number; exchangeDate: string }): Promise<string> {
  const { data, error } = await db()
    .from("events")
    .insert({ name: input.name, budget_inr: input.budgetInr, exchange_date: input.exchangeDate })
    .select("id")
    .single();
  fail(error, "createEvent");
  return data!.id;
}

export async function updateEvent(eventId: string, input: { name: string; budgetInr: number; exchangeDate: string }) {
  const { error } = await db()
    .from("events")
    .update({ name: input.name, budget_inr: input.budgetInr, exchange_date: input.exchangeDate })
    .eq("id", eventId);
  fail(error, "updateEvent");
}

export async function deleteEvent(eventId: string) {
  const { error } = await db().from("events").delete().eq("id", eventId);
  fail(error, "deleteEvent");
}

export async function listParticipantsForAdmin(eventId: string): Promise<AdminParticipant[]> {
  const { data, error } = await db()
    .from("participants")
    .select("id, name, token_encrypted, opened_at, revealed_at, wishlist_items(count)")
    .eq("event_id", eventId)
    .order("name", { ascending: true });
  fail(error, "listParticipantsForAdmin");
  return (data ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    token: decryptToken(p.token_encrypted),
    opened: !!p.opened_at,
    revealed: !!p.revealed_at,
    wishlistFilled: ((p.wishlist_items as { count: number }[])?.[0]?.count ?? 0) > 0,
  }));
}

async function assertPairsNotGenerated(eventId: string) {
  const event = await getEvent(eventId);
  if (!event) throw new UserError("Event not found.");
  if (event.pairs_generated_at) {
    throw new UserError("Pairs are already generated. Reset pairs first to change the participant list.");
  }
}

export async function addParticipants(eventId: string, names: string[]): Promise<number> {
  await assertPairsNotGenerated(eventId);
  const { count, error: countErr } = await db()
    .from("participants")
    .select("id", { count: "exact", head: true })
    .eq("event_id", eventId);
  fail(countErr, "countParticipants");
  if ((count ?? 0) + names.length > 500) throw new UserError("That's a lot of elves! Max 500 participants per event.");

  const rows = names.map((name) => {
    const token = newToken();
    return { event_id: eventId, name, token_hash: hashToken(token), token_encrypted: encryptToken(token) };
  });
  const { error } = await db().from("participants").insert(rows);
  if (error?.code === "23505") throw new UserError("Someone with that name is already in this event.");
  fail(error, "addParticipants");
  return rows.length;
}

export async function removeParticipant(eventId: string, participantId: string) {
  await assertPairsNotGenerated(eventId);
  const { error } = await db().from("participants").delete().eq("id", participantId).eq("event_id", eventId);
  fail(error, "removeParticipant");
}

/** Issues a fresh secret link; the old one stops working immediately. */
export async function regenerateLink(eventId: string, participantId: string) {
  const token = newToken();
  const { data, error } = await db()
    .from("participants")
    .update({ token_hash: hashToken(token), token_encrypted: encryptToken(token), opened_at: null })
    .eq("id", participantId)
    .eq("event_id", eventId)
    .select("id");
  fail(error, "regenerateLink");
  if (!data?.length) throw new UserError("Participant not found.");
}

export async function generatePairs(eventId: string) {
  const event = await getEvent(eventId);
  if (!event) throw new UserError("Event not found.");
  const { data, error } = await db().from("participants").select("id").eq("event_id", eventId);
  fail(error, "generatePairs:list");
  const ids = (data ?? []).map((p) => p.id as string);
  if (ids.length < MIN_PARTICIPANTS) {
    throw new UserError(`You need at least ${MIN_PARTICIPANTS} participants to generate pairs.`);
  }
  const pairs = createSecretSantaCycle(ids);
  const { error: rpcErr } = await db().rpc("replace_assignments", {
    p_event_id: eventId,
    p_givers: pairs.map((p) => p.giver),
    p_receivers: pairs.map((p) => p.receiver),
  });
  fail(rpcErr, "generatePairs:store");
}

export async function resetPairs(eventId: string) {
  const { error } = await db().rpc("reset_assignments", { p_event_id: eventId });
  fail(error, "resetPairs");
}

/** Danger zone only. */
export async function listPairs(eventId: string): Promise<{ giver: string; receiver: string }[]> {
  const { data, error } = await db()
    .from("assignments")
    .select("giver:participants!assignments_giver_id_fkey(name), receiver:participants!assignments_receiver_id_fkey(name)")
    .eq("event_id", eventId);
  fail(error, "listPairs");
  type Row = { giver: { name: string } | null; receiver: { name: string } | null };
  return ((data ?? []) as unknown as Row[])
    .map((r) => ({ giver: r.giver?.name ?? "?", receiver: r.receiver?.name ?? "?" }))
    .sort((a, b) => a.giver.localeCompare(b.giver));
}

// ---------------------------------------------------------------------------
// Participant (token-based)
// ---------------------------------------------------------------------------

export type ParticipantView = {
  id: string;
  name: string;
  event: Pick<EventRow, "name" | "budget_inr" | "exchange_date" | "pairs_generated_at">;
  revealed: boolean;
  wishlist: WishlistItem[];
};

export async function findParticipantByToken(token: string): Promise<ParticipantView | null> {
  const { data, error } = await db()
    .from("participants")
    .select("id, name, revealed_at, events(name, budget_inr, exchange_date, pairs_generated_at)")
    .eq("token_hash", hashToken(token))
    .maybeSingle();
  fail(error, "findParticipantByToken");
  if (!data) return null;
  return {
    id: data.id,
    name: data.name,
    revealed: !!data.revealed_at,
    event: data.events as unknown as ParticipantView["event"],
    wishlist: await getWishlist(data.id),
  };
}

export async function getWishlist(participantId: string): Promise<WishlistItem[]> {
  const { data, error } = await db()
    .from("wishlist_items")
    .select("title, note, url")
    .eq("participant_id", participantId)
    .order("position", { ascending: true });
  fail(error, "getWishlist");
  return data ?? [];
}

export async function markOpened(participantId: string) {
  const { error } = await db()
    .from("participants")
    .update({ opened_at: new Date().toISOString() })
    .eq("id", participantId)
    .is("opened_at", null);
  fail(error, "markOpened");
}

export async function saveWishlist(participantId: string, items: WishlistItemInput[]) {
  const { error } = await db().rpc("replace_wishlist", { p_participant_id: participantId, p_items: items });
  fail(error, "saveWishlist");
}

export type Match = { name: string; wishlist: WishlistItem[] };

/** Returns ONLY this participant's receiver. */
export async function getMatch(participantId: string): Promise<Match | null> {
  const { data, error } = await db()
    .from("assignments")
    .select("receiver_id, receiver:participants!assignments_receiver_id_fkey(name)")
    .eq("giver_id", participantId)
    .maybeSingle();
  fail(error, "getMatch");
  if (!data) return null;
  const receiver = data.receiver as unknown as { name: string } | null;
  return { name: receiver?.name ?? "?", wishlist: await getWishlist(data.receiver_id) };
}

export async function markRevealed(participantId: string) {
  const { error } = await db()
    .from("participants")
    .update({ revealed_at: new Date().toISOString() })
    .eq("id", participantId)
    .is("revealed_at", null);
  fail(error, "markRevealed");
}
