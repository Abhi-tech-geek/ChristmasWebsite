import "server-only";
import { db } from "./db";
import { clientIp } from "./ip";
import { sha256Hex } from "./crypto";

export type Bucket = { name: string; limit: number; windowSeconds: number };

export const BUCKETS = {
  /** Every participant page load / action, per IP. */
  tokenRoute: { name: "token", limit: 60, windowSeconds: 60 },
  /** Requests with an unknown token, per IP. Stops guessing. */
  tokenMiss: { name: "token-miss", limit: 10, windowSeconds: 15 * 60 },
  /** Wrong admin passwords, per IP. */
  adminLogin: { name: "admin-login", limit: 5, windowSeconds: 15 * 60 },
  /** Global cap on wrong admin passwords, across all IPs. */
  adminLoginGlobal: { name: "admin-login-global", limit: 50, windowSeconds: 60 * 60 },
  /** Gift photo uploads, per participant (offices often share one IP). */
  photoUpload: { name: "photo-upload", limit: 10, windowSeconds: 60 * 60 },
} satisfies Record<string, Bucket>;

/**
 * Counts one hit and returns true if still within the limit.
 * Fails closed: if the limiter itself errors, the request is refused.
 */
export async function hit(bucket: Bucket, subject?: string): Promise<boolean> {
  const who = subject ?? sha256Hex(await clientIp()).slice(0, 32);
  const { data, error } = await db().rpc("rate_limit_hit", {
    p_key: `${bucket.name}:${who}`,
    p_limit: bucket.limit,
    p_window_seconds: bucket.windowSeconds,
  });
  if (error) {
    console.error("rate limiter error", error.message);
    return false;
  }
  return data === true;
}

/** Checks whether a bucket is already exhausted, without counting a hit. */
export async function isBlocked(bucket: Bucket, subject?: string): Promise<boolean> {
  const who = subject ?? sha256Hex(await clientIp()).slice(0, 32);
  const { data, error } = await db()
    .from("rate_limits")
    .select("count, window_start")
    .eq("key", `${bucket.name}:${who}`)
    .maybeSingle();
  if (error) {
    console.error("rate limiter error", error.message);
    return true;
  }
  if (!data) return false;
  const expired = Date.parse(data.window_start) < Date.now() - bucket.windowSeconds * 1000;
  return !expired && data.count >= bucket.limit;
}
