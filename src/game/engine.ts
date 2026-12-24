import { Rng, hashSeed } from "./rng";
import type {
  GameState,
  Stats,
  Education,
  PendingSpin,
  LifeEvent,
  RushState,
} from "./types";
import { STAT_KEYS, netWorth } from "./types";
import {
  drawOutcome,
  drawBonusOutcome,
  buildReels,
  RUSH_STAGE_MULT,
  RUSH_STAGE_NAME,
  SYMBOL_REWARD,
  SYMBOL_STAT,
  matchSymbol,
  isPair,
} from "./slot";
import {
  TALENTS,
  TALENT_MAP,
  FAMILY_MAP,
  PROPERTY_MAP,
  PARTNER_NAMES,
  PARTNER_JOBS,
  PETS,
} from "@/data/basics";
import { JOBS, JOB_MAP, type Job } from "@/data/jobs";
import { EVENTS } from "@/data/events";
import { ACHIEVEMENTS } from "@/data/meta";

export const SAVE_VERSION = 1;
export const START_AGE = 18;
export const END_AGE = 80;

/** Fast state clone: history/snapshot entries are immutable after creation, so arrays are copied shallowly. */
export function cloneState(s: GameState): GameState {
  return {
    ...s,
    stats: { ...s.stats },
    assets: { ...s.assets },
    family: { ...s.family, children: [...s.family.children] },
    mode: s.mode ? { ...s.mode } : null,
    rush: s.rush ? { ...s.rush } : null,
    album: [...s.album],
    pendingSpin: s.pendingSpin
      ? {
          ...s.pendingSpin,
          symbols: [...s.pendingSpin.symbols] as [string, string, string],
          statDelta: { ...s.pendingSpin.statDelta },
        }
      : null,
    eventCooldowns: { ...s.eventCooldowns },
    history: [...s.history],
    snapshots: [...s.snapshots],
    seenEvents: [...s.seenEvents],
    seenJobs: [...s.seenJobs],
    titles: [...s.titles],
    flags: { ...s.flags },
  };
}

export function clampStat(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v)));
}
export function applyStats(s: Stats, delta: Partial<Stats>): Stats {
  const out = { ...s };
  for (const k of STAT_KEYS)
    if (delta[k] !== undefined)
      out[k] = clampStat(out[k] + (delta[k] as number));
  return out;
}
export function yen(v: number): number {
  return Math.round(v);
}

export const EDUCATION_INFO: Record<
  Education,
  { name: string; years: number; cost: number; desc: string }
> = {
  highschool: {
    name: "高校卒業後に就職",
    years: 0,
    cost: 0,
    desc: "すぐ社会に出る",
  },
  vocational: {
    name: "専門学校",
    years: 2,
    cost: 2000000,
    desc: "実践スキルを学ぶ",
  },
  university: {
    name: "大学進学",
    years: 4,
    cost: 4000000,
    desc: "幅広い進路が開ける",
  },
  medical: {
    name: "医学部進学",
    years: 6,
    cost: 18000000,
    desc: "医者への最短ルート",
  },
  graduate: {
    name: "大学院進学",
    years: 6,
    cost: 6000000,
    desc: "研究者・高度専門職へ",
  },
  abroad: { name: "海外留学", years: 3, cost: 8000000, desc: "語学と国際感覚" },
  self: { name: "独学", years: 1, cost: 300000, desc: "自分の力で学ぶ" },
  none: {
    name: "すぐに働く（進学しない）",
    years: 0,
    cost: 0,
    desc: "現場叩き上げ",
  },
};

const ECONOMY_FLOW = [
  "normal",
  "boom",
  "bubble",
  "crash",
  "recession",
  "normal",
  "depression",
  "recession",
  "normal",
  "boom",
] as const;
export const ECONOMY_LABEL: Record<string, string> = {
  depression: "大恐慌",
  recession: "不景気",
  normal: "通常",
  boom: "好景気",
  bubble: "バブル",
  crash: "バブル崩壊",
};
export const ECONOMY_MULT: Record<string, number> = {
  depression: 0.55,
  recession: 0.8,
  normal: 1,
  boom: 1.15,
  bubble: 1.35,
  crash: 0.6,
};
export const ECONOMY_RETURN: Record<string, number> = {
  depression: -0.25,
  recession: -0.08,
  normal: 0.05,
  boom: 0.12,
  bubble: 0.25,
  crash: -0.35,
};

export function createGame(
  name: string,
  avatar: number,
  seed: string,
  fxSeed?: number,
): GameState {
  const rng = new Rng(hashSeed(seed));
  const talent = TALENTS[rng.int(0, TALENTS.length - 1)];
  const fams = [
    "normal",
    "rich",
    "poor",
    "business",
    "doctor-fam",
    "politician-fam",
    "showbiz-fam",
    "sports-fam",
    "study-fam",
    "zaibatsu",
  ];
  const famId = fams[rng.int(0, fams.length - 1)];
  const fam = FAMILY_MAP.get(famId)!;
  const base: Stats = {
    intelligence: 42,
    stamina: 55,
    charm: 45,
    network: 35,
    luck: 50,
    fame: 5,
    health: 78,
    happiness: 60,
    stress: 20,
    action: 45,
  };
  const withTalent = applyStats(base, { ...talent.mods, ...(fam.mods ?? {}) });
  const st: GameState = {
    version: SAVE_VERSION,
    seed,
    rngState: rng.getState(),
    fxSeed: fxSeed ?? Math.floor(Math.random() * 1e9),
    phase: "INITIAL_EVENT",
    name: name || "プレイヤー",
    avatar,
    age: START_AGE,
    spins: 0,
    talentId: talent.id,
    familyEnvId: famId,
    education: "none",
    educationYearsLeft: 0,
    jobId: "unemployed",
    jobTitle: "進路選択前",
    jobYears: 0,
    peakJobRank: 0,
    peakJobName: "進路選択前",
    stats: withTalent,
    assets: {
      cash: fam.startCash,
      salary: 0,
      lifetimeIncome: 0,
      yearlyExpense: 0,
      stocks: 0,
      propertyValue: 0,
      businessValue: 0,
      carValue: 0,
      debt: 0,
      mortgage: 0,
      propertyId: "jikka",
    },
    family: {
      status: "single",
      partnerName: null,
      partnerJob: null,
      partnerIncome: 0,
      relation: 50,
      children: [],
      marriages: 0,
      pet: null,
    },
    policy: "balance",
    mode: null,
    rush: null,
    omen: false,
    bonusSpinsTotal: 0,
    rushSeries: 0,
    album: [],
    repJobId: null,
    challengeId: null,
    maxSalary: 0,
    economy: "normal",
    economyYears: 3,
    pendingSpin: null,
    pendingEventId: null,
    eventCooldowns: {},
    history: [],
    snapshots: [],
    totalWins: 0,
    jackpots: 0,
    superJackpots: 0,
    kakuhenEntries: 0,
    kakuhenTurns: 0,
    maxRush: 0,
    rushTurns: 0,
    bankruptcies: 0,
    maxDebt: 0,
    peakNetWorth: fam.startCash,
    minNetWorth: fam.startCash,
    seenEvents: [],
    seenJobs: [],
    titles: [],
    investments: 0,
    flags: {},
    gameOver: false,
    lastEventText: `${talent.name}の才能と「${fam.name}」の環境で人生が始まった。`,
  };
  st.history.push({
    age: 18,
    text: `人生開始：才能「${talent.name}」／家庭「${fam.name}」`,
    kind: "start",
  });
  return st;
}

export function chooseEducation(
  s: GameState,
  edu: Education,
  useLoan: boolean,
): GameState {
  const info = EDUCATION_INFO[edu];
  const st = cloneState(s);
  st.education = edu;
  st.educationYearsLeft = info.years;
  if (info.cost > 0) {
    if (useLoan || st.assets.cash < info.cost) {
      const short = Math.max(0, info.cost - st.assets.cash);
      st.assets.cash = Math.max(0, st.assets.cash - info.cost);
      st.assets.debt += short + Math.round(info.cost * 0.1);
      st.history.push({
        age: st.age,
        text: `${info.name}：学費${Math.round(info.cost / 10000)}万円（奨学金・教育ローン利用）`,
        kind: "education",
      });
    } else {
      st.assets.cash -= info.cost;
      st.history.push({
        age: st.age,
        text: `${info.name}：学費${Math.round(info.cost / 10000)}万円を支払った`,
        kind: "education",
      });
    }
  } else {
    st.history.push({
      age: st.age,
      text: `${info.name}を選択`,
      kind: "education",
    });
  }
  if (edu === "university" || edu === "graduate" || edu === "medical")
    st.stats = applyStats(st.stats, { intelligence: 6 });
  if (edu === "abroad")
    st.stats = applyStats(st.stats, { intelligence: 4, charm: 5, network: 4 });
  if (edu === "vocational") st.stats = applyStats(st.stats, { action: 4 });
  st.phase = "IDLE";
  return st;
}

export function eligibleJobs(s: GameState): Job[] {
  return JOBS.filter((j) => {
    if (s.age < j.minAge || s.age > j.maxAge) return false;
    if (
      j.reqEducation &&
      !j.reqEducation.includes(s.education) &&
      s.education !== "graduate"
    ) {
      // graduate counts as university-level; medical counts for doctor chain via reqEducation medical check below
      if (!(s.education === "medical" && j.reqEducation.includes("university")))
        return false;
    }
    for (const [k, v] of Object.entries(j.reqStats)) {
      if ((s.stats[k as keyof Stats] ?? 0) < (v as number)) return false;
    }
    if (j.prereqJob && !s.seenJobs.includes(j.prereqJob)) return false;
    // secret jobs require extra conditions
    if (j.id === "god" && !(s.stats.luck >= 90 && s.stats.fame >= 90))
      return false;
    if (j.id === "future-human" && s.age < 60) return false;
    if (j.id === "demon-king" && s.stats.charm < 70) return false;
    if (j.id === "hero" && s.stats.luck < 65) return false;
    return true;
  });
}

export function takeJob(s: GameState, jobId: string): GameState {
  const job = JOB_MAP.get(jobId);
  if (!job) return s;
  const st = cloneState(s);
  st.jobId = job.id;
  st.jobTitle = job.name;
  st.jobYears = 0;
  st.assets.salary = job.baseSalary;
  if (!st.seenJobs.includes(job.id)) st.seenJobs.push(job.id);
  if (job.rank > st.peakJobRank) {
    st.peakJobRank = job.rank;
    st.peakJobName = job.name;
  }
  st.history.push({
    age: st.age,
    text: `${job.name}に就職（年収${Math.round(job.baseSalary / 10000)}万円）`,
    kind: "job",
  });
  st.lastEventText = `${job.name}として働き始めた。${job.flavor}。`;
  return st;
}

const MODES: Record<string, { name: string; min: number; max: number }> = {
  rush: { name: "人生絶頂RUSH", min: 5, max: 10 },
  "super-rush": { name: "SUPER JACKPOT RUSH", min: 7, max: 12 },
  kakuhen: { name: "人生確変", min: 5, max: 10 },
  mote: { name: "モテ期", min: 3, max: 6 },
  genius: { name: "天才覚醒", min: 3, max: 6 },
  narikin: { name: "成金モード", min: 3, max: 5 },
  workgod: { name: "仕事無双", min: 3, max: 6 },
  "bubble-mode": { name: "バブル到来", min: 3, max: 5 },
  golden: { name: "ゴールデンタイム", min: 3, max: 6 },
  bottom: { name: "どん底モード", min: 2, max: 4 },
  comeback: { name: "人生大逆転", min: 4, max: 7 },
  god: { name: "神の気まぐれ", min: 2, max: 4 },
};
export function modePriority(id: string): number {
  return (
    {
      "super-rush": 100,
      god: 90,
      kakuhen: 85,
      comeback: 80,
      rush: 70,
      golden: 60,
      "bubble-mode": 50,
      workgod: 45,
      genius: 44,
      mote: 43,
      narikin: 42,
      bottom: 10,
    }[id] ?? 0
  );
}
export function enterMode(st: GameState, rng: Rng, id: string): void {
  const def = MODES[id];
  if (!def) return;
  if (st.mode && modePriority(st.mode.id) > modePriority(id)) return;
  const freshKakuhen = id === "kakuhen" && st.mode?.id !== "kakuhen";
  st.mode = { id, name: def.name, remaining: rng.int(def.min, def.max) };
  st.history.push({
    age: st.age,
    text: `特殊モード「${def.name}」突入！`,
    kind: "mode",
  });
  if (id === "god") st.flags.modeGod = true;
  if (id === "bottom") st.flags.modeBottom = true;
  if (id === "kakuhen") {
    st.flags.kakuhen = true;
    if (freshKakuhen) st.kakuhenEntries++;
  }
}

// ---------- Album (2.0): snapshots of major life moments, never overwritten ----------
const ALBUM_KINDS = new Set([
  "mode",
  "kakuhen",
  "family",
  "bankrupt",
  "revival",
  "promotion",
  "asset",
  "rush",
  "event",
]);
export function pushAlbum(
  st: GameState,
  kind: string,
  title: string,
  text: string,
): void {
  if (!ALBUM_KINDS.has(kind)) return;
  if (st.album.length >= 60) return;
  st.album.push({
    age: st.age,
    kind,
    title,
    text,
    jobTitle: st.jobTitle,
    netWorth: netWorth(st.assets),
  });
}

// ---------- RUSH hierarchy (2.0): omen -> CHANCE -> RUSH -> SUPER -> GOD -> AWAKENING ----------
export const RUSH_KIND_NAME: Record<string, string> = {
  normal: "",
  comeback: "逆転RUSH",
  love: "恋愛RUSH",
  bubble: "投資バブルRUSH",
  career: "出世RUSH",
  genius: "天才覚醒RUSH",
  ura: "裏RUSH",
  narikin: "成金RUSH",
};
export function rollRushKind(st: GameState, rng: Rng): string {
  const cand: [string, number][] = [["normal", 62]];
  if (netWorth(st.assets) < 0 || st.bankruptcies > 0)
    cand.push(["comeback", 8]);
  if (st.family.status === "single" || st.family.status === "dating")
    cand.push(["love", 7]);
  if (st.assets.stocks >= 1000000) cand.push(["bubble", 7]);
  if (st.jobId !== "unemployed" && st.jobId !== "retired")
    cand.push(["career", 7]);
  if (st.stats.intelligence >= 70) cand.push(["genius", 6]);
  if (st.assets.cash >= 50000000) cand.push(["narikin", 5]);
  cand.push(["ura", 3]);
  const total = cand.reduce((a, c) => a + c[1], 0);
  let roll = rng.next() * total;
  for (const [k, w] of cand) {
    roll -= w;
    if (roll <= 0) return k;
  }
  return "normal";
}
export function startChance(st: GameState, rng: Rng): void {
  if (st.rush) return;
  const kind = rollRushKind(st, rng);
  st.rush = {
    stage: "chance",
    kind,
    kindName: RUSH_KIND_NAME[kind] ?? "",
    spinsLeft: 3,
    seriesSpins: 0,
    totalReward: 0,
  };
  st.rushSeries++;
  st.omen = false;
  st.history.push({
    age: st.age,
    text: `${st.rush.kindName || "人生CHANCE"}突入！ボーナススピン3回`,
    kind: "rush",
  });
}

export interface SpinCommit {
  state: GameState;
  spin: PendingSpin;
  event: LifeEvent | null;
  revival777: boolean;
}

/** Draw + commit a spin exactly once (spinId guard). Pure: returns new state. */
export function commitSpin(prev: GameState): SpinCommit {
  const st = cloneState(prev);
  const rng = new Rng(0);
  rng.setState(st.rngState);
  const outcome = drawOutcome(rng, st);
  const symbols = buildReels(rng, st, outcome);
  const spinId = `${st.seed}-${st.spins + 1}`;
  if (
    st.pendingSpin &&
    st.pendingSpin.spinId === spinId &&
    st.pendingSpin.claimed
  ) {
    return { state: st, spin: st.pendingSpin, event: null, revival777: false };
  }
  const matched = matchSymbol(symbols);
  const pair = !matched && isPair(symbols);
  let cash = 0;
  let label = "通常の一年";
  let rank = "NORMAL";
  const statDelta: Partial<Stats> = {};
  const salaryMult = 0.6 + (st.assets.salary / 400000) * 0.4;
  if (outcome === "super") {
    cash = 100000000 + rng.int(0, 200) * 1000000;
    label = "SUPER JACKPOT";
    rank = "LEGENDARY";
    st.superJackpots++;
    st.jackpots++;
  } else if (outcome === "jackpot") {
    cash = 30000000 + rng.int(0, 70) * 1000000;
    label = "JACKPOT";
    rank = "PREMIUM";
    st.jackpots++;
  } else if (outcome === "rush") {
    cash = Math.round(
      (SYMBOL_REWARD[matched ?? "MONEY"] ?? 300000) * 3 * salaryMult,
    );
    label = "RUSH突入フィーバー";
    rank = "SUPER HOT";
  } else if (matched) {
    const base = SYMBOL_REWARD[matched] ?? 100000;
    cash = Math.round(base * (outcome === "rare" ? 6 : 2.2) * salaryMult);
    label = `${matched} 3つ揃い`;
    rank = outcome === "rare" ? "HOT" : "CHANCE";
    const sk = SYMBOL_STAT[matched];
    if (sk) statDelta[sk] = (statDelta[sk] ?? 0) + (outcome === "rare" ? 7 : 5);
  } else if (pair) {
    const sym =
      symbols.find((x) => symbols.filter((y) => y === x).length >= 2) ??
      symbols[0];
    cash = Math.round((SYMBOL_REWARD[sym] ?? 50000) * 0.5 * salaryMult);
    label = "2つ揃い";
    rank = "NORMAL";
    const sk = SYMBOL_STAT[sym];
    if (sk) statDelta[sk] = (statDelta[sk] ?? 0) + 2;
  } else if (outcome === "trouble") {
    cash = -rng.int(10, 60) * 10000;
    label = "トラブル発生";
    rank = "NORMAL";
    statDelta.stress = 6;
    statDelta.happiness = -4;
    if (st.talentId === "shinpai") cash = Math.round(cash * 0.5);
  } else {
    cash = rng.int(0, 8) * 10000;
    const sk = SYMBOL_STAT[symbols[rng.int(0, 2)]];
    if (sk) statDelta[sk] = (statDelta[sk] ?? 0) + 1;
  }
  // policy stat growth
  const policyStat: Partial<Record<string, Partial<Stats>>> = {
    study: { intelligence: 3 },
    work: { action: 2 },
    love: { charm: 3 },
    health: { health: 4, stamina: 2, stress: -3 },
    invest: { intelligence: 1 },
    gamble: { luck: 1 },
    balance: { happiness: 1 },
  };
  const pd = policyStat[st.policy];
  if (pd)
    for (const [k, v] of Object.entries(pd))
      statDelta[k as keyof Stats] =
        (statDelta[k as keyof Stats] ?? 0) + (v as number);
  if (st.talentId === "taiki" && st.age >= 40)
    statDelta.intelligence = (statDelta.intelligence ?? 0) + 2;
  if (st.talentId === "soshuku" && st.age < 30)
    statDelta.action = (statDelta.action ?? 0) + 2;

  const revival777 =
    (st.assets.debt + st.assets.mortgage - st.assets.cash > 0 ||
      netWorth(st.assets) < 0) &&
    outcome === "jackpot";
  // 人生確変 entry: JACKPOT / SUPER always, rare outcomes sometimes.
  const kakuhenEnter =
    outcome === "jackpot" ||
    outcome === "super" ||
    (outcome === "rare" && rng.chance(0.3));
  const spin: PendingSpin = {
    spinId,
    outcome,
    symbols,
    cashDelta: cash,
    statDelta,
    label,
    rank,
    rushEnter: outcome === "rush" || outcome === "super",
    kakuhenEnter,
    bonus: false,
    claimed: true,
  };
  st.pendingSpin = spin;
  st.rngState = rng.getState();
  return { state: st, spin, event: null, revival777 };
}

/** Apply committed spin: rewards, settlement, event draw, mode/economy updates, age+1. */
export function applySpin(
  prev: GameState,
  rngFx?: Rng,
): { state: GameState; event: LifeEvent | null } {
  const st = cloneState(prev);
  const histStart = st.history.length;
  const spin = st.pendingSpin;
  if (!spin || !spin.claimed) return { state: st, event: null };
  const rng = new Rng(0);
  rng.setState(st.rngState);
  st.assets.cash += spin.cashDelta;
  st.stats = applyStats(st.stats, spin.statDelta);
  if (
    spin.cashDelta > 0 ||
    spin.outcome === "jackpot" ||
    spin.outcome === "super"
  )
    st.totalWins += spin.cashDelta > 0 ? 1 : 0;
  if (
    spin.outcome === "jackpot" ||
    spin.outcome === "super" ||
    spin.outcome === "rush" ||
    matchSymbol(spin.symbols)
  )
    st.totalWins = Math.max(st.totalWins, st.totalWins);
  st.history.push({
    age: st.age,
    text: `【${spin.label}】${spin.cashDelta >= 0 ? "+" : ""}${Math.round(spin.cashDelta / 10000)}万円`,
    kind: "spin",
  });
  if (spin.outcome === "super") {
    startChance(st, rng);
  } else if (spin.outcome === "rush") {
    if (st.omen) startChance(st, rng);
    else {
      st.omen = true;
      st.history.push({
        age: st.age,
        text: "前兆…空気がざわついている。フィーバーの気配！",
        kind: "omen",
      });
    }
  } else if (spin.outcome === "jackpot") {
    st.omen = true;
  }
  if (spin.kakuhenEnter) {
    enterMode(st, rng, "kakuhen");
    if (st.mode?.id === "kakuhen")
      st.history.push({
        age: st.age,
        text: "人生確変に突入！しばらくの間、幸運が味方し続ける",
        kind: "kakuhen",
      });
  }
  const inDebt777 = netWorth(st.assets) < 0 && spin.outcome === "jackpot";
  if (inDebt777) {
    st.flags.revival777 = true;
    enterMode(st, rng, "comeback");
    st.history.push({
      age: st.age,
      text: "人生大逆転BONUS！借金からの777で復活のチャンス",
      kind: "revival",
    });
  }

  // --- education / career progression ---
  if (st.educationYearsLeft > 0) {
    st.educationYearsLeft--;
    st.stats = applyStats(st.stats, { intelligence: 3 });
    if (st.educationYearsLeft === 0) {
      st.history.push({
        age: st.age + 1,
        text: `${st.education === "medical" ? "医学部" : "進学先"}を修了した`,
        kind: "education",
      });
      // auto first job for graduates if unemployed
    }
  } else if (st.jobId === "unemployed" && st.age >= 18) {
    const options = eligibleJobs(st).filter((j) => j.rank <= 3);
    if (options.length > 0 && rng.chance(0.75)) {
      const job = options[rng.int(0, options.length - 1)];
      const applied = takeJob(st, job.id);
      Object.assign(st, applied);
    }
  } else if (st.jobId !== "unemployed") {
    st.jobYears++;
    const job = JOB_MAP.get(st.jobId);
    if (job) {
      st.stats = applyStats(st.stats, { stress: job.stressDelta - 3 });
      // unemployment
      const risk =
        job.unemploymentRisk *
        (st.economy === "depression"
          ? 2.2
          : st.economy === "recession"
            ? 1.5
            : 1);
      if (rng.chance(risk) && st.age < 60) {
        st.history.push({
          age: st.age,
          text: `${job.name}を離職した`,
          kind: "job",
        });
        st.jobId = "unemployed";
        st.jobTitle = "無職";
        st.assets.salary = 0;
        st.jobYears = 0;
        st.stats = applyStats(st.stats, { stress: 8, happiness: -5 });
      } else {
        // salary growth + promotion to higher eligible job occasionally
        st.assets.salary = Math.min(
          job.salaryCap,
          Math.round(st.assets.salary * (1 + job.growth)),
        );
        if (rng.chance(0.06 + st.stats.action / 600)) {
          const ups = eligibleJobs(st).filter(
            (j) =>
              j.rank > job.rank && j.rank <= job.rank + 2 && j.id !== st.jobId,
          );
          if (ups.length > 0) {
            const nj = ups[rng.int(0, ups.length - 1)];
            const applied = takeJob(st, nj.id);
            Object.assign(st, applied);
            st.assets.salary = Math.max(st.assets.salary, nj.baseSalary);
            st.history.push({
              age: st.age,
              text: `${nj.name}へキャリアアップ！`,
              kind: "promotion",
            });
          }
        }
        if (rng.chance(0.25)) st.lastEventText = job.flavor + "。";
      }
    }
  }
  if (st.age >= 65 && st.jobId !== "unemployed") {
    st.jobId = "retired";
    st.jobTitle = "年金生活";
    st.assets.salary = 1800000; // pension
    st.history.push({
      age: st.age,
      text: "現役を引退し年金生活に入った",
      kind: "job",
    });
  }

  // --- annual settlement ---
  const ecoMult = ECONOMY_MULT[st.economy];
  const salaryIncome = Math.round(
    (st.educationYearsLeft > 0 ? 0 : st.assets.salary * ecoMult) *
      (st.mode?.id === "kakuhen" ? 1.2 : 1), // 人生確変: 年収ボーナス+20%
  );
  const partnerIncome =
    st.family.status === "married" || st.family.status === "cohabiting"
      ? st.family.partnerIncome
      : 0;
  st.assets.lifetimeIncome += salaryIncome + partnerIncome;
  const prop = st.assets.propertyId
    ? PROPERTY_MAP.get(st.assets.propertyId)
    : null;
  const livingBase =
    st.age < 22
      ? 1200000
      : st.family.children.length > 0
        ? 3000000 + st.family.children.length * 600000
        : st.family.status === "married"
          ? 2800000
          : 1800000;
  const living = Math.round(
    livingBase * (st.talentId === "rohisha" ? 1.25 : 1),
  );
  const rentCost = prop && prop.price === 0 ? prop.rent : 0;
  const upkeep = prop ? prop.upkeep : 0;
  let mortgagePayment = 0;
  if (st.assets.mortgage > 0) {
    const interest = Math.round(st.assets.mortgage * 0.015);
    const principal = Math.min(st.assets.mortgage, 1200000);
    mortgagePayment = principal + interest;
    st.assets.mortgage -= principal;
  }
  let debtInterest = 0;
  if (st.assets.debt > 0) {
    debtInterest = Math.round(st.assets.debt * 0.03);
    const repay = Math.min(
      st.assets.debt,
      Math.max(0, Math.round(salaryIncome * 0.15)),
    );
    st.assets.debt -= repay;
  }
  // investments return
  let stockGain = 0;
  if (st.assets.stocks > 0) {
    const r =
      ECONOMY_RETURN[st.economy] +
      (st.policy === "invest" ? 0.02 : 0) +
      (st.talentId === "toshi" ? 0.02 : 0) +
      (rng.next() - 0.5) * 0.1;
    stockGain = Math.round(st.assets.stocks * r);
    st.assets.stocks = Math.max(0, st.assets.stocks + stockGain);
  }
  if (st.assets.propertyId && st.assets.propertyValue > 0) {
    st.assets.propertyValue = Math.max(
      0,
      Math.round(
        st.assets.propertyValue *
          (1 +
            (st.economy === "bubble"
              ? 0.06
              : st.economy === "crash"
                ? -0.08
                : 0.01)),
      ),
    );
  }
  const expense = living + rentCost + upkeep + mortgagePayment + debtInterest;
  st.assets.yearlyExpense = expense;
  st.assets.cash += salaryIncome + partnerIncome - expense;
  st.assets.lifetimeIncome += Math.max(0, stockGain);

  // children age
  st.family.children = st.family.children.map((a) => a + 1);
  if (st.family.status === "dating" || st.family.status === "cohabiting")
    st.family.relation = clampStat(st.family.relation + rng.int(-4, 6));
  if (st.family.status === "married")
    st.family.relation = clampStat(st.family.relation + rng.int(-3, 5));

  // --- family progression (dating -> marriage -> children) ---
  if (
    st.family.status === "dating" &&
    st.family.relation >= 55 &&
    st.age >= 23 &&
    rng.chance(0.09)
  ) {
    st.family.status = "married";
    st.family.marriages++;
    st.history.push({
      age: st.age,
      text: `${st.family.partnerName}さんと結婚した`,
      kind: "family",
    });
    st.stats = applyStats(st.stats, { happiness: 8 });
  } else if (
    st.family.status === "married" &&
    st.age >= 25 &&
    st.age <= 42 &&
    st.family.children.length < 4 &&
    rng.chance(0.085)
  ) {
    st.family.children.push(0);
    st.history.push({ age: st.age, text: "子どもが誕生した", kind: "family" });
    st.stats = applyStats(st.stats, { happiness: 6, stress: 4 });
  } else if (
    st.family.status === "single" &&
    st.age >= 20 &&
    st.age <= 40 &&
    rng.chance(st.policy === "love" ? 0.05 : 0.018)
  ) {
    st.family.status = "dating";
    st.family.partnerName = rng.pick(PARTNER_NAMES);
    st.family.partnerJob = rng.pick(PARTNER_JOBS);
    st.family.partnerIncome = rng.int(280, 520) * 10000;
    st.family.relation = 62;
    st.history.push({
      age: st.age,
      text: `${st.family.partnerName}さんと交際が始まった`,
      kind: "family",
    });
  }

  // economy rotation
  st.economyYears--;
  if (st.economyYears <= 0) {
    const idx = ECONOMY_FLOW.indexOf(st.economy as never);
    st.economy = ECONOMY_FLOW[
      (idx + 1 + rng.int(0, 1)) % ECONOMY_FLOW.length
    ] as GameState["economy"];
    st.economyYears = rng.int(2, 4);
    if (st.economy === "bubble") {
      st.flags.bubble = true;
      enterMode(st, rng, "bubble-mode");
    }
  }

  // random mode triggers
  if (!st.mode) {
    if (st.stats.charm >= 65 && rng.chance(0.06)) enterMode(st, rng, "mote");
    else if (st.stats.intelligence >= 75 && rng.chance(0.05))
      enterMode(st, rng, "genius");
    else if (st.stats.action >= 70 && rng.chance(0.05))
      enterMode(st, rng, "workgod");
    else if (netWorth(st.assets) >= 100000000 && rng.chance(0.05))
      enterMode(st, rng, "narikin");
    else if (rng.chance(0.012)) enterMode(st, rng, "god");
    else if (rng.chance(0.06)) enterMode(st, rng, "golden");
  }
  if (netWorth(st.assets) < -5000000 && !st.mode) enterMode(st, rng, "bottom");

  // mode expiry
  if (st.mode) {
    st.mode.remaining--;
    if (st.mode.id === "rush" || st.mode.id === "super-rush") {
      st.rushTurns++;
      st.maxRush = Math.max(st.maxRush, st.rushTurns);
    }
    if (st.mode.id === "kakuhen") st.kakuhenTurns++;
    if (st.mode.remaining <= 0) {
      st.history.push({
        age: st.age,
        text: `「${st.mode.name}」が終了した`,
        kind: "mode",
      });
      st.mode = null;
      st.rushTurns = 0;
    }
  }

  // health drift
  const agePenalty = st.age > 50 ? Math.floor((st.age - 50) / 8) : 0;
  st.stats = applyStats(st.stats, {
    health: -agePenalty + (st.policy === "health" ? 3 : 0),
    stress: st.stats.stress > 70 ? 0 : 1,
    happiness: st.family.relation > 70 ? 1 : 0,
  });

  // bankruptcy
  const nw = netWorth(st.assets);
  st.peakNetWorth = Math.max(st.peakNetWorth, nw);
  st.minNetWorth = Math.min(st.minNetWorth, nw);
  st.maxDebt = Math.max(st.maxDebt, st.assets.debt + st.assets.mortgage);
  if (
    st.educationYearsLeft <= 0 &&
    st.age >= 30 &&
    st.assets.cash < -5000000 &&
    nw < -20000000
  ) {
    st.bankruptcies++;
    st.history.push({
      age: st.age,
      text: "破産した…しかし人生はまだ終わらない",
      kind: "bankrupt",
    });
    st.assets.cash = 0;
    st.assets.debt = Math.round(st.assets.debt * 0.4);
    st.assets.stocks = 0;
    enterMode(st, rng, "bottom");
    st.stats = applyStats(st.stats, { happiness: -15, stress: 15 });
  }

  // event draw
  const event = drawEvent(st, rng);
  st.age++;
  st.spins++;
  st.snapshots.push({ age: st.age, netWorth: netWorth(st.assets) });
  st.rngState = rng.getState();
  if (rngFx) {
    /* effect rng intentionally unused for game logic */
  }
  if (st.age >= END_AGE) {
    st.gameOver = true;
    st.phase = "RESULT";
  } else st.phase = event ? "EVENT" : "IDLE";
  if (event) st.pendingEventId = event.id;
  // album: record major moments from this year's history entries
  st.maxSalary = Math.max(st.maxSalary, st.assets.salary);
  for (let i = histStart; i < st.history.length; i++) {
    const he = st.history[i];
    if (he.kind === "spin" && he.text.includes("JACKPOT"))
      pushAlbum(st, "rush", he.text, he.text);
    else pushAlbum(st, he.kind, he.text, he.text);
  }
  return { state: st, event };
}

export interface BonusCommit {
  state: GameState;
  spin: PendingSpin;
}
export type RushEventType =
  "none" | "promote" | "continue" | "end" | "pullback";
export interface BonusResult {
  state: GameState;
  rushEvent: RushEventType;
  stageName: string;
}

/** Draw a bonus spin (RUSH series). Does NOT advance age or run annual settlement. */
export function commitBonusSpin(prev: GameState): BonusCommit {
  const st = cloneState(prev);
  const rng = new Rng(0);
  rng.setState(st.rngState);
  if (!st.rush) return { state: st, spin: st.pendingSpin! };
  const outcome = drawBonusOutcome(rng, st.rush.stage, st.rush.kind);
  const symbols = buildReels(rng, st, outcome);
  const spinId = `${st.seed}-B${st.bonusSpinsTotal + 1}`;
  if (
    st.pendingSpin &&
    st.pendingSpin.spinId === spinId &&
    st.pendingSpin.claimed
  ) {
    return { state: st, spin: st.pendingSpin };
  }
  const mult = RUSH_STAGE_MULT[st.rush.stage] ?? 1;
  const matched = matchSymbol(symbols);
  const pair = !matched && isPair(symbols);
  let cash = 0;
  let label = "ボーナススピン";
  let rank = "NORMAL";
  const statDelta: Partial<Stats> = {};
  if (outcome === "super") {
    cash = Math.round((50000000 + rng.int(0, 100) * 1000000) * mult);
    label = "SUPER JACKPOT";
    rank = "LEGENDARY";
  } else if (outcome === "jackpot") {
    cash = Math.round((20000000 + rng.int(0, 50) * 1000000) * mult);
    label = "JACKPOT";
    rank = "PREMIUM";
  } else if (matched) {
    const base = SYMBOL_REWARD[matched] ?? 100000;
    cash = Math.round(base * (outcome === "rare" ? 6 : 2.5) * mult);
    label = `${matched} 3つ揃い`;
    rank = outcome === "rare" ? "HOT" : "CHANCE";
    const sk = SYMBOL_STAT[matched];
    if (sk) statDelta[sk] = (statDelta[sk] ?? 0) + 3;
  } else if (pair) {
    const sym =
      symbols.find((x) => symbols.filter((y) => y === x).length >= 2) ??
      symbols[0];
    cash = Math.round((SYMBOL_REWARD[sym] ?? 50000) * 0.6 * mult);
    label = "2つ揃い";
  } else if (outcome === "trouble") {
    cash = -rng.int(5, 30) * 10000;
    label = "トラブル";
    statDelta.stress = 3;
  } else {
    cash = rng.int(0, 10) * 10000;
    label = "ボーナス";
  }
  const spin: PendingSpin = {
    spinId,
    outcome,
    symbols,
    cashDelta: cash,
    statDelta,
    label,
    rank,
    rushEnter: false,
    kakuhenEnter: false,
    bonus: true,
    claimed: true,
  };
  st.pendingSpin = spin;
  st.bonusSpinsTotal++;
  st.rngState = rng.getState();
  return { state: st, spin };
}

/** Apply a bonus spin: rewards only — no age, no settlement, no annual event. */
export function applyBonusSpin(prev: GameState): BonusResult {
  const st = cloneState(prev);
  const spin = st.pendingSpin;
  if (!spin || !spin.bonus || !st.rush)
    return { state: st, rushEvent: "none", stageName: "" };
  const rng = new Rng(0);
  rng.setState(st.rngState);
  st.assets.cash += spin.cashDelta;
  st.stats = applyStats(st.stats, spin.statDelta);
  const rush = st.rush;
  rush.spinsLeft--;
  rush.seriesSpins++;
  rush.totalReward += Math.max(0, spin.cashDelta);
  st.history.push({
    age: st.age,
    text: `【${RUSH_STAGE_NAME[rush.stage]}】${spin.label} ${spin.cashDelta >= 0 ? "+" : ""}${Math.round(spin.cashDelta / 10000)}万円`,
    kind: "bonus",
  });
  let rushEvent: RushEventType = "none";
  const stageName = RUSH_STAGE_NAME[rush.stage];
  if (rush.spinsLeft <= 0) {
    const capped = rush.seriesSpins >= 30;
    const promoteTo = (stage: RushState["stage"], spins: number) => {
      rush.stage = stage;
      rush.spinsLeft = spins;
      rushEvent = "promote";
      st.history.push({
        age: st.age,
        text: `${RUSH_STAGE_NAME[stage]}へ昇格！`,
        kind: "rush",
      });
      pushAlbum(
        st,
        "rush",
        `${RUSH_STAGE_NAME[stage]}昇格`,
        `${rush.kindName || RUSH_STAGE_NAME[stage]}へ昇格した`,
      );
    };
    const continueWith = (spins: number) => {
      rush.spinsLeft = spins;
      rushEvent = "continue";
      st.history.push({
        age: st.age,
        text: `${stageName}継続！ +${spins}スピン`,
        kind: "rush",
      });
    };
    const endSeries = () => {
      // pullback lottery: a finished series can be pulled back into CHANCE
      if (!capped && rush.seriesSpins < 28 && rng.chance(0.08)) {
        rush.stage = "chance";
        rush.spinsLeft = 3;
        rushEvent = "pullback";
        st.history.push({
          age: st.age,
          text: "引き戻し！人生CHANCEに復活した",
          kind: "rush",
        });
        return;
      }
      st.maxRush = Math.max(st.maxRush, rush.seriesSpins);
      st.history.push({
        age: st.age,
        text: `${stageName}終了。シリーズ獲得 ${Math.round(rush.totalReward / 10000)}万円（${rush.seriesSpins}スピン）`,
        kind: "rush",
      });
      pushAlbum(
        st,
        "rush",
        `${stageName}終了`,
        `${rush.seriesSpins}スピンで${Math.round(rush.totalReward / 10000)}万円を獲得した`,
      );
      st.rush = null;
      rushEvent = "end";
    };
    if (capped) endSeries();
    else if (rush.stage === "chance") {
      if (rng.chance(0.6)) promoteTo("rush", 5);
      else endSeries();
    } else if (rush.stage === "rush") {
      if (rng.chance(0.22)) promoteTo("super", 5);
      else if (rng.chance(0.5)) continueWith(5);
      else endSeries();
    } else if (rush.stage === "super") {
      if (rng.chance(0.18)) promoteTo("god", 5);
      else if (rng.chance(0.45)) continueWith(5);
      else endSeries();
    } else if (rush.stage === "god") {
      if (rng.chance(0.14)) promoteTo("awakening", 5);
      else if (rng.chance(0.4)) continueWith(5);
      else endSeries();
    } else {
      if (rng.chance(0.35)) continueWith(5);
      else endSeries();
    }
  }
  st.peakNetWorth = Math.max(st.peakNetWorth, netWorth(st.assets));
  st.rngState = rng.getState();
  if (st.gameOver && !st.rush) st.phase = "RESULT";
  return { state: st, rushEvent, stageName };
}

export function representativeJobName(s: GameState): string {
  if (s.repJobId) {
    const j = JOB_MAP.get(s.repJobId);
    if (j) return j.name;
  }
  return s.peakJobName;
}

export function eventEligible(s: GameState, e: LifeEvent): boolean {
  if (s.age < e.minAge || s.age > e.maxAge) return false;
  const cd = s.eventCooldowns[e.id];
  if (cd !== undefined && s.age - cd < e.cooldown) return false;
  const c = e.cond;
  if (!c) return true;
  if (
    c.married !== undefined &&
    (s.family.status === "married") !== c.married
  ) {
    if (c.married && s.family.status !== "married") return false;
    if (!c.married && s.family.status === "married") return false;
  }
  if (c.single && s.family.status !== "single") return false;
  if (c.hasChildren && s.family.children.length === 0) return false;
  if (c.minCash !== undefined && s.assets.cash < c.minCash) return false;
  if (c.minStat && s.stats[c.minStat[0]] < c.minStat[1]) return false;
  if (c.education && !c.education.includes(s.education)) return false;
  if (c.inDebt && netWorth(s.assets) >= 0) return false;
  if (c.employed && (s.jobId === "unemployed" || s.jobId === "retired"))
    return false;
  if (c.mode && s.mode?.id !== c.mode) return false;
  if (c.flag && !s.flags[c.flag]) return false;
  if (c.notFlag && s.flags[c.notFlag]) return false;
  if (c.jobId && s.jobId !== c.jobId) return false;
  if (c.jobCategory) {
    const j = JOB_MAP.get(s.jobId);
    if (!j || j.category !== c.jobCategory) return false;
  }
  return true;
}

export function drawEvent(s: GameState, rng: Rng): LifeEvent | null {
  const baseRate =
    s.mode?.id === "kakuhen" ? 0.68 : s.policy === "love" ? 0.62 : 0.5;
  if (!rng.chance(baseRate)) return null;
  const pool = EVENTS.filter((e) => eventEligible(s, e));
  if (pool.length === 0) return null;
  const total = pool.reduce((a, e) => a + e.weight, 0);
  let roll = rng.next() * total;
  for (const e of pool) {
    roll -= e.weight;
    if (roll <= 0) return e;
  }
  return pool[pool.length - 1];
}

export function applyEventChoice(
  prev: GameState,
  eventId: string,
  choiceIdx: number,
): { state: GameState; text: string; success: boolean | null } {
  const st = cloneState(prev);
  const ev = EVENTS.find((e) => e.id === eventId);
  if (!ev) return { state: st, text: "", success: null };
  const choice = ev.choices[Math.min(choiceIdx, ev.choices.length - 1)];
  const rng = new Rng(0);
  rng.setState(st.rngState);
  st.eventCooldowns[ev.id] = st.age;
  if (!st.seenEvents.includes(ev.id)) st.seenEvents.push(ev.id);
  let success: boolean | null = null;
  let eff = choice.success;
  let text = choice.success.text;
  const cost = choice.cost ?? 0;
  if (cost > 0) st.assets.cash -= cost;
  if (choice.successRate !== undefined) {
    const bonus =
      (st.stats.luck - 50) / 500 +
      (st.stats.intelligence - 50) / 800 +
      (st.mode?.id === "kakuhen" ? 0.15 : 0); // 人生確変: 好結果寄り補正
    success = rng.chance(
      Math.min(0.95, Math.max(0.05, choice.successRate + bonus)),
    );
    if (!success && choice.fail) {
      eff = choice.fail;
      text = choice.fail.text;
    }
  }
  if (eff.setFlag) st.flags[eff.setFlag] = true;
  if (eff.mode) enterMode(st, rng, eff.mode);
  if (eff.cash) st.assets.cash += eff.cash;
  if (eff.debt) st.assets.debt = Math.max(0, st.assets.debt + eff.debt);
  if (eff.stocksPct && st.assets.stocks > 0)
    st.assets.stocks = Math.max(
      0,
      Math.round(st.assets.stocks * (1 + eff.stocksPct)),
    );
  if (eff.salaryPct && st.assets.salary > 0)
    st.assets.salary = Math.round(st.assets.salary * (1 + eff.salaryPct));
  if (eff.stats) st.stats = applyStats(st.stats, eff.stats);
  if (eff.happiness)
    st.stats = applyStats(st.stats, { happiness: eff.happiness });

  // family special handling by category
  if (
    ev.category === "恋愛" &&
    success !== false &&
    st.family.status === "single" &&
    rng.chance(0.55)
  ) {
    st.family.status = "dating";
    st.family.partnerName = rng.pick(PARTNER_NAMES);
    st.family.partnerJob = rng.pick(PARTNER_JOBS);
    st.family.partnerIncome = rng.int(280, 520) * 10000;
    st.family.relation = 65;
    text += ` ${st.family.partnerName}さんと交際が始まった！`;
  }
  if (ev.category === "結婚" && success && st.family.status === "dating") {
    st.family.status = "married";
    st.family.marriages++;
    text += " 結婚した！新しい人生の章が始まる。";
    st.history.push({
      age: st.age,
      text: `${st.family.partnerName}さんと結婚`,
      kind: "family",
    });
  }
  if (ev.category === "子育て" && success && ev.title === "子どもの誕生") {
    st.family.children.push(0);
    st.history.push({ age: st.age, text: "子どもが誕生した", kind: "family" });
  }
  if (ev.category === "子育て" && ev.title === "孫の誕生" && success)
    st.flags.grandchild = true;
  if (ev.category === "離婚" && success === false) {
    // failed reconciliation may lead to divorce
    if (rng.chance(0.35) && st.family.status === "married") {
      st.family.status = "divorced";
      st.assets.cash = Math.round(st.assets.cash * 0.8);
      text += " 話し合いの末、離婚することになった。";
      st.history.push({ age: st.age, text: "離婚した", kind: "family" });
    }
  }
  if (ev.category === "ペット" && ev.title === "ペットとの出会い" && success) {
    st.family.pet = rng.pick(PETS);
    st.flags.pet = true;
  }
  st.history.push({ age: st.age, text: `${ev.title}：${text}`, kind: "event" });
  if (
    ev.rarity >= 3 ||
    ["結婚", "子育て", "離婚", "逆転", "連鎖", "確変"].includes(ev.category)
  )
    pushAlbum(st, "event", ev.title, text);
  st.lastEventText = text;
  st.pendingEventId = null;
  st.phase = st.gameOver ? "RESULT" : "IDLE";
  st.rngState = rng.getState();
  return { state: st, text, success };
}

export function buyProperty(
  prev: GameState,
  propertyId: string,
  useLoan: boolean,
): GameState {
  const def = PROPERTY_MAP.get(propertyId);
  if (!def || def.price === 0) return prev;
  const st = cloneState(prev);
  if (st.assets.propertyId && st.assets.propertyValue > 0) {
    st.assets.cash += st.assets.propertyValue;
  } // sell old
  st.assets.mortgage = 0;
  if (useLoan) {
    const down = Math.round(def.price * 0.2);
    st.assets.cash -= down;
    st.assets.mortgage = def.price - down;
  } else st.assets.cash -= def.price;
  st.assets.propertyId = def.id;
  st.assets.propertyValue = def.price;
  st.flags.boughtHouse = true;
  if (def.id === "castle") st.flags.castle = true;
  if (def.id === "island") st.flags.island = true;
  st.stats = applyStats(st.stats, { happiness: def.happiness });
  st.history.push({
    age: st.age,
    text: `${def.name}を${useLoan ? "ローンで" : "一括で"}購入`,
    kind: "asset",
  });
  pushAlbum(st, "asset", `${def.name}を購入`, `${def.name}を手に入れた`);
  return st;
}
export function sellProperty(prev: GameState): GameState {
  const st = cloneState(prev);
  if (st.assets.propertyValue > 0)
    st.assets.cash += st.assets.propertyValue - st.assets.mortgage;
  st.assets.propertyValue = 0;
  st.assets.mortgage = 0;
  st.assets.propertyId = "jikka";
  st.history.push({ age: st.age, text: "不動産を売却した", kind: "asset" });
  return st;
}
export function investStocks(prev: GameState, amount: number): GameState {
  const st = cloneState(prev);
  const amt = Math.min(amount, Math.max(0, st.assets.cash));
  st.assets.cash -= amt;
  st.assets.stocks += amt;
  st.investments += amt;
  return st;
}
export function sellStocks(prev: GameState, amount: number): GameState {
  const st = cloneState(prev);
  const amt = Math.min(amount, st.assets.stocks);
  st.assets.stocks -= amt;
  st.assets.cash += amt;
  return st;
}

// ---------- Scoring ----------
export interface ScoreResult {
  total: number;
  rank: string;
  breakdown: Record<string, number>;
  title: string;
  titleId: string;
  summary: string;
}
export function scoreGame(s: GameState): ScoreResult {
  const nw = Math.max(0, netWorth(s.assets));
  const assetScore = Math.min(
    25,
    (Math.log10(nw + 1) / Math.log10(10000000000)) * 25,
  ); // 100億で満点
  const careerScore = Math.min(20, (s.peakJobRank / 11) * 20);
  const happyScore = (s.stats.happiness / 100) * 20;
  const healthScore = (s.stats.health / 100) * 10;
  const relScore = ((s.stats.network + s.family.relation) / 200) * 10;
  const expScore = Math.min(
    10,
    (s.seenEvents.length / 40) * 6 + (s.seenJobs.length / 10) * 4,
  );
  let comeback = 0;
  if (s.bankruptcies > 0 && nw > 0) comeback = 3;
  if (s.minNetWorth < -10000000 && nw > 100000000) comeback = 5;
  else if (s.minNetWorth < 0 && nw > 50000000) comeback = Math.max(comeback, 4);
  const fam = FAMILY_MAP.get(s.familyEnvId);
  const diffBonus = fam ? (fam.difficulty - 1) * 4 : 0; // harder start, up to +1.2
  const total = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        assetScore +
          careerScore +
          happyScore +
          healthScore +
          relScore +
          expScore +
          comeback +
          diffBonus,
      ),
    ),
  );
  const rank =
    total >= 95
      ? "SSS"
      : total >= 90
        ? "SS"
        : total >= 80
          ? "S"
          : total >= 70
            ? "A"
            : total >= 60
              ? "B"
              : total >= 50
                ? "C"
                : total >= 40
                  ? "D"
                  : total >= 20
                    ? "E"
                    : "F";
  // title selection
  let titleId = "quiet-life";
  if (s.jobId === "god" || s.peakJobName === "神") titleId = "god-itself";
  else if (s.peakJobName === "内閣総理大臣") titleId = "legend-pm";
  else if (s.peakJobName === "医者" || s.peakJobName === "外科医")
    titleId = "medical-savior";
  else if (s.peakJobName === "魔王") titleId = "demon-lord";
  else if (s.peakJobName === "勇者") titleId = "hero-legend";
  else if (s.peakJobName === "宇宙開拓王" || s.peakJobName === "宇宙飛行士")
    titleId = "space-pioneer";
  else if (nw >= 10000000000) titleId = "world-rich";
  else if (s.bankruptcies > 0 && nw >= 100000000) titleId = "bankrupt-comeback";
  else if (s.maxDebt >= 50000000 && nw < 10000000) titleId = "debt-king";
  else if (nw >= 100000000) titleId = "oku-man";
  else if (s.jackpots >= 3) titleId = "jackpot-king";
  else if (s.family.children.length >= 2 && s.stats.happiness >= 65)
    titleId = "family-loved";
  else if (s.family.marriages === 0 && s.stats.happiness >= 70)
    titleId = "free-life";
  else if (s.jobId === "freeter" || s.jobTitle === "フリーター")
    titleId = "lifelong-freeter";
  else if (s.stats.luck >= 75) titleId = "luck-only";
  else if (s.peakJobRank >= 5) titleId = "steady-worker";
  else if (s.familyEnvId === "poor" && nw >= 50000000)
    titleId = "miracle-climber";
  const TITLES_LOCAL: Record<string, string> = {
    "god-itself": "現人神",
    "legend-pm": "伝説の総理大臣",
    "medical-savior": "医療界の救世主",
    "demon-lord": "魔界の覇者",
    "hero-legend": "伝説の勇者",
    "space-pioneer": "宇宙の開拓者",
    "world-rich": "世界的大富豪",
    "bankrupt-comeback": "破産からの大逆転",
    "debt-king": "借金王",
    "oku-man": "億万長者",
    "jackpot-king": "JACKPOTキング",
    "family-loved": "家族に愛された人生",
    "free-life": "自由気ままな人生",
    "lifelong-freeter": "生涯フリーター",
    "luck-only": "運だけで生きた人",
    "steady-worker": "堅実な働き者",
    "miracle-climber": "奇跡の成り上がり",
    "quiet-life": "静かな人生",
  };
  const summary =
    `${s.name}の人生は、${s.peakJobName}として名を残し、純資産${Math.round(nw / 10000).toLocaleString()}万円で幕を閉じた。` +
    (s.bankruptcies > 0
      ? `破産${s.bankruptcies}回を経験しながらも最後まで歩み続けた。`
      : "大きな破綻なく歩み続けた。") +
    (s.family.marriages > 0
      ? `結婚${s.family.marriages}回、子ども${s.family.children.length}人。`
      : "独身を貫いた人生だった。") +
    `JACKPOT${s.jackpots}回、イベント${s.seenEvents.length}種を経験した波乱と幸福の62年間。`;
  return {
    total,
    rank,
    titleId,
    title: TITLES_LOCAL[titleId] ?? "静かな人生",
    summary,
    breakdown: {
      資産: Math.round(assetScore * 10) / 10,
      キャリア: Math.round(careerScore * 10) / 10,
      幸福度: Math.round(happyScore * 10) / 10,
      健康: Math.round(healthScore * 10) / 10,
      人間関係: Math.round(relScore * 10) / 10,
      人生経験: Math.round(expScore * 10) / 10,
      "逆転・挑戦": comeback,
    },
  };
}

export function checkAchievements(s: GameState): string[] {
  const got: string[] = [];
  const nw = netWorth(s.assets);
  const push = (cond: boolean, id: string) => {
    if (cond) got.push(id);
  };
  push(s.spins >= 1, "first-spin");
  push(s.spins >= 10, "spin-10");
  push(s.spins >= 30, "spin-30");
  push(s.age >= 80, "spin-62");
  push(s.peakNetWorth >= 100000000, "rich-1oku");
  push(s.peakNetWorth >= 1000000000, "rich-10oku");
  push(s.peakNetWorth >= 10000000000, "rich-100oku");
  push(s.maxDebt >= 100000000, "debt-1oku");
  push(s.bankruptcies >= 1, "bankrupt");
  push(s.bankruptcies >= 1 && nw >= 100000000, "comeback");
  push(s.jackpots >= 1, "jackpot-1");
  push(s.jackpots >= 3, "jackpot-3");
  push(s.superJackpots >= 1, "super-jackpot");
  push(s.kakuhenEntries >= 1, "kakuhen-1");
  push(s.kakuhenEntries >= 3, "kakuhen-3");
  push(s.kakuhenTurns >= 20, "kakuhen-20");
  push(s.maxRush >= 1, "rush-1");
  push(s.family.marriages >= 1, "marry-1");
  push(s.family.marriages >= 2, "marry-2");
  push(s.flags.grandchild === true, "grandkids");
  push(s.flags.boughtHouse === true, "house");
  push(s.flags.castle === true, "castle");
  push(s.flags.island === true, "island");
  push(s.seenJobs.includes("doctor"), "doctor");
  push(s.seenJobs.includes("pm"), "pm");
  push(s.seenJobs.includes("ceo"), "ceo");
  push(s.seenJobs.includes("astronaut"), "astronaut");
  push(s.seenJobs.includes("god"), "god");
  push(s.seenJobs.includes("hero"), "hero");
  push(s.seenJobs.includes("demon-king"), "demon");
  push(s.seenJobs.includes("founder"), "founder");
  push(s.seenJobs.includes("legend-investor"), "investor-life");
  push(s.seenJobs.length >= 5, "jobs-5");
  push(s.seenJobs.length >= 10, "jobs-10");
  push(s.seenEvents.length >= 20, "events-20");
  push(s.seenEvents.length >= 40, "events-40");
  push(s.totalWins >= 20, "win-20");
  push(s.assets.lifetimeIncome >= 10000000000, "income-100oku");
  push(s.age >= 80 && s.stats.health >= 70, "healthy-80");
  push(s.flags.revival777 === true, "luck-777");
  push(s.flags.pet === true, "pet");
  push(s.flags.modeGod === true, "mode-god");
  push(s.flags.modeBottom === true, "mode-bottom");
  push(s.flags.bubble === true, "bubble");
  push(s.family.marriages === 0 && s.age >= 80, "single-life");
  const sc = s.gameOver ? scoreGame(s) : null;
  if (sc) {
    push(sc.rank === "SSS", "sss");
    push(sc.rank === "F", "f-rank");
  }
  // children-born tracked via history
  const born = s.history.filter((h) => h.text.includes("子どもが誕生")).length;
  push(born >= 1, "kids-1");
  push(born >= 3, "kids-3");
  // Generic evaluation of data-driven achievement checks (meta.ts):
  // patterns "jobsSeen.<id>", "flags.<name>", "<metric>>=<n>".
  const metrics: Record<string, number> = {
    spins: s.spins,
    age: s.age,
    peakNetWorth: s.peakNetWorth,
    maxDebt: s.maxDebt,
    bankruptcies: s.bankruptcies,
    jackpots: s.jackpots,
    superJackpots: s.superJackpots,
    kakuhenEntries: s.kakuhenEntries,
    kakuhenTurns: s.kakuhenTurns,
    marriages: s.family.marriages,
    childrenBorn: born,
    children: s.family.children.length,
    eventsSeen: s.seenEvents.length,
    jobKinds: s.seenJobs.length,
    totalWins: s.totalWins,
    lifetimeIncome: s.assets.lifetimeIncome,
    albumEntries: s.album.length,
    maxRush: s.maxRush,
    rushSeries: s.rushSeries,
    bonusSpins: s.bonusSpinsTotal,
  };
  for (const a of ACHIEVEMENTS) {
    const c = a.check;
    if (c.startsWith("jobsSeen."))
      push(s.seenJobs.includes(c.slice("jobsSeen.".length)), a.id);
    else if (c.startsWith("flags."))
      push(s.flags[c.slice("flags.".length)] === true, a.id);
    else {
      const m = c.match(/^([a-zA-Z]+)>=(\d+)$/);
      if (m && metrics[m[1]] !== undefined)
        push(metrics[m[1]] >= Number(m[2]), a.id);
    }
  }
  return Array.from(new Set(got));
}
export { TALENT_MAP, JOBS };
