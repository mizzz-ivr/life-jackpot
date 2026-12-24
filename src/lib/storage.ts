import { z } from "zod";
import type { GameState } from "@/game/types";

const statsSchema = z.object({
  intelligence: z.number(),
  stamina: z.number(),
  charm: z.number(),
  network: z.number(),
  luck: z.number(),
  fame: z.number(),
  health: z.number(),
  happiness: z.number(),
  stress: z.number(),
  action: z.number(),
});
export const gameStateSchema = z
  .object({
    version: z.number(),
    seed: z.string(),
    rngState: z.number(),
    fxSeed: z.number(),
    phase: z.string(),
    name: z.string(),
    avatar: z.number(),
    age: z.number(),
    spins: z.number(),
    talentId: z.string(),
    familyEnvId: z.string(),
    education: z.string(),
    educationYearsLeft: z.number(),
    jobId: z.string(),
    jobTitle: z.string(),
    jobYears: z.number(),
    peakJobRank: z.number(),
    peakJobName: z.string(),
    stats: statsSchema,
    assets: z.object({
      cash: z.number(),
      salary: z.number(),
      lifetimeIncome: z.number(),
      yearlyExpense: z.number(),
      stocks: z.number(),
      propertyValue: z.number(),
      businessValue: z.number(),
      carValue: z.number(),
      debt: z.number(),
      mortgage: z.number(),
      propertyId: z.string().nullable(),
    }),
    family: z
      .object({
        status: z.string(),
        partnerName: z.string().nullable(),
        partnerJob: z.string().nullable(),
        partnerIncome: z.number(),
        relation: z.number(),
        children: z.array(z.number()),
        marriages: z.number(),
        pet: z.string().nullable(),
      })
      .passthrough(),
    policy: z.string(),
    mode: z
      .object({ id: z.string(), name: z.string(), remaining: z.number() })
      .nullable(),
    rush: z
      .object({
        stage: z.string(),
        kind: z.string(),
        kindName: z.string(),
        spinsLeft: z.number(),
        seriesSpins: z.number(),
        totalReward: z.number(),
      })
      .nullable()
      .optional()
      .default(null),
    omen: z.boolean().optional().default(false),
    bonusSpinsTotal: z.number().optional().default(0),
    rushSeries: z.number().optional().default(0),
    album: z
      .array(
        z.object({
          age: z.number(),
          kind: z.string(),
          title: z.string(),
          text: z.string(),
          jobTitle: z.string(),
          netWorth: z.number(),
        }),
      )
      .optional()
      .default([]),
    repJobId: z.string().nullable().optional().default(null),
    challengeId: z.string().nullable().optional().default(null),
    maxSalary: z.number().optional().default(0),
    economy: z.string(),
    economyYears: z.number(),
    pendingSpin: z
      .object({
        spinId: z.string(),
        outcome: z.string(),
        symbols: z.tuple([z.string(), z.string(), z.string()]),
        cashDelta: z.number(),
        statDelta: z.record(z.number()),
        label: z.string(),
        rank: z.string(),
        rushEnter: z.boolean(),
        kakuhenEnter: z.boolean().optional().default(false),
        bonus: z.boolean().optional().default(false),
        claimed: z.boolean(),
      })
      .nullable(),
    pendingEventId: z.string().nullable(),
    eventCooldowns: z.record(z.number()),
    history: z.array(
      z.object({ age: z.number(), text: z.string(), kind: z.string() }),
    ),
    snapshots: z.array(z.object({ age: z.number(), netWorth: z.number() })),
    totalWins: z.number(),
    jackpots: z.number(),
    superJackpots: z.number(),
    kakuhenEntries: z.number().optional().default(0),
    kakuhenTurns: z.number().optional().default(0),
    maxRush: z.number(),
    rushTurns: z.number(),
    bankruptcies: z.number(),
    maxDebt: z.number(),
    peakNetWorth: z.number(),
    minNetWorth: z.number(),
    seenEvents: z.array(z.string()),
    seenJobs: z.array(z.string()),
    titles: z.array(z.string()),
    investments: z.number(),
    flags: z.record(z.boolean()),
    gameOver: z.boolean(),
    lastEventText: z.string(),
  })
  .passthrough();

const KEY = "life-jackpot-save-v1";
const META_KEY = "life-jackpot-meta-v1";
const SETTINGS_KEY = "life-jackpot-settings-v1";

export interface MetaData {
  plays: number;
  totalJackpots: number;
  totalIncome: number;
  bestScore: number;
  bestRank: string;
  achievements: string[];
  seenJobs: string[];
  seenEvents: string[];
  seenTitles: string[];
  talentsSeen: string[];
  dailyRecords: {
    date: string;
    score: number;
    rank: string;
    official: boolean;
  }[];
  history: {
    date: string;
    name: string;
    score: number;
    rank: string;
    title: string;
    job: string;
    netWorth: number;
    seed: string;
  }[];
}
export const defaultMeta: MetaData = {
  plays: 0,
  totalJackpots: 0,
  totalIncome: 0,
  bestScore: 0,
  bestRank: "-",
  achievements: [],
  seenJobs: [],
  seenEvents: [],
  seenTitles: [],
  talentsSeen: [],
  dailyRecords: [],
  history: [],
};

export interface Settings {
  bgmVolume: number;
  seVolume: number;
  muted: boolean;
  speed: number; // 1 | 1.5 | 2 | 3
  simpleFx: boolean;
  /** Auto-spin: pause once when a special-mode entry celebration plays. */
  autoStopOnMode: boolean;
  /** Auto-spin: spins per activation (0 = until life ends). */
  autoCount: number;
  /** Auto-spin: stop on major life events (job change / marriage / birth / debt / bankruptcy). */
  autoStopMajor: boolean;
  /** Auto-spin: stop on JACKPOT / premium outcomes. */
  autoStopJackpot: boolean;
  /** Vibration on supported devices. */
  vibration: boolean;
}
export const defaultSettings: Settings = {
  bgmVolume: 0.5,
  seVolume: 0.8,
  muted: false,
  speed: 1,
  simpleFx: false,
  autoStopOnMode: true,
  autoCount: 0,
  autoStopMajor: true,
  autoStopJackpot: true,
  vibration: true,
};

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = gameStateSchema.safeParse(JSON.parse(raw));
    return parsed.success ? (parsed.data as unknown as GameState) : null;
  } catch {
    return null;
  }
}
export function saveGame(s: GameState | null): boolean {
  try {
    if (s === null) {
      localStorage.removeItem(KEY);
      return true;
    }
    localStorage.setItem(KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}
export function loadMeta(): MetaData {
  try {
    return {
      ...defaultMeta,
      ...safeParse(localStorage.getItem(META_KEY), defaultMeta),
    };
  } catch {
    return defaultMeta;
  }
}
export function saveMeta(m: MetaData): void {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(m));
  } catch {
    /* ignore */
  }
}
export function loadSettings(): Settings {
  try {
    return {
      ...defaultSettings,
      ...safeParse(localStorage.getItem(SETTINGS_KEY), defaultSettings),
    };
  } catch {
    return defaultSettings;
  }
}
export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}
export function exportSave(): string {
  return JSON.stringify({
    game: localStorage.getItem(KEY),
    meta: localStorage.getItem(META_KEY),
    settings: localStorage.getItem(SETTINGS_KEY),
  });
}
export function importSave(json: string): boolean {
  try {
    const d = JSON.parse(json) as {
      game?: string | null;
      meta?: string | null;
      settings?: string | null;
    };
    if (d.game) {
      const g = gameStateSchema.safeParse(JSON.parse(d.game));
      if (!g.success) return false;
      localStorage.setItem(KEY, d.game);
    }
    if (d.meta) localStorage.setItem(META_KEY, d.meta);
    if (d.settings) localStorage.setItem(SETTINGS_KEY, d.settings);
    return true;
  } catch {
    return false;
  }
}
export function validateSaveJson(json: string): boolean {
  try {
    const p = JSON.parse(json);
    return gameStateSchema.safeParse(p).success;
  } catch {
    return false;
  }
}
