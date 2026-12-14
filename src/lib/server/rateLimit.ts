import "server-only";
import { db } from "./db";
import { clientIp } from "./ip";
import { sha256Hex } from "./crypto";

export type Bucket = { name: string; limit: number; windowSeconds: number };

export const BUCKETS = {
  /**
   * Every participant page load / action, per link. Counting per link (not per IP)
   * means colleagues behind one office IP don't use up each other's budget.
   */
  tokenRoute: { name: "token-link", limit: 60, windowSeconds: 60 },
  /** Coarse per-IP ceiling on participant requests, roomy enough for a whole office at once. */
  tokenIp: { name: "token-ip", limit: 600, windowSeconds: 60 },
  /**
   * Requests with an unknown link, per IP. Guessing a 256-bit link is hopeless anyway;
   * this just stops hammering, while leaving room for a few mistyped links in a shared office.
   */
  tokenMiss: { name: "token-miss", limit: 30, windowSeconds: 15 * 60 },
  /** Wrong admin passwords, per IP. */
  adminLogin: { name: "admin-login", limit: 5, windowSeconds: 15 * 60 },
  /** Global cap on wrong admin passwords, across all IPs. */
  adminLoginGlobal: { name: "admin-login-global", limit: 50, windowSeconds: 60 * 60 },
  /** Gift photo uploads, per participant (offices often share one IP). */
  photoUpload: { name: "photo-upload", limit: 10, windowSeconds: 60 * 60 },
  /** Old-event cleanup runs, per IP (a shared bucket would let outsiders block the daily job). */
  cleanup: { name: "cleanup-ip", limit: 12, windowSeconds: 60 * 60 },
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
