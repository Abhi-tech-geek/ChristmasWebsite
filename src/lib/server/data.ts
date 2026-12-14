import "server-only";
import { db } from "./db";
import { decryptToken, encryptToken, hashToken, newToken } from "./crypto";
import { createSecretSantaCycle, MIN_PARTICIPANTS } from "../assignment";
import type { WishlistItemInput } from "../validation";
import { computeLeaderboard, PHOTO_EXT, type Leaderboard, type PhotoMime } from "../party";
import { signedPhotoUrl } from "./photoUrl";
import { retentionCutoff, utcToday } from "../privacy";

const PHOTO_BUCKET = "gift-photos";

export type EventRow = {
  id: string;
  name: string;
  budget_inr: number;
  budget_min_inr: number | null;
  exchange_date: string;
  pairs_generated_at: string | null;
  santas_revealed_at: string | null;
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
  guessed: boolean;
  giftBought: boolean;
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

type EventInput = { name: string; budgetInr: number; budgetMinInr: number | null; exchangeDate: string };

export async function createEvent(input: EventInput): Promise<string> {
  const { data, error } = await db()
    .from("events")
    .insert({ name: input.name, budget_inr: input.budgetInr, budget_min_inr: input.budgetMinInr, exchange_date: input.exchangeDate })
    .select("id")
    .single();
  fail(error, "createEvent");
  return data!.id;
}

export async function updateEvent(eventId: string, input: EventInput) {
  const { error } = await db()
    .from("events")
    .update({ name: input.name, budget_inr: input.budgetInr, budget_min_inr: input.budgetMinInr, exchange_date: input.exchangeDate })
    .eq("id", eventId);
  fail(error, "updateEvent");
}

export async function deleteEvent(eventId: string) {
  // Photo files live in storage, outside the database cascade: remove them first.
  const { data: photos, error: listErr } = await db().from("gift_photos").select("storage_path").eq("event_id", eventId);
  fail(listErr, "deleteEvent:photos");
  await removePhotoFiles((photos ?? []).map((p) => p.storage_path as string));
  const { error } = await db().from("events").delete().eq("id", eventId);
  fail(error, "deleteEvent");
}

/**
 * Deletes every event (people, wishlists, pairs, guesses, photos) whose retention period has ended.
 * Safe to run any time and as often as you like: it only touches events past their deletion date.
 */
export async function purgeExpiredEvents(): Promise<number> {
  const { data, error } = await db().from("events").select("id").lte("exchange_date", retentionCutoff(utcToday()));
  fail(error, "purgeExpiredEvents");
  for (const { id } of data ?? []) await deleteEvent(id as string);
  return data?.length ?? 0;
}

export async function listParticipantsForAdmin(eventId: string): Promise<AdminParticipant[]> {
  const { data, error } = await db()
    .from("participants")
    .select("id, name, token_encrypted, opened_at, revealed_at, guess_id, wishlist_items(count), gift:assignments!assignments_giver_id_fkey(gift_bought_at)")
    .eq("event_id", eventId)
    .order("name", { ascending: true });
  fail(error, "listParticipantsForAdmin");
  return (data ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    token: decryptToken(p.token_encrypted),
    opened: !!p.opened_at,
    revealed: !!p.revealed_at,
    guessed: !!p.guess_id,
    giftBought: boughtAt(p.gift),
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
  eventId: string;
  name: string;
  event: Pick<EventRow, "name" | "budget_inr" | "budget_min_inr" | "exchange_date" | "pairs_generated_at" | "santas_revealed_at">;
  revealed: boolean;
  guessId: string | null;
  wishlist: WishlistItem[];
};

export async function findParticipantByToken(token: string): Promise<ParticipantView | null> {
  const { data, error } = await db()
    .from("participants")
    .select("id, event_id, name, revealed_at, guess_id, events(name, budget_inr, budget_min_inr, exchange_date, pairs_generated_at, santas_revealed_at), wishlist_items(title, note, url, position)")
    .eq("token_hash", hashToken(token))
    .maybeSingle();
  fail(error, "findParticipantByToken");
  if (!data) return null;
  return {
    id: data.id,
    eventId: data.event_id,
    name: data.name,
    revealed: !!data.revealed_at,
    guessId: data.guess_id ?? null,
    event: data.events as unknown as ParticipantView["event"],
    // Fetched in the same query as the participant: one database round trip instead of two.
    wishlist: sortWishes(data.wishlist_items as WishRow[]),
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

export type Match = { name: string; wishlist: WishlistItem[]; giftBought: boolean };

/** The giver's pair row, embedded one-to-one (object) or, defensively, as a one-item array. */
const boughtAt = (gift: unknown): boolean => {
  const row = (Array.isArray(gift) ? gift[0] : gift) as { gift_bought_at?: string | null } | null | undefined;
  return !!row?.gift_bought_at;
};

type WishRow = WishlistItem & { position: number };
/** Orders embedded wishlist rows and strips the position column. */
const sortWishes = (rows: WishRow[] | null | undefined): WishlistItem[] =>
  [...(rows ?? [])].sort((a, b) => a.position - b.position).map(({ title, note, url }) => ({ title, note, url }));

/** Returns ONLY this participant's receiver. */
export async function getMatch(participantId: string): Promise<Match | null> {
  const { data, error } = await db()
    .from("assignments")
    .select("gift_bought_at, receiver:participants!assignments_receiver_id_fkey(name, wishlist_items(title, note, url, position))")
    .eq("giver_id", participantId)
    .maybeSingle();
  fail(error, "getMatch");
  if (!data) return null;
  const receiver = data.receiver as unknown as { name: string; wishlist_items: WishRow[] } | null;
  return { name: receiver?.name ?? "?", wishlist: sortWishes(receiver?.wishlist_items), giftBought: !!data.gift_bought_at };
}

/** The giver ticks (or unticks) "I've bought the gift". Returns false if they have no pair yet. */
export async function setGiftBought(participantId: string, bought: boolean): Promise<boolean> {
  const { data, error } = await db()
    .from("assignments")
    .update({ gift_bought_at: bought ? new Date().toISOString() : null })
    .eq("giver_id", participantId)
    .select("giver_id");
  fail(error, "setGiftBought");
  return (data?.length ?? 0) > 0;
}

export async function markRevealed(participantId: string) {
  const { error } = await db()
    .from("participants")
    .update({ revealed_at: new Date().toISOString() })
    .eq("id", participantId)
    .is("revealed_at", null);
  fail(error, "markRevealed");
}

// ---------------------------------------------------------------------------
// Party: "Guess your Santa"
// ---------------------------------------------------------------------------

export type Person = { id: string; name: string };

/** Everyone in the event except the participant themself (the people they could guess). */
export async function listGuessOptions(eventId: string, selfId: string): Promise<Person[]> {
  const { data, error } = await db()
    .from("participants")
    .select("id, name")
    .eq("event_id", eventId)
    .neq("id", selfId)
    .order("name", { ascending: true });
  fail(error, "listGuessOptions");
  return data ?? [];
}

/** Saves (or clears, with null) a guess. Returns false if guessing is closed or the guess is invalid. */
export async function setGuess(participantId: string, guessId: string | null): Promise<boolean> {
  const { error } = await db().rpc("set_guess", { p_participant_id: participantId, p_guess_id: guessId });
  if (error) {
    console.error("setGuess", error.message);
    return false;
  }
  return true;
}

/** Who gave a gift to this participant. Only call once the party has started. */
export async function getMySanta(participantId: string): Promise<Person | null> {
  const { data, error } = await db()
    .from("assignments")
    .select("giver_id, giver:participants!assignments_giver_id_fkey(name)")
    .eq("receiver_id", participantId)
    .maybeSingle();
  fail(error, "getMySanta");
  if (!data) return null;
  return { id: data.giver_id, name: (data.giver as unknown as { name: string } | null)?.name ?? "?" };
}

export async function getLeaderboard(eventId: string): Promise<Leaderboard> {
  const [people, pairs] = await Promise.all([
    db().from("participants").select("id, name, guess_id").eq("event_id", eventId),
    db().from("assignments").select("giver_id, receiver_id").eq("event_id", eventId),
  ]);
  fail(people.error, "getLeaderboard:people");
  fail(pairs.error, "getLeaderboard:pairs");
  return computeLeaderboard(people.data ?? [], pairs.data ?? []);
}

/** Starts (or undoes) the party: reveals every Santa, locks guesses and opens the photo wall. */
export async function setPartyStarted(eventId: string, started: boolean) {
  const event = await getEvent(eventId);
  if (!event) throw new UserError("Event not found.");
  if (started && !event.pairs_generated_at) throw new UserError("Draw names first.");
  const { error } = await db()
    .from("events")
    .update({ santas_revealed_at: started ? new Date().toISOString() : null })
    .eq("id", eventId);
  fail(error, "setPartyStarted");
}

// ---------------------------------------------------------------------------
// Party: gift photo wall
// ---------------------------------------------------------------------------

export type Photo = { id: string; url: string; caption: string | null; by: string; participantId: string };

export async function listPhotos(eventId: string): Promise<Photo[]> {
  const { data, error } = await db()
    .from("gift_photos")
    .select("id, caption, participant_id, created_at, participants(name)")
    .eq("event_id", eventId)
    .order("created_at", { ascending: false });
  fail(error, "listPhotos");
  return (data ?? []).map((p) => ({
    id: p.id,
    url: signedPhotoUrl(p.id),
    caption: p.caption,
    participantId: p.participant_id,
    by: (p.participants as unknown as { name: string } | null)?.name ?? "?",
  }));
}

/** Storage path and type of a photo, for the image route. */
export async function getPhotoFile(photoId: string): Promise<{ path: string; mime: string } | null> {
  const { data, error } = await db().from("gift_photos").select("storage_path, mime_type").eq("id", photoId).maybeSingle();
  fail(error, "getPhotoFile");
  return data ? { path: data.storage_path, mime: data.mime_type } : null;
}

export async function downloadPhoto(path: string): Promise<ArrayBuffer | null> {
  const { data, error } = await db().storage.from(PHOTO_BUCKET).download(path);
  if (error || !data) {
    console.error("downloadPhoto", error?.message);
    return null;
  }
  return data.arrayBuffer();
}

async function removePhotoFiles(paths: string[]) {
  if (!paths.length) return;
  const { error } = await db().storage.from(PHOTO_BUCKET).remove(paths);
  // A leftover file is harmless (private bucket, no row points to it), so just log.
  if (error) console.error("removePhotoFiles", error.message);
}

/** Adds or replaces a participant's photo (one per person). */
export async function savePhoto(eventId: string, participantId: string, bytes: Uint8Array, mime: PhotoMime, caption: string | null) {
  const path = `${eventId}/${participantId}/${crypto.randomUUID()}.${PHOTO_EXT[mime]}`;
  const { error: upErr } = await db().storage.from(PHOTO_BUCKET).upload(path, bytes, { contentType: mime, upsert: false });
  if (upErr) {
    console.error("savePhoto:upload", upErr.message);
    throw new Error("Database error (savePhoto:upload)");
  }

  const { data: old, error: oldErr } = await db()
    .from("gift_photos").select("storage_path").eq("participant_id", participantId).maybeSingle();
  if (oldErr) {
    await removePhotoFiles([path]);
    fail(oldErr, "savePhoto:old");
  }

  const { error } = await db()
    .from("gift_photos")
    .upsert(
      // A fresh id on every replace gives the photo a new URL, so browsers never show a cached old photo.
      { id: crypto.randomUUID(), event_id: eventId, participant_id: participantId, storage_path: path, mime_type: mime, caption, created_at: new Date().toISOString() },
      { onConflict: "participant_id" },
    );
  if (error) {
    await removePhotoFiles([path]);
    fail(error, "savePhoto:row");
  }
  if (old?.storage_path) await removePhotoFiles([old.storage_path]);
}

/** Deletes a photo. Scope it by participant (their own) or by event (organiser). */
export async function deletePhoto(scope: { participantId: string } | { eventId: string; photoId: string }) {
  let q = db().from("gift_photos").delete();
  q = "participantId" in scope ? q.eq("participant_id", scope.participantId) : q.eq("id", scope.photoId).eq("event_id", scope.eventId);
  const { data, error } = await q.select("storage_path");
  fail(error, "deletePhoto");
  await removePhotoFiles((data ?? []).map((p) => p.storage_path as string));
}
