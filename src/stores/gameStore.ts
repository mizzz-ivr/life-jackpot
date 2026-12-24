import { create } from "zustand";
import type { GameState, Policy, Education } from "@/game/types";
import {
  createGame,
  chooseEducation,
  commitSpin,
  commitBonusSpin,
  applySpin,
  applyBonusSpin,
  applyEventChoice,
  takeJob,
  buyProperty,
  sellProperty,
  investStocks,
  sellStocks,
  scoreGame,
  checkAchievements,
} from "@/game/engine";
import { autoStopReasons } from "@/game/auto";
import { sceneForJob } from "@/lib/scenes";
import { createDailyGame, jstDateString } from "@/game/daily";
import { makeSeed } from "@/game/rng";
import {
  loadGame,
  saveGame,
  loadMeta,
  saveMeta,
  loadSettings,
  saveSettings,
  type MetaData,
  type Settings,
} from "@/lib/storage";
import { EVENT_MAP } from "@/data/events";
import type { LifeEvent } from "@/game/types";

export type Screen =
  | "title"
  | "creation"
  | "game"
  | "result"
  | "collections"
  | "ranking"
  | "settings"
  | "howto";
export type Sheet = "person" | "job" | "family" | "assets" | "history" | null;

export interface Celebration {
  kind:
    | "kakuhen"
    | "mode"
    | "jackpot"
    | "super"
    | "marriage"
    | "bankrupt"
    | "promotion"
    | "modeEnd"
    | "scene";
  title: string;
  sub: string;
  /** EffectDirector pattern id (src/lib/effects.ts). */
  pattern?: string;
  /** Special scene id (src/lib/scenes.ts). */
  scene?: string;
}

interface Store {
  screen: Screen;
  game: GameState | null;
  meta: MetaData;
  settings: Settings;
  spinning: boolean;
  autoSpin: boolean;
  autoLeft: number;
  celebration: Celebration | null;
  lastEvent: LifeEvent | null;
  lastEventResult: string;
  sheet: Sheet;
  toast: string;
  finishedRecorded: boolean;
  setScreen: (s: Screen) => void;
  setSheet: (s: Sheet) => void;
  newGame: (name: string, avatar: number, seed?: string) => void;
  startDaily: (name: string, avatar: number, official: boolean) => void;
  setRepJob: (id: string | null) => void;
  chooseEdu: (e: Education, loan: boolean) => void;
  setPolicy: (p: Policy) => void;
  spin: () => void;
  setAutoSpin: (v: boolean) => void;
  dismissCelebration: () => void;
  finishSpinAnimation: () => void;
  chooseEvent: (idx: number) => void;
  dismissEvent: () => void;
  takeJob: (id: string) => void;
  buyProperty: (id: string, loan: boolean) => void;
  sellProperty: () => void;
  invest: (amt: number) => void;
  sellStocks: (amt: number) => void;
  continueGame: () => boolean;
  resetAll: () => void;
  updateSettings: (s: Partial<Settings>) => void;
  setToast: (t: string) => void;
  recordFinish: () => void;
}

function persist(game: GameState | null) {
  saveGame(game);
}

export const useStore = create<Store>((set, get) => ({
  screen: "title",
  game: typeof window !== "undefined" ? loadGame() : null,
  meta:
    typeof window !== "undefined"
      ? loadMeta()
      : {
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
        },
  settings:
    typeof window !== "undefined"
      ? loadSettings()
      : {
          bgmVolume: 0.5,
          seVolume: 0.8,
          muted: false,
          speed: 1 as const,
          simpleFx: false,
          autoStopOnMode: true,
          autoCount: 0,
          autoStopMajor: true,
          autoStopJackpot: true,
          vibration: true,
        },
  spinning: false,
  autoLeft: 0,
  autoSpin: false,
  celebration: null,
  lastEvent: null,
  lastEventResult: "",
  sheet: null,
  toast: "",
  finishedRecorded: false,
  setScreen: (s) => set({ screen: s }),
  setSheet: (s) => set({ sheet: s }),
  setToast: (t) => set({ toast: t }),
  newGame: (name, avatar, seed) => {
    const g = createGame(name, avatar, seed ?? makeSeed());
    const meta = {
      ...get().meta,
      plays: get().meta.plays + 1,
      talentsSeen: Array.from(new Set([...get().meta.talentsSeen, g.talentId])),
    };
    saveMeta(meta);
    persist(g);
    set({
      game: g,
      meta,
      screen: "creation",
      finishedRecorded: false,
      lastEvent: null,
      autoSpin: false,
      celebration: null,
    });
  },
  startDaily: (name, avatar, official) => {
    const g = createDailyGame(
      name || "プレイヤー",
      avatar,
      jstDateString(),
      official,
    );
    const meta = {
      ...get().meta,
      plays: get().meta.plays + 1,
      talentsSeen: Array.from(new Set([...get().meta.talentsSeen, g.talentId])),
    };
    saveMeta(meta);
    persist(g);
    set({
      game: g,
      meta,
      screen: "creation",
      finishedRecorded: false,
      lastEvent: null,
      autoSpin: false,
      autoLeft: 0,
      celebration: null,
    });
  },
  setRepJob: (id) => {
    const g = get().game;
    if (!g) return;
    const ng = { ...g, repJobId: id };
    persist(ng);
    set({ game: ng });
  },
  chooseEdu: (e, loan) => {
    const g = get().game;
    if (!g) return;
    const ng = chooseEducation(g, e, loan);
    persist(ng);
    set({ game: ng, screen: "game" });
  },
  setPolicy: (p) => {
    const g = get().game;
    if (!g) return;
    const ng = { ...g, policy: p };
    persist(ng);
    set({ game: ng });
  },
  spin: () => {
    const g = get().game;
    if (!g || get().spinning || g.pendingEventId) return;
    if (g.gameOver && !g.rush) return;
    set({ spinning: true });
    const committed = g.rush ? commitBonusSpin(g) : commitSpin(g);
    persist(committed.state);
    set({ game: committed.state });
  },
  setAutoSpin: (v) =>
    set({
      autoSpin: v,
      autoLeft: v
        ? get().settings.autoCount > 0
          ? get().settings.autoCount
          : Number.POSITIVE_INFINITY
        : 0,
    }),
  dismissCelebration: () => set({ celebration: null }),
  finishSpinAnimation: () => {
    const g = get().game;
    if (!g) {
      set({ spinning: false });
      return;
    }
    // --- bonus spin path (RUSH series): no age advance, no settlement ---
    if (g.pendingSpin?.bonus) {
      const { state, rushEvent, stageName } = applyBonusSpin(g);
      persist(state);
      let celebration: Celebration | null = null;
      if (rushEvent === "promote") {
        const stage = state.rush?.stage;
        celebration = {
          kind: "mode",
          title: `${stageName}へ昇格！`,
          sub: "RUSHが進化した",
          pattern:
            stage === "awakening"
              ? "awakening-enter"
              : stage === "god"
                ? "god-rush-enter"
                : stage === "super"
                  ? "super-rush-enter"
                  : "rush-promote",
          scene:
            stage === "god" || stage === "awakening" ? undefined : undefined,
        };
      } else if (rushEvent === "pullback")
        celebration = {
          kind: "mode",
          title: "引き戻し！",
          sub: "人生CHANCEに復活した",
          pattern: "pullback",
        };
      else if (rushEvent === "end")
        celebration = {
          kind: "modeEnd",
          title: `${stageName} 終了`,
          sub: "報酬は資産に反映された",
          pattern: "rush-end",
        };
      else if (g.pendingSpin?.outcome === "jackpot")
        celebration = {
          kind: "jackpot",
          title: "JACKPOT！",
          sub: g.pendingSpin.label,
          pattern: "jackpot",
        };
      else if (g.pendingSpin?.outcome === "super")
        celebration = {
          kind: "super",
          title: "SUPER JACKPOT！",
          sub: g.pendingSpin.label,
          pattern: "super-jackpot",
        };
      const done = state.gameOver && !state.rush;
      let autoSpin = get().autoSpin;
      let autoLeft = get().autoLeft;
      if (autoSpin) {
        autoLeft = autoLeft - 1;
        if (autoLeft <= 0 || done) autoSpin = false;
        if (
          celebration &&
          (rushEvent === "promote" || rushEvent === "pullback") &&
          get().settings.autoStopOnMode
        )
          autoSpin = false;
      }
      set({
        game: state,
        spinning: false,
        autoSpin,
        autoLeft,
        celebration,
        screen: done ? "result" : get().screen,
      });
      if (done) get().recordFinish();
      return;
    }
    const prevSpin = g.pendingSpin;
    const { state, event } = applySpin(g);
    persist(state);
    // --- celebration detection from state diff (presentation only) ---
    let celebration: Celebration | null = null;
    if (state.mode && (!g.mode || g.mode.id !== state.mode.id)) {
      celebration =
        state.mode.id === "kakuhen"
          ? {
              kind: "kakuhen",
              title: "人生確変 突入！",
              sub: `${state.mode.remaining}年間、幸運が味方し続ける`,
              pattern: "kakuhen-enter",
            }
          : {
              kind: "mode",
              title: `${state.mode.name} 突入！`,
              sub: `${state.mode.remaining}年間継続`,
              pattern: "mode-enter",
            };
    } else if (!state.mode && g.mode) {
      celebration = {
        kind: "modeEnd",
        title: `「${g.mode.name}」終了`,
        sub: "通常の時間に戻った",
        pattern: g.mode.id === "kakuhen" ? "kakuhen-end" : "mode-end",
      };
    } else if (prevSpin?.outcome === "super") {
      celebration = {
        kind: "super",
        title: "SUPER JACKPOT！",
        sub: prevSpin.label,
        pattern: "super-jackpot",
      };
    } else if (prevSpin?.outcome === "jackpot") {
      celebration = {
        kind: "jackpot",
        title: "JACKPOT！",
        sub: prevSpin.label,
        pattern: "jackpot",
      };
    } else if (!g.rush && state.rush) {
      celebration = {
        kind: "mode",
        title: "人生CHANCE 突入！",
        sub: "ボーナススピン3回でRUSHを狙え",
        pattern: "chance-enter",
      };
    } else if (state.bankruptcies > g.bankruptcies) {
      celebration = {
        kind: "bankrupt",
        title: "破産…",
        sub: "しかし人生はまだ終わらない",
        pattern: "bankruptcy",
        scene: "bankruptcy",
      };
    } else if (state.peakJobRank > g.peakJobRank && g.spins > 0) {
      celebration = {
        kind: "promotion",
        title: "キャリアアップ！",
        sub: state.peakJobName,
        pattern: "promotion",
        scene: sceneForJob(state.jobId) ?? undefined,
      };
    } else if (state.family.children.length > g.family.children.length) {
      celebration = {
        kind: "scene",
        title: "子どもが誕生した！",
        sub: "家族アルバムに新しいページが増えた",
        scene: "birth",
      };
    } else if (state.jobId === "retired" && g.jobId !== "retired") {
      celebration = {
        kind: "scene",
        title: "現役生活に幕",
        sub: "スライドショーで振り返る日々",
        scene: "retirement",
      };
    }
    // --- auto-spin stop conditions (detailed, 2.0) ---
    let autoSpin = get().autoSpin;
    let autoLeft = get().autoLeft;
    if (autoSpin) {
      autoLeft = autoLeft - 1;
      const reasons = autoStopReasons(g, state, {
        stopOnMajor: get().settings.autoStopMajor,
        stopOnJackpot: get().settings.autoStopJackpot,
        stopOnMode: get().settings.autoStopOnMode,
      });
      if (reasons.length > 0 || autoLeft <= 0) autoSpin = false;
    }
    set({
      game: state,
      spinning: false,
      autoSpin,
      autoLeft,
      celebration,
      lastEvent: event,
      lastEventResult: "",
      screen: state.gameOver ? "result" : get().screen,
    });
    if (state.gameOver) get().recordFinish();
  },
  chooseEvent: (idx) => {
    const g = get().game;
    const ev = get().lastEvent;
    if (!g || !ev) return;
    const r = applyEventChoice(g, ev.id, idx);
    persist(r.state);
    const celebration: Celebration | null =
      r.state.family.marriages > g.family.marriages
        ? {
            kind: "marriage",
            title: "ご結婚おめでとう！",
            sub: `${r.state.family.partnerName}さんと結婚した`,
          }
        : r.state.mode && (!g.mode || g.mode.id !== r.state.mode.id)
          ? r.state.mode.id === "kakuhen"
            ? {
                kind: "kakuhen",
                title: "人生確変 突入！",
                sub: `${r.state.mode.remaining}年間、幸運が味方し続ける`,
              }
            : {
                kind: "mode",
                title: `${r.state.mode.name} 突入！`,
                sub: `${r.state.mode.remaining}年間継続`,
              }
          : null;
    set({ game: r.state, lastEventResult: r.text, celebration });
    if (r.state.gameOver) {
      set({ screen: "result" });
      get().recordFinish();
    }
  },
  dismissEvent: () => set({ lastEvent: null, lastEventResult: "" }),
  takeJob: (id) => {
    const g = get().game;
    if (!g) return;
    const ng = takeJob(g, id);
    persist(ng);
    set({ game: ng });
  },
  buyProperty: (id, loan) => {
    const g = get().game;
    if (!g) return;
    const ng = buyProperty(g, id, loan);
    persist(ng);
    set({ game: ng });
  },
  sellProperty: () => {
    const g = get().game;
    if (!g) return;
    const ng = sellProperty(g);
    persist(ng);
    set({ game: ng });
  },
  invest: (amt) => {
    const g = get().game;
    if (!g) return;
    const ng = investStocks(g, amt);
    persist(ng);
    set({ game: ng });
  },
  sellStocks: (amt) => {
    const g = get().game;
    if (!g) return;
    const ng = sellStocks(g, amt);
    persist(ng);
    set({ game: ng });
  },
  continueGame: () => {
    const g = loadGame();
    if (g) {
      set({
        game: g,
        screen: g.gameOver
          ? "result"
          : g.phase === "INITIAL_EVENT"
            ? "creation"
            : "game",
      });
      return true;
    }
    return false;
  },
  resetAll: () => {
    saveGame(null);
    set({ game: null, screen: "title" });
  },
  updateSettings: (s) => {
    const ns = { ...get().settings, ...s };
    saveSettings(ns);
    set({ settings: ns });
  },
  recordFinish: () => {
    const g = get().game;
    if (!g || get().finishedRecorded) return;
    const sc = scoreGame(g);
    const ach = checkAchievements(g);
    const meta = get().meta;
    const dailyRecords = g.challengeId
      ? [
          {
            date: g.challengeId.replace("daily-", ""),
            score: sc.total,
            rank: sc.rank,
            official: g.flags.dailyOfficial === true,
          },
          ...meta.dailyRecords.filter(
            (r) =>
              !(
                r.date === g.challengeId!.replace("daily-", "") &&
                r.official === (g.flags.dailyOfficial === true)
              ),
          ),
        ].slice(0, 60)
      : meta.dailyRecords;
    const nm: MetaData = {
      ...meta,
      dailyRecords,
      totalJackpots: meta.totalJackpots + g.jackpots,
      totalIncome: meta.totalIncome + g.assets.lifetimeIncome,
      bestScore: Math.max(meta.bestScore, sc.total),
      bestRank: sc.total >= meta.bestScore ? sc.rank : meta.bestRank,
      achievements: Array.from(new Set([...meta.achievements, ...ach])),
      seenJobs: Array.from(new Set([...meta.seenJobs, ...g.seenJobs])),
      seenEvents: Array.from(new Set([...meta.seenEvents, ...g.seenEvents])),
      seenTitles: Array.from(new Set([...meta.seenTitles, sc.titleId])),
      history: [
        {
          date: new Date().toISOString().slice(0, 10),
          name: g.name,
          score: sc.total,
          rank: sc.rank,
          title: sc.title,
          job: g.peakJobName,
          netWorth:
            g.assets.cash +
            g.assets.stocks +
            g.assets.propertyValue -
            g.assets.debt -
            g.assets.mortgage,
          seed: g.seed,
        },
        ...meta.history,
      ].slice(0, 50),
    };
    saveMeta(nm);
    set({ meta: nm, finishedRecorded: true });
  },
}));
export { EVENT_MAP };
