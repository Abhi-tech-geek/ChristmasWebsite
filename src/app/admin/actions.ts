"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkAdminPassword, endAdminSession, isAdmin, startAdminSession } from "@/lib/server/auth";
import { BUCKETS, hit, isBlocked } from "@/lib/server/rateLimit";
import * as data from "@/lib/server/data";
import { isUuid, parseParticipantNames, validateEventInput } from "@/lib/validation";
import { checkNamesForContactInfo } from "@/lib/privacy";

export type ActionState = { ok: boolean; error?: string; message?: string } | null;

const SESSION_EXPIRED: ActionState = { ok: false, error: "Your admin session expired. Please refresh and log in again." };

/** Checks the password with per-IP and global brute-force limits. */
async function verifyPasswordRateLimited(password: unknown): Promise<string | null> {
  if ((await isBlocked(BUCKETS.adminLogin)) || (await isBlocked(BUCKETS.adminLoginGlobal, "all"))) {
    return "Too many failed attempts. Please wait 15 minutes and try again.";
  }
  if (checkAdminPassword(password)) return null;
  await hit(BUCKETS.adminLogin);
  await hit(BUCKETS.adminLoginGlobal, "all");
  return "Incorrect password.";
}

/** Wraps an admin mutation: auth check, error mapping, revalidation. */
async function adminMutation(path: string, fn: () => Promise<string | void>): Promise<ActionState> {
  if (!(await isAdmin())) return SESSION_EXPIRED;
  try {
    const message = await fn();
    revalidatePath(path);
    return { ok: true, message: message || undefined };
  } catch (e) {
    if (e instanceof data.UserError) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const error = await verifyPasswordRateLimited(formData.get("password"));
  if (error) return { ok: false, error };
  await startAdminSession();
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  await endAdminSession();
  redirect("/admin");
}

export async function createEventAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await isAdmin())) return SESSION_EXPIRED;
  const parsed = validateEventInput({
    name: formData.get("name"),
    budget: formData.get("budget"),
    budgetMin: formData.get("budgetMin"),
    date: formData.get("date"),
  });
  if (!parsed.ok) return { ok: false, error: parsed.error };
  const id = await data.createEvent(parsed.value);
  redirect(`/admin/events/${id}`);
}

export async function updateEventAction(eventId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isUuid(eventId)) return { ok: false, error: "Invalid event." };
  const parsed = validateEventInput({
    name: formData.get("name"),
    budget: formData.get("budget"),
    budgetMin: formData.get("budgetMin"),
    date: formData.get("date"),
  });
  if (!parsed.ok) return { ok: false, error: parsed.error };
  return adminMutation(`/admin/events/${eventId}`, async () => {
    await data.updateEvent(eventId, parsed.value);
    return "Event updated.";
  });
}

export async function addParticipantsAction(eventId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isUuid(eventId)) return { ok: false, error: "Invalid event." };
  const names = parseParticipantNames(formData.get("names"));
  if (!names.length) return { ok: false, error: "Enter at least one name." };
  // Data minimisation: only names are stored, never emails or phone numbers.
  const contactError = checkNamesForContactInfo(names);
  if (contactError) return { ok: false, error: contactError };
  return adminMutation(`/admin/events/${eventId}`, async () => {
    const n = await data.addParticipants(eventId, names);
    return `Added ${n} participant${n === 1 ? "" : "s"}.`;
  });
}

export async function removeParticipantAction(eventId: string, participantId: string): Promise<ActionState> {
  if (!isUuid(eventId) || !isUuid(participantId)) return { ok: false, error: "Invalid request." };
  return adminMutation(`/admin/events/${eventId}`, () => data.removeParticipant(eventId, participantId));
}

export async function regenerateLinkAction(eventId: string, participantId: string): Promise<ActionState> {
  if (!isUuid(eventId) || !isUuid(participantId)) return { ok: false, error: "Invalid request." };
  return adminMutation(`/admin/events/${eventId}`, async () => {
    await data.regenerateLink(eventId, participantId);
    return "New link created. The old link no longer works.";
  });
}

export async function generatePairsAction(eventId: string): Promise<ActionState> {
  if (!isUuid(eventId)) return { ok: false, error: "Invalid event." };
  return adminMutation(`/admin/events/${eventId}`, async () => {
    await data.generatePairs(eventId);
    return "Pairs generated! 🎉 Send everyone their link.";
  });
}

export async function resetPairsAction(eventId: string): Promise<ActionState> {
  if (!isUuid(eventId)) return { ok: false, error: "Invalid event." };
  return adminMutation(`/admin/events/${eventId}`, async () => {
    await data.resetPairs(eventId);
    return "Pairs cleared. You can now edit participants.";
  });
}

export async function deleteEventAction(eventId: string, password: string): Promise<ActionState> {
  if (!(await isAdmin())) return SESSION_EXPIRED;
  if (!isUuid(eventId)) return { ok: false, error: "Invalid event." };
  const error = await verifyPasswordRateLimited(password);
  if (error) return { ok: false, error };
  await data.deleteEvent(eventId);
  revalidatePath("/admin");
  redirect("/admin");
}

/** Danger zone: returns the full pairing list only after the admin re-enters the password. */
export async function viewPairsAction(
  eventId: string,
  password: string,
): Promise<{ ok: true; pairs: { giver: string; receiver: string }[] } | { ok: false; error: string }> {
  if (!(await isAdmin())) return { ok: false, error: SESSION_EXPIRED!.error! };
  if (!isUuid(eventId)) return { ok: false, error: "Invalid event." };
  const error = await verifyPasswordRateLimited(password);
  if (error) return { ok: false, error };
  return { ok: true, pairs: await data.listPairs(eventId) };
}

/** Starts the party (reveals every Santa, locks guesses, opens the photo wall), or undoes it. */
export async function setPartyAction(eventId: string, started: boolean): Promise<ActionState> {
  if (!isUuid(eventId) || typeof started !== "boolean") return { ok: false, error: "Invalid request." };
  return adminMutation(`/admin/events/${eventId}`, async () => {
    await data.setPartyStarted(eventId, started);
    return started ? "🎉 Party started! Everyone can now see their Santa." : "Party undone. Santas are hidden again.";
  });
}

export async function deletePhotoAction(eventId: string, photoId: string): Promise<ActionState> {
  if (!isUuid(eventId) || !isUuid(photoId)) return { ok: false, error: "Invalid request." };
  return adminMutation(`/admin/events/${eventId}`, async () => {
    await data.deletePhoto({ eventId, photoId });
    return "Photo removed.";
  });
}
