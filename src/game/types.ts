export type Phase =
  | "TITLE"
  | "CHARACTER_CREATION"
  | "INITIAL_EVENT"
  | "IDLE"
  | "SPINNING"
  | "REACH"
  | "REVEAL"
  | "REWARD"
  | "EVENT"
  | "CHOICE"
  | "SETTLEMENT"
  | "YEAR_END"
  | "GAME_OVER"
  | "RESULT";

export type Policy =
  "balance" | "study" | "work" | "love" | "health" | "invest" | "gamble";
export type Education =
  | "highschool"
  | "vocational"
  | "university"
  | "medical"
  | "graduate"
  | "abroad"
  | "self"
  | "none";
export type EconomyState =
  "depression" | "recession" | "normal" | "boom" | "bubble" | "crash";

export interface Stats {
  intelligence: number;
  stamina: number;
  charm: number;
  network: number;
  luck: number;
  fame: number;
  health: number;
  happiness: number;
  stress: number;
  action: number;
}
export const STAT_KEYS: (keyof Stats)[] = [
  "intelligence",
  "stamina",
  "charm",
  "network",
  "luck",
  "fame",
  "health",
  "happiness",
  "stress",
  "action",
];
export const STAT_LABELS: Record<keyof Stats, string> = {
  intelligence: "知力",
  stamina: "体力",
  charm: "魅力",
  network: "人脈",
  luck: "運",
  fame: "知名度",
  health: "健康",
  happiness: "幸福度",
  stress: "ストレス",
  action: "行動力",
};

export interface Assets {
  cash: number;
  salary: number;
  lifetimeIncome: number;
  yearlyExpense: number;
  stocks: number;
  propertyValue: number;
  businessValue: number;
  carValue: number;
  debt: number;
  mortgage: number;
  propertyId: string | null;
}
export function netWorth(a: Assets): number {
  return (
    a.cash +
    a.stocks +
    a.propertyValue +
    a.businessValue +
    a.carValue -
    a.debt -
    a.mortgage
  );
}

export interface Family {
  status:
    "single" | "dating" | "cohabiting" | "married" | "divorced" | "widowed";
  partnerName: string | null;
  partnerJob: string | null;
  partnerIncome: number;
  relation: number;
  children: number[]; // ages
  marriages: number;
  pet: string | null;
}

export interface ModeState {
  id: string;
  name: string;
  remaining: number;
}
export type RushStage = "chance" | "rush" | "super" | "god" | "awakening";
export interface RushState {
  stage: RushStage;
  /** flavor variant: normal / comeback / love / bubble / career / genius /ura / narikin */
  kind: string;
  kindName: string;
  spinsLeft: number;
  seriesSpins: number;
  totalReward: number;
}
export interface AlbumEntry {
  age: number;
  kind: string;
  title: string;
  text: string;
  jobTitle: string;
  netWorth: number;
}
export interface HistoryEntry {
  age: number;
  text: string;
  kind: string;
}
export interface YearSnapshot {
  age: number;
  netWorth: number;
}

export interface PendingSpin {
  spinId: string;
  outcome: string;
  symbols: [string, string, string];
  cashDelta: number;
  statDelta: Partial<Stats>;
  label: string;
  rank: string;
  rushEnter: boolean;
  kakuhenEnter: boolean;
  bonus: boolean;
  claimed: boolean;
}

export interface GameState {
  version: number;
  seed: string;
  rngState: number;
  fxSeed: number;
  phase: Phase;
  name: string;
  avatar: number;
  age: number;
  spins: number;
  talentId: string;
  familyEnvId: string;
  education: Education;
  educationYearsLeft: number;
  jobId: string;
  jobTitle: string;
  jobYears: number;
  peakJobRank: number;
  peakJobName: string;
  stats: Stats;
  assets: Assets;
  family: Family;
  policy: Policy;
  mode: ModeState | null;
  rush: RushState | null;
  omen: boolean;
  bonusSpinsTotal: number;
  rushSeries: number;
  album: AlbumEntry[];
  repJobId: string | null;
  challengeId: string | null;
  maxSalary: number;
  economy: EconomyState;
  economyYears: number;
  pendingSpin: PendingSpin | null;
  pendingEventId: string | null;
  eventCooldowns: Record<string, number>;
  history: HistoryEntry[];
  snapshots: YearSnapshot[];
  totalWins: number;
  jackpots: number;
  superJackpots: number;
  kakuhenEntries: number;
  kakuhenTurns: number;
  maxRush: number;
  rushTurns: number;
  bankruptcies: number;
  maxDebt: number;
  peakNetWorth: number;
  minNetWorth: number;
  seenEvents: string[];
  seenJobs: string[];
  titles: string[];
  investments: number; // total invested amount in stocks (man-yen units are yen here)
  flags: Record<string, boolean>;
  gameOver: boolean;
  lastEventText: string;
}

export interface Effect {
  cash?: number;
  salaryPct?: number;
  stats?: Partial<Stats>;
  debt?: number;
  stocksPct?: number;
  happiness?: number;
  /** Enter a special mode (e.g. "kakuhen") when this outcome is applied. */
  mode?: string;
}
export type EventOutcome = Effect & { text: string; setFlag?: string };
export interface EventChoice {
  label: string;
  desc: string;
  cost?: number;
  successRate?: number;
  success: EventOutcome;
  fail?: EventOutcome;
}
export interface LifeEvent {
  id: string;
  title: string;
  desc: string;
  category: string;
  rarity: number;
  minAge: number;
  maxAge: number;
  weight: number;
  cooldown: number;
  cond?: {
    jobCategory?: string;
    jobId?: string;
    married?: boolean;
    single?: boolean;
    hasChildren?: boolean;
    minCash?: number;
    minStat?: [keyof Stats, number];
    education?: Education[];
    inDebt?: boolean;
    employed?: boolean;
    /** Only while this special mode is active (e.g. "kakuhen"). */
    mode?: string;
    /** Requires a story flag set by an earlier event choice (chain events). */
    flag?: string;
    /** Excluded while this story flag is set. */
    notFlag?: string;
  };
  choices: EventChoice[];
}
