// EffectDirector (2.0): reusable presentation plans.
// Game results are always decided by the engine first; a plan only describes
// how a *decided* result is presented. Plans never feed back into outcomes.
export type EffectSound =
  | "jackpot"
  | "bigWin"
  | "win"
  | "coin"
  | "kakuhen"
  | "rush"
  | "levelup"
  | "trouble"
  | "rareEvent"
  | "ultraEvent"
  | "modeEnd"
  | "heartbeat"
  | "none";

export interface EffectPlan {
  id: string;
  name: string;
  flash?: string;
  confetti?: { count: number; colors: string[] } | null;
  shake?: boolean;
  slowmo?: boolean;
  sound: EffectSound;
  duration: number; // ms at speed x1
}

const RAINBOW = ["#FFD166", "#FF365D", "#37E7FF", "#A970FF", "#39E58C"];
const GOLD = ["#FFD166", "#FF9F1C", "#FFF3B0"];
const P = (
  id: string,
  name: string,
  p: Partial<EffectPlan> & { sound: EffectSound },
): EffectPlan => ({ id, name, duration: 1900, confetti: null, ...p });

/** 36 independent presentation patterns (color-only variants are not counted). */
export const EFFECT_PATTERNS: Record<string, EffectPlan> = {
  "omen-glow": P("omen-glow", "前兆のざわつき", {
    sound: "heartbeat",
    flash: "rgba(169,112,255,0.25)",
    duration: 1200,
  }),
  "chance-enter": P("chance-enter", "人生CHANCE突入", {
    sound: "rush",
    confetti: { count: 90, colors: GOLD },
    duration: 1800,
  }),
  "rush-enter": P("rush-enter", "RUSH突入", {
    sound: "rush",
    confetti: { count: 120, colors: ["#FF365D", "#FFD166"] },
    duration: 2000,
  }),
  "rush-continue": P("rush-continue", "RUSH継続", {
    sound: "levelup",
    confetti: { count: 50, colors: GOLD },
    duration: 1300,
  }),
  "rush-promote": P("rush-promote", "RUSH昇格", {
    sound: "bigWin",
    confetti: { count: 150, colors: RAINBOW },
    flash: "rgba(255,209,102,0.3)",
    duration: 2200,
  }),
  "super-rush-enter": P("super-rush-enter", "超RUSH突入（金基調）", {
    sound: "bigWin",
    confetti: { count: 170, colors: GOLD },
    flash: "rgba(255,209,102,0.35)",
    duration: 2300,
  }),
  "god-rush-enter": P("god-rush-enter", "神域RUSH突入（虹基調）", {
    sound: "kakuhen",
    confetti: { count: 220, colors: RAINBOW },
    flash: "rgba(255,255,255,0.4)",
    duration: 2600,
  }),
  "awakening-enter": P("awakening-enter", "人生完全覚醒", {
    sound: "kakuhen",
    confetti: { count: 260, colors: RAINBOW },
    flash: "rgba(255,255,255,0.5)",
    shake: true,
    duration: 3000,
  }),
  "rush-end": P("rush-end", "RUSH終了・報酬集計", {
    sound: "modeEnd",
    duration: 1500,
  }),
  pullback: P("pullback", "引き戻し復活", {
    sound: "rush",
    confetti: { count: 110, colors: ["#37E7FF", "#FFD166"] },
    flash: "rgba(55,231,255,0.3)",
    duration: 2100,
  }),
  "kakuhen-enter": P("kakuhen-enter", "人生確変突入", {
    sound: "kakuhen",
    confetti: { count: 220, colors: RAINBOW },
    flash: "rgba(255,255,255,0.35)",
    duration: 2400,
  }),
  "kakuhen-end": P("kakuhen-end", "確変終了", {
    sound: "modeEnd",
    duration: 1400,
  }),
  "mode-enter": P("mode-enter", "特殊モード突入", {
    sound: "rush",
    confetti: { count: 110, colors: ["#A970FF", "#FFD166"] },
    duration: 1900,
  }),
  "mode-end": P("mode-end", "特殊モード終了", {
    sound: "modeEnd",
    duration: 1300,
  }),
  jackpot: P("jackpot", "JACKPOT", {
    sound: "jackpot",
    confetti: { count: 180, colors: GOLD },
    flash: "rgba(255,209,102,0.3)",
    duration: 2200,
  }),
  "super-jackpot": P("super-jackpot", "SUPER JACKPOT", {
    sound: "jackpot",
    confetti: { count: 240, colors: RAINBOW },
    flash: "rgba(255,255,255,0.45)",
    shake: true,
    duration: 2600,
  }),
  "long-freeze": P("long-freeze", "ロングフリーズ", {
    sound: "heartbeat",
    flash: "rgba(255,255,255,0.6)",
    slowmo: true,
    duration: 2400,
  }),
  "rainbow-guarantee": P("rainbow-guarantee", "虹演出（大当たり保証）", {
    sound: "kakuhen",
    confetti: { count: 200, colors: RAINBOW },
    duration: 2400,
  }),
  "cutin-gold": P("cutin-gold", "金カットイン", {
    sound: "bigWin",
    flash: "rgba(255,209,102,0.4)",
    duration: 1600,
  }),
  warning: P("warning", "警告演出", {
    sound: "trouble",
    flash: "rgba(255,54,93,0.35)",
    shake: true,
    duration: 1400,
  }),
  shutter: P("shutter", "シャッター演出", {
    sound: "none",
    flash: "rgba(0,0,0,0.7)",
    duration: 1100,
  }),
  lightning: P("lightning", "稲妻", {
    sound: "bigWin",
    flash: "rgba(191,219,254,0.55)",
    duration: 1300,
  }),
  flame: P("flame", "炎演出", {
    sound: "rush",
    flash: "rgba(255,122,26,0.3)",
    confetti: { count: 60, colors: ["#FF7A1A", "#FF365D", "#FFD166"] },
    duration: 1700,
  }),
  crack: P("crack", "画面割れ", {
    sound: "trouble",
    shake: true,
    flash: "rgba(255,255,255,0.25)",
    duration: 1600,
  }),
  blackout: P("blackout", "ブラックアウト＋無音", {
    sound: "none",
    flash: "rgba(0,0,0,0.9)",
    duration: 1500,
  }),
  puchun: P("puchun", "プチュン（静止）", {
    sound: "none",
    flash: "rgba(0,0,0,0.55)",
    slowmo: true,
    duration: 1300,
  }),
  revival: P("revival", "復活演出", {
    sound: "levelup",
    confetti: { count: 100, colors: ["#39E58C", "#FFD166"] },
    flash: "rgba(57,229,140,0.3)",
    duration: 2000,
  }),
  redraw: P("redraw", "再抽選演出", {
    sound: "rush",
    flash: "rgba(55,231,255,0.25)",
    duration: 1500,
  }),
  "limit-break": P("limit-break", "限界突破", {
    sound: "bigWin",
    confetti: { count: 160, colors: RAINBOW },
    shake: true,
    duration: 2200,
  }),
  "god-descend": P("god-descend", "神降臨", {
    sound: "kakuhen",
    confetti: { count: 200, colors: ["#FFFFFF", "#FFD166", "#A970FF"] },
    flash: "rgba(255,255,255,0.6)",
    slowmo: true,
    duration: 2800,
  }),
  "time-leap": P("time-leap", "タイムリープ", {
    sound: "rush",
    flash: "rgba(169,112,255,0.4)",
    duration: 1800,
  }),
  marriage: P("marriage", "結婚セレモニー", {
    sound: "levelup",
    confetti: { count: 150, colors: ["#FF6B9D", "#FFFFFF", "#FFD166"] },
    duration: 2300,
  }),
  birth: P("birth", "誕生", {
    sound: "levelup",
    confetti: { count: 90, colors: ["#FFD6E8", "#FFFFFF", "#A5F3FC"] },
    duration: 2000,
  }),
  bankruptcy: P("bankruptcy", "破産・資産崩壊", {
    sound: "trouble",
    shake: true,
    flash: "rgba(255,54,93,0.3)",
    duration: 2000,
  }),
  promotion: P("promotion", "昇進・辞令", {
    sound: "levelup",
    confetti: { count: 70, colors: ["#37E7FF", "#FFD166"] },
    duration: 1700,
  }),
  graduation: P("graduation", "合格発表", {
    sound: "levelup",
    confetti: { count: 90, colors: ["#FFD166", "#FF6B9D"] },
    duration: 2000,
  }),
  "premium-ending": P("premium-ending", "プレミアムエンディング", {
    sound: "kakuhen",
    confetti: { count: 260, colors: RAINBOW },
    flash: "rgba(255,255,255,0.4)",
    duration: 3200,
  }),
  reach: P("reach", "リーチ", { sound: "rareEvent", duration: 1200 }),
  trouble: P("trouble", "トラブル", {
    sound: "trouble",
    shake: true,
    duration: 1200,
  }),
  "big-win": P("big-win", "大勝利", {
    sound: "bigWin",
    confetti: { count: 120, colors: GOLD },
    duration: 1800,
  }),
  win: P("win", "勝利", { sound: "win", duration: 900 }),
};

export function getEffectPlan(id: string | undefined): EffectPlan | null {
  if (!id) return null;
  return EFFECT_PATTERNS[id] ?? null;
}
export const EFFECT_PATTERN_COUNT = Object.keys(EFFECT_PATTERNS).length;
