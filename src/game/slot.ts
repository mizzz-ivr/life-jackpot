import { Rng } from "./rng";
import type { GameState, Policy } from "./types";

export const SYMBOLS = [
  "MONEY",
  "KNOWLEDGE",
  "POWER",
  "LOVE",
  "NETWORK",
  "FAME",
  "CAREER",
  "HOUSE",
  "DIAMOND",
  "FIRE",
  "SEVEN",
  "SKULL",
  "WILD",
] as const;
export type SymbolId = (typeof SYMBOLS)[number];

export type OutcomeKind =
  | "normal"
  | "pair"
  | "triple"
  | "rare"
  | "trouble"
  | "rush"
  | "jackpot"
  | "super";

export const BASE_TABLE: Record<OutcomeKind, number> = {
  normal: 40,
  pair: 30,
  triple: 15,
  rare: 8,
  trouble: 4,
  rush: 2.5,
  jackpot: 0.45,
  super: 0.05,
};

export const POLICY_INFO: Record<
  Policy,
  { name: string; desc: string; risk: string }
> = {
  balance: { name: "バランス", desc: "全絵柄がバランスよく出現", risk: "低" },
  study: { name: "勉強", desc: "KNOWLEDGE出現率UP・知力成長", risk: "低" },
  work: {
    name: "仕事",
    desc: "CAREER/MONEY出現率UP・昇進しやすい",
    risk: "中",
  },
  love: { name: "恋愛", desc: "LOVE出現率UP・恋愛イベント増", risk: "低" },
  health: { name: "健康", desc: "POWER出現率UP・健康回復", risk: "低" },
  invest: {
    name: "投資",
    desc: "MONEY/DIAMOND出現率UP・投資効率UP",
    risk: "中",
  },
  gamble: {
    name: "一攫千金",
    desc: "大当たり確率UPだがトラブルも増える",
    risk: "高",
  },
};

const POLICY_SYMBOL: Partial<Record<Policy, SymbolId[]>> = {
  study: ["KNOWLEDGE"],
  work: ["CAREER", "MONEY"],
  love: ["LOVE"],
  health: ["POWER"],
  invest: ["MONEY", "DIAMOND"],
  gamble: ["SEVEN", "DIAMOND", "FIRE"],
};

export function adjustedTable(s: GameState): Record<OutcomeKind, number> {
  const t: Record<OutcomeKind, number> = { ...BASE_TABLE };
  const luckBonus = (s.stats.luck - 50) / 100; // -0.5..0.5
  t.jackpot += luckBonus * 0.4;
  t.super += luckBonus * 0.05;
  t.trouble -= luckBonus * 1.2;
  if (s.talentId === "kyoun") {
    t.jackpot += 0.15;
    t.rare += 0.5;
  }
  if (s.talentId === "kami") {
    t.jackpot += 0.25;
    t.super += 0.03;
  }
  if (s.policy === "gamble") {
    t.jackpot *= 2.2;
    t.super *= 2;
    t.triple += 3;
    t.trouble += 4;
    t.normal -= 6;
  }
  if (s.policy === "invest") {
    t.rare += 1.5;
    t.normal -= 1.5;
  }
  if (s.policy === "health") {
    t.trouble = Math.max(1, t.trouble - 1.5);
    t.normal += 1.5;
  }
  if (s.mode) {
    if (s.mode.id === "rush" || s.mode.id === "super-rush") {
      t.triple += 10;
      t.rare += 6;
      t.jackpot += 1.2;
      t.normal -= 17.2;
    }
    if (s.mode.id === "golden") {
      t.pair += 5;
      t.triple += 4;
      t.normal -= 9;
    }
    if (s.mode.id === "bubble-mode") {
      t.rare += 5;
      t.triple += 3;
      t.normal -= 8;
    }
    if (s.mode.id === "bottom") {
      t.trouble += 4;
      t.jackpot += 0.8;
      t.normal -= 4.8;
    }
    if (s.mode.id === "god") {
      t.super += 0.5;
      t.jackpot += 1;
      t.normal -= 1.5;
    }
    if (s.mode.id === "comeback") {
      t.triple += 8;
      t.jackpot += 1;
      t.normal -= 9;
    }
    if (s.mode.id === "kakuhen") {
      // 人生確変: high-tier outcomes roughly x3, trouble suppressed
      t.triple += 12;
      t.rare += 8;
      t.jackpot += 1.1;
      t.super += 0.1;
      t.trouble = Math.max(0.5, t.trouble - 2.5);
      t.normal -= 18.7;
    }
  }
  // clamp negatives then normalize to 100
  let sum = 0;
  (Object.keys(t) as OutcomeKind[]).forEach((k) => {
    t[k] = Math.max(0.01, t[k]);
    sum += t[k];
  });
  (Object.keys(t) as OutcomeKind[]).forEach((k) => {
    t[k] = (t[k] / sum) * 100;
  });
  return t;
}

export function drawOutcome(rng: Rng, s: GameState): OutcomeKind {
  const t = adjustedTable(s);
  let roll = rng.next() * 100;
  for (const k of Object.keys(t) as OutcomeKind[]) {
    roll -= t[k];
    if (roll <= 0) return k;
  }
  return "normal";
}

// ---------- Bonus spins (RUSH hierarchy, 2.0) ----------
export const RUSH_STAGE_NAME: Record<string, string> = {
  chance: "人生CHANCE",
  rush: "人生絶頂RUSH",
  super: "超人生絶頂RUSH",
  god: "神域RUSH",
  awakening: "人生完全覚醒",
};
export const RUSH_STAGE_MULT: Record<string, number> = {
  chance: 1,
  rush: 1,
  super: 1.5,
  god: 2,
  awakening: 3,
};
export function bonusTable(
  stage: string,
  kind: string,
): Record<OutcomeKind, number> {
  const t: Record<OutcomeKind, number> = { ...BASE_TABLE };
  if (stage === "chance") {
    t.triple += 6;
    t.rare += 4;
    t.jackpot += 0.6;
    t.normal -= 10.6;
  } else if (stage === "rush") {
    t.triple += 10;
    t.rare += 6;
    t.jackpot += 1.2;
    t.normal -= 17.2;
  } else if (stage === "super") {
    t.triple += 13;
    t.rare += 9;
    t.jackpot += 2.2;
    t.super += 0.25;
    t.normal -= 24.45;
  } else if (stage === "god") {
    t.triple += 15;
    t.rare += 11;
    t.jackpot += 3.2;
    t.super += 0.7;
    t.trouble = 1;
    t.normal -= 28.9;
  } else if (stage === "awakening") {
    t.triple += 17;
    t.rare += 13;
    t.jackpot += 4.5;
    t.super += 1.4;
    t.trouble = 0.5;
    t.normal -= 33.4;
  }
  if (kind === "bubble") t.rare += 3;
  if (kind === "career") t.triple += 2;
  if (kind === "genius") t.rare += 2;
  if (kind === "love") t.pair += 4;
  if (kind === "narikin") t.jackpot += 0.5;
  if (kind === "comeback") t.jackpot += 0.8;
  if (kind === "ura") {
    t.super += 0.4;
    t.trouble += 2;
  }
  let sum = 0;
  (Object.keys(t) as OutcomeKind[]).forEach((k) => {
    t[k] = Math.max(0.01, t[k]);
    sum += t[k];
  });
  (Object.keys(t) as OutcomeKind[]).forEach((k) => {
    t[k] = (t[k] / sum) * 100;
  });
  return t;
}
export function drawBonusOutcome(
  rng: Rng,
  stage: string,
  kind: string,
): OutcomeKind {
  const t = bonusTable(stage, kind);
  let roll = rng.next() * 100;
  for (const k of Object.keys(t) as OutcomeKind[]) {
    roll -= t[k];
    if (roll <= 0) return k;
  }
  return "normal";
}

/** Resolve a final symbol against WILD substitution: returns matched symbol or null */
export function matchSymbol(symbols: [string, string, string]): string | null {
  const nonWild = symbols.filter((x) => x !== "WILD");
  if (nonWild.length === 0) return "WILD";
  const first = nonWild[0];
  return nonWild.every((x) => x === first) ? first : null;
}
export function isPair(symbols: [string, string, string]): boolean {
  const [a, b, c] = symbols;
  const eq = (x: string, y: string) => x === y || x === "WILD" || y === "WILD";
  return (eq(a, b) || eq(b, c) || eq(a, c)) && !matchSymbol(symbols);
}

const TRIPLE_POOL: SymbolId[] = [
  "MONEY",
  "KNOWLEDGE",
  "POWER",
  "LOVE",
  "NETWORK",
  "FAME",
  "CAREER",
  "HOUSE",
  "DIAMOND",
  "FIRE",
];
export function buildReels(
  rng: Rng,
  s: GameState,
  outcome: OutcomeKind,
): [string, string, string] {
  const boosted = POLICY_SYMBOL[s.policy] ?? [];
  const pickSymbol = (pool: SymbolId[]): SymbolId => {
    const weighted: SymbolId[] = [...pool];
    for (const b of boosted) if (pool.includes(b)) weighted.push(b, b);
    return rng.pick(weighted);
  };
  switch (outcome) {
    case "jackpot":
      return ["SEVEN", "SEVEN", "SEVEN"];
    case "super":
      return ["WILD", "SEVEN", "WILD"];
    case "rush": {
      const sym = pickSymbol(TRIPLE_POOL);
      return [sym, sym, sym];
    }
    case "triple":
    case "rare": {
      const sym =
        outcome === "rare"
          ? pickSymbol(["DIAMOND", "FIRE", "HOUSE", "FAME"])
          : pickSymbol(TRIPLE_POOL);
      // occasionally use a WILD as substitute
      if (rng.chance(0.18)) {
        const pos = rng.int(0, 2);
        const r: string[] = [sym, sym, sym];
        r[pos] = "WILD";
        return r as [string, string, string];
      }
      return [sym, sym, sym];
    }
    case "trouble":
      return ["SKULL", "SKULL", rng.pick(["SKULL", "FIRE", "POWER"])];
    case "pair": {
      const sym = pickSymbol(TRIPLE_POOL);
      const other = rng.pick(
        SYMBOLS.filter((x) => x !== sym && x !== "WILD" && x !== "SKULL"),
      );
      const r: string[] = [sym, sym, other];
      // shuffle positions deterministically via rng
      for (let i = 2; i > 0; i--) {
        const j = Math.floor(rng.next() * (i + 1));
        [r[i], r[j]] = [r[j], r[i]];
      }
      return r as [string, string, string];
    }
    default: {
      // normal: ensure no pair/triple (allow SKULL singles)
      const a = rng.pick(SYMBOLS),
        b = rng.pick(SYMBOLS);
      let c = rng.pick(SYMBOLS);
      let guard = 0;
      while ((matchSymbol([a, b, c]) || isPair([a, b, c])) && guard++ < 40) {
        c = rng.pick(SYMBOLS);
      }
      if (matchSymbol([a, b, c]) || isPair([a, b, c]))
        return ["MONEY", "KNOWLEDGE", "LOVE"];
      return [a, b, c];
    }
  }
}

export const SYMBOL_STAT: Partial<Record<string, keyof GameState["stats"]>> = {
  KNOWLEDGE: "intelligence",
  POWER: "stamina",
  LOVE: "charm",
  NETWORK: "network",
  FAME: "fame",
  CAREER: "action",
  MONEY: "happiness",
  HOUSE: "happiness",
  DIAMOND: "happiness",
  FIRE: "action",
};
export const SYMBOL_REWARD: Record<string, number> = {
  MONEY: 300000,
  KNOWLEDGE: 60000,
  POWER: 50000,
  LOVE: 80000,
  NETWORK: 90000,
  FAME: 120000,
  CAREER: 150000,
  HOUSE: 100000,
  DIAMOND: 800000,
  FIRE: 200000,
  SEVEN: 5000000,
  WILD: 2000000,
  SKULL: 0,
};
