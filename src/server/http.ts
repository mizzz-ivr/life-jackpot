import { NextResponse } from "next/server";
import { getDb, isOnlineConfigured, type OnlineDb } from "./db";
import { resolveSession, SESSION_COOKIE } from "./session";

export const UNAVAILABLE_BODY = {
  available: false,
  message: "オンライン機能は現在利用できません",
} as const;

export function unavailable() {
  return NextResponse.json(UNAVAILABLE_BODY, { status: 503 });
}
export function badRequest(message: string, issues?: unknown) {
  return NextResponse.json(
    { available: false, message, issues },
    { status: 400 },
  );
}
export function unauthorized() {
  return NextResponse.json(
    { available: false, message: "セッションが無効です" },
    { status: 401 },
  );
}

/** Returns the DB or null (caller must answer 503). Never fakes a connection. */
export function dbOrNull(): OnlineDb | null {
  if (!isOnlineConfigured()) return null;
  const db = getDb();
  return db.available ? db : null;
}

export function appSecret(): string {
  return process.env.SESSION_SECRET ?? "";
}

export async function requirePlayer(request: Request) {
  const db = dbOrNull();
  if (!db) return { db: null, auth: null };
  const cookie = request.headers
    .get("cookie")
    ?.split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);
  const auth = await resolveSession(
    db,
    cookie ? decodeURIComponent(cookie) : undefined,
    appSecret(),
  );
  return { db, auth };
}
