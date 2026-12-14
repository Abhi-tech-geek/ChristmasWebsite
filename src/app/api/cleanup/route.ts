import { purgeExpiredEvents } from "@/lib/server/data";
import { BUCKETS, hit } from "@/lib/server/rateLimit";

/**
 * Deletes events whose retention period has ended. Called once a day by Vercel Cron (see vercel.json).
 * It is public on purpose: it can only delete data that is already due for deletion, so the
 * worst an outsider can do is run it early. A global rate limit stops hammering.
 */
export async function GET() {
  if (!(await hit(BUCKETS.cleanup, "all"))) {
    return Response.json({ ok: false, error: "Too many requests" }, { status: 429 });
  }
  const deleted = await purgeExpiredEvents();
  return Response.json({ ok: true, deleted }, { headers: { "Cache-Control": "no-store" } });
}
