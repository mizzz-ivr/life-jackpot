import { create } from "zustand";
import type { GameState, Policy, Education } from "@/game/types";
import {
  createGame,
  chooseEducation,
  commitSpin,
  applySpin,
  applyEventChoice,
  takeJob,
  buyProperty,
  sellProperty,
  investStocks,
  sellStocks,
  scoreGame,
  checkAchievements,
} from "@/game/engine";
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
  | "settings"
  | "howto";
export type Sheet = "person" | "job" | "family" | "assets" | "history" | null;

interface Store {
  screen: Screen;
  game: GameState | null;
  meta: MetaData;
  settings: Settings;
  spinning: boolean;
  lastEvent: LifeEvent | null;
  lastEventResult: string;
  sheet: Sheet;
  toast: string;
  finishedRecorded: boolean;
  setScreen: (s: Screen) => void;
  setSheet: (s: Sheet) => void;
  newGame: (name: string, avatar: number, seed?: string) => void;
  chooseEdu: (e: Education, loan: boolean) => void;
  setPolicy: (p: Policy) => void;
  spin: () => void;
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
        },
  spinning: false,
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
    });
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
    if (!g || get().spinning || g.gameOver || g.pendingEventId) return;
    set({ spinning: true });
    const committed = commitSpin(g);
    persist(committed.state);
    set({ game: committed.state });
  },
  finishSpinAnimation: () => {
    const g = get().game;
    if (!g) {
      set({ spinning: false });
      return;
    }
    const { state, event } = applySpin(g);
    persist(state);
    set({
      game: state,
      spinning: false,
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
    set({ game: r.state, lastEventResult: r.text });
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
    const nm: MetaData = {
      ...meta,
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
