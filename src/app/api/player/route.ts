import { NextResponse } from "next/server";
import { z } from "zod";
import {
  unavailable,
  unauthorized,
  badRequest,
  requirePlayer,
} from "@/server/http";
import { originAllowed, clearCookieHeader } from "@/server/session";
import { validatePlayerName, nameTag } from "@/server/players";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/player — own anonymous player profile. */
export async function GET(request: Request) {
  const { db, auth } = await requirePlayer(request);
  if (!db) return unavailable();
  if (!auth) return unauthorized();
  const p = await db.getPlayer(auth.playerId);
  if (!p) return unauthorized();
  return NextResponse.json({
    available: true,
    player: {
      publicId: p.publicId,
      tag: nameTag(p.publicId),
      displayName: p.displayName,
      avatar: p.avatar,
      rankingPublic: p.rankingPublic,
    },
  });
}

const patchSchema = z.object({
  displayName: z.string().optional(),
  avatar: z.number().int().min(0).max(5).optional(),
  rankingPublic: z.boolean().optional(),
});

/** PATCH /api/player — rename / avatar / ranking visibility. */
export async function PATCH(request: Request) {
  if (!originAllowed(request)) return badRequest("origin_mismatch");
  const { db, auth } = await requirePlayer(request);
  if (!db) return unavailable();
  if (!auth) return unauthorized();
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("invalid_json");
  }
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success)
    return badRequest("invalid_body", parsed.error.flatten());
  const patch: {
    displayName?: string;
    avatar?: number;
    rankingPublic?: boolean;
  } = {};
  if (parsed.data.displayName !== undefined) {
    const v = validatePlayerName(parsed.data.displayName);
    if (!v.ok) return badRequest(`invalid_name:${v.reason}`);
    patch.displayName = v.name;
  }
  if (parsed.data.avatar !== undefined) patch.avatar = parsed.data.avatar;
  if (parsed.data.rankingPublic !== undefined)
    patch.rankingPublic = parsed.data.rankingPublic;
  const p = await db.updatePlayer(auth.playerId, patch);
  if (!p) return unauthorized();
  return NextResponse.json({
    available: true,
    player: {
      publicId: p.publicId,
      tag: nameTag(p.publicId),
      displayName: p.displayName,
      avatar: p.avatar,
      rankingPublic: p.rankingPublic,
    },
  });
}

/** DELETE /api/player — delete own anonymous data (server-side). */
export async function DELETE(request: Request) {
  if (!originAllowed(request)) return badRequest("origin_mismatch");
  const { db, auth } = await requirePlayer(request);
  if (!db) return unavailable();
  if (!auth) return unauthorized();
  await db.deletePlayer(auth.playerId);
  const res = NextResponse.json({ available: true, deleted: true });
  res.headers.set("set-cookie", clearCookieHeader());
  return res;
}
