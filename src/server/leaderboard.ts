// Leaderboard aggregation (pure functions, unit-tested with MemoryDb rows).
// Rules: per (period, category) each player appears once with their BEST
// record only; debug players and non-public players are excluded; ordering
// is deterministic (value, then earlier achievement wins ties).
import type { LeaderboardRow, PlayerRow, ResultRow } from "./db";

export const CATEGORIES = [
  "score",
  "net_worth",
  "lifetime_income",
  "max_salary",
  "comeback",
  "happiness",
  "jackpots",
  "max_rush",
  "billionaire_age",
  "pm_age",
] as const;
export type Category = (typeof CATEGORIES)[number];
export const PERIODS = [
  "daily",
  "weekly",
  "monthly",
  "alltime",
  "daily_challenge",
] as const;
export type Period = (typeof PERIODS)[number];

/** For age categories, smaller is better. */
export function isBetter(category: string, a: number, b: number): boolean {
  if (category === "billionaire_age" || category === "pm_age") return a < b;
  return a > b;
}

export function betterFn(category: string): (a: number, b: number) => boolean {
  return (a, b) => isBetter(category, a, b);
}

/** Extract every leaderboard value a verified result produces. */
export function valuesFromResult(
  r: ResultRow,
): Partial<Record<Category, number>> {
  const out: Partial<Record<Category, number>> = {
    score: r.score,
    net_worth: r.netWorth,
    lifetime_income: r.lifetimeIncome,
    max_salary: r.maxSalary,
    happiness: r.happiness,
    jackpots: r.jackpots,
    max_rush: r.maxRush,
  };
  return out;
}

export interface BoardEntry {
  position: number;
  playerId: string;
  displayName: string;
  tag: string;
  value: number;
  resultId: string;
  achievedAt: number;
}

export function buildBoard(
  rows: LeaderboardRow[],
  players: Map<string, PlayerRow>,
  tagOf: (publicId: string) => string,
  category: string,
  limit = 100,
): BoardEntry[] {
  const best = new Map<string, LeaderboardRow>();
  for (const row of rows) {
    const p = players.get(row.playerId);
    if (!p || p.isDebug || !p.rankingPublic) continue;
    const cur = best.get(row.playerId);
    if (!cur || isBetter(category, row.value, cur.value))
      best.set(row.playerId, row);
  }
  const sorted = [...best.values()].sort((a, b) =>
    isBetter(category, a.value, b.value)
      ? -1
      : isBetter(category, b.value, a.value)
        ? 1
        : a.achievedAt - b.achievedAt,
  );
  return sorted.slice(0, limit).map((row, i) => {
    const p = players.get(row.playerId)!;
    return {
      position: i + 1,
      playerId: row.playerId,
      displayName: p.displayName,
      tag: tagOf(p.publicId),
      value: row.value,
      resultId: row.resultId,
      achievedAt: row.achievedAt,
    };
  });
}

/** The player's own standing: position plus neighbours (for /leaderboard/me). */
export function myStanding(
  board: BoardEntry[],
  playerId: string,
): { position: number; entry: BoardEntry; around: BoardEntry[] } | null {
  const idx = board.findIndex((e) => e.playerId === playerId);
  if (idx < 0) return null;
  return {
    position: idx + 1,
    entry: board[idx],
    around: board.slice(Math.max(0, idx - 2), idx + 3),
  };
}

/** Score sanity caps: reject physically impossible claims before replay. */
export const SCORE_CAPS = {
  score: 100,
  netWorth: 100_000_000_000_000, // 100兆円
  spins: 500,
  jackpots: 200,
} as const;
export function claimPlausible(claim: {
  score: number;
  netWorth: number;
  spins: number;
  jackpots: number;
}): boolean {
  return (
    claim.score >= 0 &&
    claim.score <= SCORE_CAPS.score &&
    Math.abs(claim.netWorth) <= SCORE_CAPS.netWorth &&
    claim.spins >= 0 &&
    claim.spins <= SCORE_CAPS.spins &&
    claim.jackpots >= 0 &&
    claim.jackpots <= SCORE_CAPS.jackpots
  );
}
