// Anonymous session handling (no login, no Supabase Auth).
// - The server issues a random session secret on first access.
// - The secret travels only in an HttpOnly cookie; the DB stores its hash.
// - The public player id (shown on leaderboards) is separate from the secret.
// - A client-supplied player id alone never authenticates anyone.
import { createHmac, timingSafeEqual } from "node:crypto";
import { sha256Hex, newSecret, type OnlineDb } from "./db";

export const SESSION_COOKIE = "lj_session";
export const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 90; // 90 days

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

/** Cookie value format: <sessionId>.<secret>.<hmac(sessionId.secret)> */
export function encodeCookieValue(
  sessionId: string,
  secret: string,
  appSecret: string,
): string {
  const payload = `${sessionId}.${secret}`;
  return `${payload}.${sign(payload, appSecret)}`;
}

export function decodeCookieValue(
  value: string,
  appSecret: string,
): { sessionId: string; secret: string } | null {
  const parts = value.split(".");
  if (parts.length !== 3) return null;
  const [sessionId, secret, mac] = parts;
  const expected = sign(`${sessionId}.${secret}`, appSecret);
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return { sessionId, secret };
}

export interface IssuedSession {
  playerId: string;
  publicId: string;
  cookieValue: string;
  expiresAt: number;
}

export async function issueSession(
  db: OnlineDb,
  appSecret: string,
  player: { id: string; publicId: string },
): Promise<IssuedSession> {
  const secret = newSecret();
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const row = await db.createSession({
    playerId: player.id,
    secretHash: sha256Hex(secret),
    expiresAt,
    revoked: false,
  });
  return {
    playerId: player.id,
    publicId: player.publicId,
    cookieValue: encodeCookieValue(row.id, secret, appSecret),
    expiresAt,
  };
}

/** Resolve the player behind a request cookie. Returns null when invalid. */
export async function resolveSession(
  db: OnlineDb,
  cookieValue: string | undefined,
  appSecret: string,
): Promise<{ playerId: string; sessionId: string } | null> {
  if (!cookieValue) return null;
  const decoded = decodeCookieValue(cookieValue, appSecret);
  if (!decoded) return null;
  const row = await db.getSessionByHash(sha256Hex(decoded.secret));
  if (!row || row.id !== decoded.sessionId || row.revoked) return null;
  if (row.expiresAt < Date.now()) return null;
  return { playerId: row.playerId, sessionId: row.id };
}

export function sessionCookieHeader(value: string, expiresAt: number): string {
  return [
    `${SESSION_COOKIE}=${value}`,
    "Path=/",
    "HttpOnly",
    "Secure",
    "SameSite=Lax",
    `Expires=${new Date(expiresAt).toUTCString()}`,
  ].join("; ");
}

export function clearCookieHeader(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

/** Basic CSRF guard for cookie-authenticated mutations. */
export function originAllowed(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // non-browser clients send no Origin; cookie won't be attached cross-site with SameSite=Lax
  const host = request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Tiny in-memory rate limiter (per key). Good enough for the scaffold;
 * production should back this with the DB/KV. */
const buckets = new Map<string, { count: number; resetAt: number }>();
export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (b.count >= limit) return false;
  b.count++;
  return true;
}
