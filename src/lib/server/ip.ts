import "server-only";
import { headers } from "next/headers";

/**
 * Best-effort client IP. On Vercel, x-vercel-forwarded-for / x-real-ip are set
 * by the platform and cannot be spoofed by the client.
 */
export async function clientIp(): Promise<string> {
  const h = await headers();
  const candidates = [h.get("x-vercel-forwarded-for"), h.get("x-real-ip"), h.get("x-forwarded-for")];
  for (const c of candidates) {
    const ip = c?.split(",")[0]?.trim();
    if (ip) return ip.slice(0, 64);
  }
  return "unknown";
}
