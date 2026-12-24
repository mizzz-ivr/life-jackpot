import { NextResponse } from "next/server";
import { z } from "zod";
import {
  unavailable,
  unauthorized,
  badRequest,
  requirePlayer,
} from "@/server/http";
import { originAllowed } from "@/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const actionsSchema = z.object({
  actions: z
    .array(
      z.object({
        seq: z.number().int().min(0),
        actionType: z.enum([
          "create",
          "education",
          "job",
          "spin",
          "bonus_spin",
          "event_choice",
          "policy",
          "buy_property",
          "sell_property",
          "invest",
          "sell_stocks",
          "other",
        ]),
        age: z.number().int().min(18).max(80).optional(),
        choiceIndex: z.number().int().min(0).max(20).optional(),
        targetId: z.string().max(60).optional(),
        amount: z.number().int().min(0).optional(),
      }),
    )
    .max(1000),
});

/** POST /api/runs/:id/actions — append player inputs for later replay verification. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!originAllowed(request)) return badRequest("origin_mismatch");
  const { db, auth } = await requirePlayer(request);
  if (!db) return unavailable();
  if (!auth) return unauthorized();
  const { id } = await params;
  const run = await db.getRun(id);
  if (!run || run.playerId !== auth.playerId) return unauthorized();
  if (run.status !== "started") return badRequest("run_not_started");
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("invalid_json");
  }
  const parsed = actionsSchema.safeParse(body);
  if (!parsed.success)
    return badRequest("invalid_body", parsed.error.flatten());
  try {
    await db.addActions(id, parsed.data.actions);
  } catch {
    return badRequest("duplicate_seq");
  }
  const all = await db.getActions(id);
  return NextResponse.json({ available: true, count: all.length });
}
