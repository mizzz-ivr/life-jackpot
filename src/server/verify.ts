// Server-side replay verification.
// Design: the engine (src/game) is pure TypeScript with a seeded RNG, so the
// server can replay the recorded player inputs and recompute the result.
// The client's claimed score is never trusted.
//
// Status of this phase: the replay worker is NOT connected yet (it needs the
// action-recording client + a job runner). verifyRunByReplay therefore
// returns "pending" for every plausible claim, and the finish endpoint keeps
// such runs as `submitted` without registering them. Nothing unverified ever
// reaches the leaderboard. Known limit (documented in docs/backend.md):
// even full replay cannot fully prevent seed analysis / optimal-line search.
import type { RunActionRow } from "./db";

export interface ClaimedResult {
  score: number;
  rank: string;
  titleName: string;
  repJobName: string | null;
  netWorth: number;
  lifetimeIncome: number;
  maxSalary: number;
  happiness: number;
  jackpots: number;
  maxRush: number;
  spins: number;
}

export type ReplayVerdict =
  | { status: "verified"; values: Omit<ClaimedResult, "spins"> }
  | { status: "rejected"; reason: string }
  | { status: "pending" };

export async function verifyRunByReplay(input: {
  seed: string;
  engineVersion: string;
  actions: RunActionRow[];
  claimed: ClaimedResult;
}): Promise<ReplayVerdict> {
  void input;
  // Structural checks that do not need the replay worker:
  // action sequence must be gapless and duplicate-free.
  const seqs = input.actions.map((a) => a.seq).sort((a, b) => a - b);
  for (let i = 0; i < seqs.length; i++) {
    if (seqs[i] !== i) return { status: "rejected", reason: "action_seq_gap" };
  }
  return { status: "pending" };
}
