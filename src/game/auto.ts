import type { GameState } from "./types";

export type AutoStopReason =
  | "choice-event"
  | "game-over"
  | "job-change"
  | "marriage"
  | "birth"
  | "house"
  | "debt"
  | "bankrupt"
  | "jackpot"
  | "mode-enter"
  | "rush-enter";

export interface AutoStopConfig {
  stopOnMajor: boolean;
  stopOnJackpot: boolean;
  stopOnMode: boolean;
}

/**
 * Decide whether AUTO spin must stop after a spin was applied.
 * Choice events and game over always stop; major life events, jackpots and
 * mode/rush entries stop when enabled in settings. Pure and unit-testable:
 * AUTO and manual play share the exact same engine functions, so results
 * never differ — this only decides whether the *next* spin starts.
 */
export function autoStopReasons(
  prev: GameState,
  next: GameState,
  cfg: AutoStopConfig,
): AutoStopReason[] {
  const reasons: AutoStopReason[] = [];
  if (next.gameOver) reasons.push("game-over");
  if (next.pendingEventId) reasons.push("choice-event");
  if (cfg.stopOnMajor) {
    if (next.jobId !== prev.jobId) reasons.push("job-change");
    if (next.family.marriages > prev.family.marriages) reasons.push("marriage");
    if (next.family.children.length > prev.family.children.length)
      reasons.push("birth");
    if (!prev.flags.boughtHouse && next.flags.boughtHouse)
      reasons.push("house");
    if (
      prev.assets.debt + prev.assets.mortgage <= 0 &&
      next.assets.debt + next.assets.mortgage > 0
    )
      reasons.push("debt");
    if (next.bankruptcies > prev.bankruptcies) reasons.push("bankrupt");
  }
  if (cfg.stopOnJackpot) {
    const o = prev.pendingSpin?.outcome;
    if (o === "jackpot" || o === "super") reasons.push("jackpot");
  }
  if (cfg.stopOnMode) {
    if (next.mode && (!prev.mode || prev.mode.id !== next.mode.id))
      reasons.push("mode-enter");
    if (!prev.rush && next.rush) reasons.push("rush-enter");
  }
  return reasons;
}

export const AUTO_SPEEDS = [1, 1.5, 2, 3] as const;
export const AUTO_COUNTS = [5, 10, 20, 50, 0] as const; // 0 = until life ends
