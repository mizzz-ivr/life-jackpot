import type { GameState } from "@/game/types";
import { scoreGame } from "@/game/engine";
import { netWorth } from "@/game/types";

export function fmtYen(v: number): string {
  const neg = v < 0;
  const a = Math.abs(Math.round(v));
  if (a >= 100000000) {
    const oku = Math.floor(a / 100000000);
    const man = Math.floor((a % 100000000) / 10000);
    return `${neg ? "-" : ""}${oku.toLocaleString()}億${man > 0 ? `${man.toLocaleString()}万` : ""}円`;
  }
  return `${neg ? "-" : ""}${Math.floor(a / 10000).toLocaleString()}万円`;
}
export function shareText(s: GameState): string {
  const sc = scoreGame(s);
  return [
    "【LIFE JACKPOT】",
    "",
    `${s.name}の人生（18歳→80歳）`,
    "",
    `最終職業：${s.jobTitle}`,
    `最高到達：${s.peakJobName}`,
    `純資産：${fmtYen(netWorth(s.assets))}`,
    `生涯収入：${fmtYen(s.assets.lifetimeIncome)}`,
    `結婚：${s.family.marriages}回`,
    `子ども：${s.family.children.length}人`,
    `破産：${s.bankruptcies}回`,
    `JACKPOT：${s.jackpots}回`,
    `人生評価：${sc.rank}（${sc.total}点）`,
    "",
    `「${sc.title}」`,
    "",
    "あなたはどんな人生を歩む？",
    "#LifeJackpot #人生大逆転",
  ].join("\n");
}
export function xShareUrl(s: GameState, baseUrl: string): string {
  return `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText(s))}&url=${encodeURIComponent(baseUrl + "?seed=" + s.seed)}`;
}
export function drawResultImage(
  s: GameState,
  w = 1200,
  h = 630,
): HTMLCanvasElement {
  const sc = scoreGame(s);
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#090D1A");
  grad.addColorStop(1, "#1B1440");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#FFD166";
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.fillStyle = "#FFD166";
  ctx.font = "bold 54px sans-serif";
  ctx.fillText("LIFE JACKPOT", 60, 100);
  ctx.fillStyle = "#37E7FF";
  ctx.font = "26px sans-serif";
  ctx.fillText("人生大逆転 ― たった一回のスピンが、人生を変える。", 60, 145);
  ctx.fillStyle = "#F8FAFC";
  ctx.font = "bold 110px sans-serif";
  ctx.fillText(sc.rank, 60, 290);
  ctx.font = "34px sans-serif";
  ctx.fillText(`${sc.total}点`, 260, 285);
  ctx.font = "bold 44px sans-serif";
  ctx.fillStyle = "#FFD166";
  ctx.fillText(`「${sc.title}」`, 60, 360);
  ctx.fillStyle = "#F8FAFC";
  ctx.font = "30px sans-serif";
  const lines = [
    `${s.name} ／ 最終職業：${s.jobTitle}`,
    `純資産：${fmtYen(netWorth(s.assets))}　生涯収入：${fmtYen(s.assets.lifetimeIncome)}`,
    `結婚${s.family.marriages}回・子ども${s.family.children.length}人・破産${s.bankruptcies}回・JACKPOT${s.jackpots}回`,
    `シード：${s.seed}`,
  ];
  lines.forEach((l, i) => ctx.fillText(l, 60, 430 + i * 48));
  return cv;
}
export function downloadResultImage(s: GameState, w = 1200, h = 630): void {
  const cv = drawResultImage(s, w, h);
  const a = document.createElement("a");
  a.href = cv.toDataURL("image/png");
  a.download = `life-jackpot-${s.seed}.png`;
  a.click();
}
