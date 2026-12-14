import "server-only";
import { connection } from "next/server";
import { checkEnv, type EnvCheck } from "../setupCheck";
import { db } from "./db";

export type DbStatus = "ok" | "missing_tables" | "needs_update" | "bad_key" | "unreachable" | "skipped";
export type SetupStatus = { ready: boolean; env: EnvCheck[]; db: DbStatus };

/** Used by /admin to guide first-time setup. Never exposes setting values. */
export async function getSetupStatus(): Promise<SetupStatus> {
  // Mark the page as request-time before touching the network, so a build
  // never tries to prerender it (and never logs Next's internal bailout as a DB error).
  await connection();
  const env = checkEnv(process.env);
  if (env.some((e) => !e.ok)) return { ready: false, env, db: "skipped" };

  let status: DbStatus = "ok";
  try {
    const { error, status: http } = await db().from("rate_limits").select("key").limit(1);
    // Note: a HEAD request would hide a 404 (missing table), so use a tiny GET.
    if (error || http >= 400) {
      const code = error?.code ?? "";
      if (code === "PGRST205" || code === "42P01" || http === 404) status = "missing_tables";
      else if (code === "42501" || http === 401 || http === 403 || /api key|jwt/i.test(error?.message ?? "")) status = "bad_key";
      else status = "unreachable";
      console.error("setup check:", code, http, error?.message);
    }
    if (status === "ok") {
      // Later migrations (0002-0004) add tables and columns: an older database is reachable but needs updating.
      const checks = await Promise.all([
        db().from("gift_photos").select("id").limit(1),
        db().from("assignments").select("gift_bought_at").limit(1),
        db().from("events").select("budget_min_inr").limit(1),
      ]);
      const missing = checks.find((c) => c.error)?.error;
      if (missing) {
        status = "needs_update";
        console.error("setup check: database needs update:", missing.message);
      }
    }
  } catch (e) {
    console.error("setup check failed", e);
    status = "unreachable";
  }
  return { ready: status === "ok", env, db: status };
}
