import { NextResponse } from "next/server";
import { dbOrNull, unavailable, requirePlayer } from "@/server/http";
import { dailyFor, jstDateString } from "@/game/daily";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/daily — today's challenge (JST). The rule/seed derivation is the
 * same pure function the client uses, so online and offline agree.
 * `officialRemaining` tells whether this anonymous id still has its one
 * official attempt (DB unique constraint is the real enforcement).
 */
export async function GET(request: Request) {
  const db = dbOrNull();
  if (!db) return unavailable();
  const date = jstDateString();
  const d = dailyFor(date);
  const { auth } = await requirePlayer(request);
  let officialRemaining: boolean | null = null;
  if (auth) {
    const used = await db.getDailyAttempt(auth.playerId, d.challengeId);
    officialRemaining = !used;
  }
  return NextResponse.json({
    available: true,
    date,
    challengeId: d.challengeId,
    seed: d.seed,
    rule: { id: d.rule.id, name: d.rule.name, desc: d.rule.desc },
    officialRemaining,
    note: "公式挑戦は匿名ID単位で1日1回です（別端末では別IDになります）",
  });
}
