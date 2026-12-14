import { purgeExpiredEvents } from "@/lib/server/data";
import { safeEqual } from "@/lib/server/crypto";
import { BUCKETS, hit } from "@/lib/server/rateLimit";

/**
 * Deletes events whose retention period has ended. Called once a day by Vercel Cron (see vercel.json).
 *
 * It only ever deletes data that is already due for deletion, so running it early is harmless.
 * - With CRON_SECRET set (optional), Vercel Cron sends it as a bearer token and is never rate limited.
 * - Every other caller is rate limited per IP, so nobody can use up a shared quota and block the daily run.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization") ?? "";
  const trusted = !!secret && safeEqual(auth, `Bearer ${secret}`);
  if (!trusted && !(await hit(BUCKETS.cleanup))) {
    return Response.json({ ok: false, error: "Too many requests" }, { status: 429 });
  }
  const deleted = await purgeExpiredEvents();
  return Response.json({ ok: true, deleted }, { headers: { "Cache-Control": "no-store" } });
}
