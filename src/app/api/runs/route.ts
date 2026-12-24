import { NextResponse } from "next/server";
import { z } from "zod";
import {
  unavailable,
  unauthorized,
  badRequest,
  requirePlayer,
} from "@/server/http";
import { originAllowed, rateLimit } from "@/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createSchema = z.object({
  idempotencyKey: z.string().uuid(),
  engineVersion: z.string().min(1).max(20),
  dailyChallengeId: z.string().max(40).optional(),
});

/**
 * POST /api/runs — start an official run. The server issues the run id and
 * the seed; the client never dictates either for official runs.
 * Idempotent: the same idempotencyKey returns the existing run.
 */
export async function POST(request: Request) {
  if (!originAllowed(request)) return badRequest("origin_mismatch");
  const { db, auth } = await requirePlayer(request);
  if (!db) return unavailable();
  if (!auth) return unauthorized();
  if (!rateLimit(`runs:${auth.playerId}`, 10, 10 * 60 * 1000))
    return NextResponse.json(
      { available: false, message: "リクエストが多すぎます" },
      { status: 429 },
    );
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("invalid_json");
  }
  const parsed = createSchema.safeParse(body);
  if (!parsed.success)
    return badRequest("invalid_body", parsed.error.flatten());
  const existing = await db.getRunByIdempotency(parsed.data.idempotencyKey);
  if (existing && existing.playerId === auth.playerId) {
    return NextResponse.json({
      available: true,
      run: { id: existing.id, seed: existing.seed, status: existing.status },
      idempotent: true,
    });
  }
  const player = await db.getPlayer(auth.playerId);
  const seed = `SRV-${Date.now().toString(36).toUpperCase()}-${Math.floor(
    Math.random() * 0xffffff,
  )
    .toString(16)
    .toUpperCase()
    .padStart(6, "0")}`;
  const run = await db.createRun({
    playerId: auth.playerId,
    seed,
    engineVersion: parsed.data.engineVersion,
    idempotencyKey: parsed.data.idempotencyKey,
    dailyChallengeId: parsed.data.dailyChallengeId ?? null,
    status: "started",
    isDebug: player?.isDebug ?? false,
  });
  if (run.dailyChallengeId) {
    await db.createDailyAttempt(auth.playerId, run.dailyChallengeId, run.id);
  }
  return NextResponse.json({
    available: true,
    run: { id: run.id, seed: run.seed, status: run.status },
  });
}
