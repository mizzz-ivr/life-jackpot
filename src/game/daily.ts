import { createGame } from "./engine";
import type { GameState } from "./types";

export interface DailyRule {
  id: string;
  name: string;
  desc: string;
}
export const DAILY_RULES: DailyRule[] = [
  { id: "rich-start", name: "資産家チャレンジ", desc: "初期所持金が3倍" },
  { id: "luck-day", name: "幸運日和", desc: "運+20でスタート" },
  { id: "study-day", name: "勉学の秋", desc: "知力+15でスタート" },
  { id: "gamble-day", name: "一攫千金デー", desc: "行動方針は一攫千金固定" },
  { id: "love-day", name: "恋愛成就祈願", desc: "魅力+15・人脈+10" },
  { id: "health-day", name: "健康第一", desc: "健康+15・体力+10" },
  {
    id: "poor-start",
    name: "どん底チャレンジ",
    desc: "初期所持金1/5、逆転を狙え",
  },
  { id: "work-day", name: "出世街道", desc: "行動力+15でスタート" },
  { id: "charm-day", name: "人気者デー", desc: "魅力+10・知名度+10" },
  { id: "steady-day", name: "堅実デー", desc: "全能力+5のバランス型" },
];

export function jstDateString(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
export function msUntilNextJstMidnight(now = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tokyo",
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(now);
  const get = (t: string) =>
    Number(parts.find((p) => p.type === t)?.value ?? 0);
  const elapsed =
    ((get("hour") % 24) * 3600 + get("minute") * 60 + get("second")) * 1000;
  return 24 * 3600 * 1000 - elapsed;
}

export interface DailyDef {
  challengeId: string;
  date: string;
  seed: string;
  rule: DailyRule;
}
export function dailyFor(date: string): DailyDef {
  const digits = date.replace(/-/g, "");
  const dayNum = Number(digits);
  const rule = DAILY_RULES[dayNum % DAILY_RULES.length];
  return {
    challengeId: `daily-${date}`,
    date,
    seed: `DAILY-${digits}`,
    rule,
  };
}

/** Create a daily-challenge game: shared seed + shared starting conditions. */
export function createDailyGame(
  name: string,
  avatar: number,
  date: string,
  official: boolean,
): GameState {
  const def = dailyFor(date);
  const g = createGame(name, avatar, def.seed);
  g.challengeId = def.challengeId;
  g.flags.dailyOfficial = official;
  switch (def.rule.id) {
    case "rich-start":
      g.assets.cash = Math.round(g.assets.cash * 3);
      break;
    case "poor-start":
      g.assets.cash = Math.max(10000, Math.round(g.assets.cash / 5));
      break;
    case "luck-day":
      g.stats.luck = Math.min(100, g.stats.luck + 20);
      break;
    case "study-day":
      g.stats.intelligence = Math.min(100, g.stats.intelligence + 15);
      break;
    case "gamble-day":
      g.policy = "gamble";
      break;
    case "love-day":
      g.stats.charm = Math.min(100, g.stats.charm + 15);
      g.stats.network = Math.min(100, g.stats.network + 10);
      break;
    case "health-day":
      g.stats.health = Math.min(100, g.stats.health + 15);
      g.stats.stamina = Math.min(100, g.stats.stamina + 10);
      break;
    case "work-day":
      g.stats.action = Math.min(100, g.stats.action + 15);
      break;
    case "charm-day":
      g.stats.charm = Math.min(100, g.stats.charm + 10);
      g.stats.fame = Math.min(100, g.stats.fame + 10);
      break;
    case "steady-day":
      for (const k of [
        "intelligence",
        "stamina",
        "charm",
        "network",
        "luck",
        "action",
      ] as const)
        g.stats[k] = Math.min(100, g.stats[k] + 5);
      break;
  }
  g.peakNetWorth = g.assets.cash;
  g.minNetWorth = g.assets.cash;
  g.lastEventText = `デイリーチャレンジ「${def.rule.name}」：${def.rule.desc}`;
  return g;
}
