// Life-event special scenes (2.0): 21 dedicated presentations.
// Each scene is a distinct visual composition (not a text modal).
export interface SceneDef {
  id: string;
  title: string;
  failTitle?: string;
  art: string;
  failArt?: string;
  grad: string; // tailwind gradient classes for the backdrop
  plan: string; // EffectDirector pattern id
}
const S = (
  id: string,
  title: string,
  art: string,
  grad: string,
  plan: string,
  extra?: Partial<SceneDef>,
): SceneDef => ({ id, title, art, grad, plan, ...extra });

export const SCENES: Record<string, SceneDef> = {
  "exam-pass": S(
    "exam-pass",
    "合格発表",
    "🎓",
    "from-rose-950 via-pink-900 to-slate-900",
    "graduation",
    { failTitle: "不合格通知", failArt: "🌧️" },
  ),
  qualification: S(
    "qualification",
    "結果の封筒",
    "✉️",
    "from-amber-950 via-yellow-900 to-slate-900",
    "graduation",
    { failTitle: "封筒の中身は…", failArt: "✉️" },
  ),
  "job-offer": S(
    "job-offer",
    "採用通知",
    "📩",
    "from-sky-950 via-blue-900 to-slate-900",
    "promotion",
  ),
  "promotion-doc": S(
    "promotion-doc",
    "辞令交付",
    "📜",
    "from-cyan-950 via-teal-900 to-slate-900",
    "promotion",
  ),
  doctor: S(
    "doctor",
    "医師免許",
    "🩺",
    "from-cyan-950 via-teal-800 to-slate-900",
    "graduation",
  ),
  politician: S(
    "politician",
    "開票速報",
    "🗳️",
    "from-slate-800 via-blue-950 to-slate-900",
    "cutin-gold",
  ),
  "prime-minister": S(
    "prime-minister",
    "首相就任式",
    "🏛️",
    "from-indigo-950 via-purple-900 to-slate-900",
    "god-descend",
  ),
  startup: S(
    "startup",
    "会社設立",
    "🏢",
    "from-orange-950 via-amber-900 to-slate-900",
    "big-win",
  ),
  ipo: S(
    "ipo",
    "上場の鐘",
    "🔔",
    "from-yellow-950 via-amber-800 to-slate-900",
    "cutin-gold",
  ),
  marriage: S(
    "marriage",
    "結婚式",
    "💍",
    "from-pink-950 via-rose-900 to-slate-900",
    "marriage",
  ),
  birth: S(
    "birth",
    "家族アルバムに新しい1ページ",
    "👶",
    "from-rose-950 via-pink-800 to-slate-900",
    "birth",
  ),
  myhome: S(
    "myhome",
    "鍵の引き渡し",
    "🔑",
    "from-amber-950 via-orange-900 to-slate-900",
    "big-win",
  ),
  car: S(
    "car",
    "愛車のベールアップ",
    "🚗",
    "from-slate-800 via-zinc-800 to-black",
    "cutin-gold",
  ),
  lottery: S(
    "lottery",
    "当選番号の発表",
    "🎟️",
    "from-violet-950 via-purple-900 to-slate-900",
    "rainbow-guarantee",
    { failTitle: "当選番号の発表", failArt: "🎟️" },
  ),
  "invest-success": S(
    "invest-success",
    "チャート急上昇",
    "📈",
    "from-emerald-950 via-green-900 to-slate-900",
    "big-win",
    { failTitle: "チャート急落", failArt: "📉" },
  ),
  layoff: S(
    "layoff",
    "突然の知らせ",
    "📰",
    "from-zinc-900 via-neutral-800 to-black",
    "warning",
  ),
  "company-fail": S(
    "company-fail",
    "ニュース速報",
    "📺",
    "from-red-950 via-rose-900 to-black",
    "warning",
  ),
  bankruptcy: S(
    "bankruptcy",
    "資産崩壊――そして再起へ",
    "💸",
    "from-red-950 via-zinc-900 to-black",
    "bankruptcy",
  ),
  billionaire: S(
    "billionaire",
    "長者番付ランクイン",
    "👑",
    "from-yellow-950 via-amber-800 to-slate-900",
    "god-descend",
  ),
  retirement: S(
    "retirement",
    "現役生活スライドショー",
    "🎞️",
    "from-stone-900 via-amber-950 to-black",
    "mode-end",
  ),
  ending: S(
    "ending",
    "人生アルバム",
    "📖",
    "from-indigo-950 via-slate-900 to-black",
    "premium-ending",
  ),
};
export const SCENE_COUNT = Object.keys(SCENES).length;
export function sceneForJob(jobId: string): string | null {
  if (jobId === "doctor" || jobId === "surgeon" || jobId === "chief-doctor")
    return "doctor";
  if (jobId === "pm") return "prime-minister";
  if (
    jobId === "diet" ||
    jobId === "minister" ||
    jobId === "councilor" ||
    jobId === "mayor"
  )
    return "politician";
  if (
    jobId === "founder" ||
    jobId === "ceo" ||
    jobId === "unicorn-founder" ||
    jobId === "global-ceo"
  )
    return "startup";
  if (jobId === "retired") return "retirement";
  return null;
}
