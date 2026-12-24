import { NextResponse } from "next/server";
import { z } from "zod";
import { dbOrNull, unavailable, badRequest } from "@/server/http";
import {
  buildBoard,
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
  limit: z.coerce.number().int().min(1).max(100).default(100),
});

/** GET /api/leaderboard — public board (no login needed to view). */
export async function GET(request: Request) {
  const db = dbOrNull();
  if (!db) return unavailable();
  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    period: url.searchParams.get("period") ?? undefined,
    category: url.searchParams.get("category") ?? undefined,
    limit: url.searchParams.get("limit") ?? undefined,
  });
  if (!parsed.success)
    return badRequest("invalid_query", parsed.error.flatten());
  const { period, category, limit } = parsed.data as {
    period: Period;
    category: Category;
    limit: number;
  };
  const rows = await db.listLeaderboard(period, category);
  const players = new Map<string, PlayerRow>();
  for (const r of rows) {
    const p = await db.getPlayer(r.playerId);
    if (p) players.set(p.id, p);
  }
  const board = buildBoard(rows, players, nameTag, category, limit);
  return NextResponse.json({
    available: true,
    period,
    category,
    entries: board,
    note: "掲載はサーバー検証済みの記録のみです",
  });
}
