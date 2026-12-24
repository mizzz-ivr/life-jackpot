import { NextResponse } from "next/server";
import { z } from "zod";
import {
  unavailable,
  unauthorized,
  badRequest,
  requirePlayer,
} from "@/server/http";
import {
  buildBoard,
  myStanding,
  CATEGORIES,
  PERIODS,
  type Category,
  type Period,
} from "@/server/leaderboard";
import { nameTag } from "@/server/players";
import type { PlayerRow } from "@/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const querySchema = z.object({
  period: z.enum(PERIODS).default("alltime"),
  category: z.enum(CATEGORIES).default("score"),
});

/** GET /api/leaderboard/me — own position and neighbours. */
export async function GET(request: Request) {
  const { db, auth } = await requirePlayer(request);
  if (!db) return unavailable();
  if (!auth) return unauthorized();
  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    period: url.searchParams.get("period") ?? undefined,
    category: url.searchParams.get("category") ?? undefined,
  });
  if (!parsed.success)
    return badRequest("invalid_query", parsed.error.flatten());
  const { period, category } = parsed.data as {
    period: Period;
    category: Category;
  };
  const rows = await db.listLeaderboard(period, category);
  const players = new Map<string, PlayerRow>();
  for (const r of rows) {
    const p = await db.getPlayer(r.playerId);
    if (p) players.set(p.id, p);
  }
  const board = buildBoard(rows, players, nameTag, category, 100000);
  const standing = myStanding(board, auth.playerId);
  return NextResponse.json({
    available: true,
    period,
    category,
    standing,
  });
}
