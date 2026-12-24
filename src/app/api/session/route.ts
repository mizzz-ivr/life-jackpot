import { NextResponse } from "next/server";
import { dbOrNull, unavailable, appSecret } from "@/server/http";
import {
  issueSession,
  resolveSession,
  sessionCookieHeader,
  SESSION_COOKIE,
} from "@/server/session";
import { newPublicId } from "@/server/db";
import { generatePlayerName } from "@/server/players";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/session — issue or restore an anonymous session.
 * No login, no user action: the server creates an anonymous player on first
 * access and re-uses it on later visits via the HttpOnly cookie.
 */
export async function POST(request: Request) {
  const db = dbOrNull();
  if (!db) return unavailable();
  const secret = appSecret();
  const cookie = request.headers
    .get("cookie")
    ?.split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);
  const existing = await resolveSession(
    db,
    cookie ? decodeURIComponent(cookie) : undefined,
    secret,
  );
  if (existing) {
    const player = await db.getPlayer(existing.playerId);
    if (player) {
      return NextResponse.json({
        available: true,
        player: {
          publicId: player.publicId,
          displayName: player.displayName,
          avatar: player.avatar,
        },
        restored: true,
      });
    }
  }
  const player = await db.createPlayer({
    publicId: newPublicId(),
    displayName: generatePlayerName(Math.floor(Math.random() * 1_000_000)),
    avatar: 0,
    rankingPublic: true,
    isDebug: false,
  });
  const issued = await issueSession(db, secret, player);
  const res = NextResponse.json({
    available: true,
    player: {
      publicId: player.publicId,
      displayName: player.displayName,
      avatar: player.avatar,
    },
    restored: false,
  });
  res.headers.set(
    "set-cookie",
    sessionCookieHeader(issued.cookieValue, issued.expiresAt),
  );
  return res;
}
