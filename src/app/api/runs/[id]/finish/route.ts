import { NextResponse } from "next/server";
import { z } from "zod";
import {
  unavailable,
  unauthorized,
  badRequest,
  requirePlayer,
} from "@/server/http";
import { originAllowed, rateLimit } from "@/server/session";
import {
  claimPlausible,
  valuesFromResult,
  PERIODS,
} from "@/server/leaderboard";
import { verifyRunByReplay } from "@/server/verify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const finishSchema = z.object({
  claimed: z.object({
    score: z.number().int(),
    rank: z.string(),
    titleName: z.string().max(60),
    repJobName: z.string().max(60).nullable(),
    netWorth: z.number().int(),
    lifetimeIncome: z.number().int(),
    maxSalary: z.number().int(),
    happiness: z.number().int(),
    jackpots: z.number().int(),
    maxRush: z.number().int(),
    spins: z.number().int(),
  }),
});

/**
 * POST /api/runs/:id/finish — finish a run and verify it server-side.
 * The client's claimed numbers are never trusted: the stored result comes
 * from replay verification (verifyRunByReplay). Until a real replay worker
 * is connected, verification returns "pending" and nothing is registered —
 * an unverified claim is never written to the leaderboard.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!originAllowed(request)) return badRequest("origin_mismatch");
  const { db, auth } = await requirePlayer(request);
  if (!db) return unavailable();
  if (!auth) return unauthorized();
  if (!rateLimit(`finish:${auth.playerId}`, 10, 10 * 60 * 1000))
    return NextResponse.json(
      { available: false, message: "リクエストが多すぎます" },
      { status: 429 },
    );
  const { id } = await params;
  const run = await db.getRun(id);
  if (!run || run.playerId !== auth.playerId) return unauthorized();
  const existing = await db.getResultByRun(id);
  if (existing) {
    return NextResponse.json({
      available: true,
      status: "verified",
      idempotent: true,
    });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("invalid_json");
  }
  const parsed = finishSchema.safeParse(body);
  if (!parsed.success)
    return badRequest("invalid_body", parsed.error.flatten());
  const c = parsed.data.claimed;
  if (
    !claimPlausible({
      score: c.score,
      netWorth: c.netWorth,
      spins: c.spins,
      jackpots: c.jackpots,
    })
  ) {
    await db.finishRun(id, "rejected");
    return NextResponse.json(
      { available: true, status: "rejected", reason: "implausible_claim" },
      { status: 422 },
    );
  }
  const actions = await db.getActions(id);
  const verdict = await verifyRunByReplay({
    seed: run.seed,
    engineVersion: run.engineVersion,
    actions,
    claimed: c,
  });
  if (verdict.status === "rejected") {
    await db.finishRun(id, "rejected");
    return NextResponse.json(
      { available: true, status: "rejected", reason: verdict.reason },
      { status: 422 },
    );
  }
  if (verdict.status === "pending") {
    await db.finishRun(id, "submitted");
    return NextResponse.json({
      available: true,
      status: "pending",
      note: "検証待ちです。検証が完了するまでランキングには掲載されません",
    });
  }
  // verified: store the *recalculated* values, never the claim
  const v = verdict.values;
  const result = await db.saveResult({
    runId: id,
    playerId: auth.playerId,
    score: v.score,
    rank: v.rank,
    titleName: v.titleName,
    repJobName: v.repJobName,
    netWorth: v.netWorth,
    lifetimeIncome: v.lifetimeIncome,
    maxSalary: v.maxSalary,
    happiness: v.happiness,
    jackpots: v.jackpots,
    maxRush: v.maxRush,
    verifiedAt: Date.now(),
  });
  await db.finishRun(id, "verified");
  if (!run.isDebug) {
    const values = valuesFromResult(result);
    for (const period of PERIODS) {
      for (const [category, value] of Object.entries(values)) {
        if (value === undefined) continue;
        await db.upsertLeaderboard(
          {
            period,
            category,
            playerId: auth.playerId,
            resultId: result.id,
            value,
            achievedAt: result.verifiedAt,
          },
          (a, b) => a > b,
        );
      }
    }
  }
  return NextResponse.json({ available: true, status: "verified" });
}
