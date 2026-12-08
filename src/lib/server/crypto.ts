import "server-only";
import { createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "./env";

function deriveKey(purpose: string, extra = ""): Buffer {
  return Buffer.from(hkdfSync("sha256", env.appSecret + extra, "secret-santa", `secret-santa:${purpose}`, 32));
}

/** 32 random bytes from the OS CSPRNG, base64url encoded (43 chars). */
export function newToken(): string {
  return randomBytes(32).toString("base64url");
}

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

export const hashToken = sha256Hex;

/** Constant-time string comparison (compares SHA-256 digests so lengths always match). */
export function safeEqual(a: string, b: string): boolean {
  const da = createHash("sha256").update(a, "utf8").digest();
  const dbuf = createHash("sha256").update(b, "utf8").digest();
  return timingSafeEqual(da, dbuf);
}

export function hmac(purpose: string, value: string, extraKeyMaterial = ""): string {
  return createHmac("sha256", deriveKey(purpose, extraKeyMaterial)).update(value).digest("base64url");
}

/** AES-256-GCM. Output: v1.<iv>.<tag>.<ciphertext> (base64url). */
export function encryptToken(token: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", deriveKey("token-encryption"), iv);
  const ct = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ["v1", iv.toString("base64url"), tag.toString("base64url"), ct.toString("base64url")].join(".");
}

export function decryptToken(payload: string): string | null {
  try {
    const [v, iv, tag, ct] = payload.split(".");
    if (v !== "v1" || !iv || !tag || !ct) return null;
    const decipher = createDecipheriv("aes-256-gcm", deriveKey("token-encryption"), Buffer.from(iv, "base64url"));
    decipher.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([decipher.update(Buffer.from(ct, "base64url")), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}
