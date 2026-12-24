import type { GameState } from "@/game/types";
import { scoreGame, representativeJobName } from "@/game/engine";
import { netWorth } from "@/game/types";
import { Rng, hashSeed } from "@/game/rng";

/** Permanent public URL. Only set in production deployments; temporary
 * preview URLs must never be baked into shared images. */
export function gameUrl(): string {
  return process.env.NEXT_PUBLIC_GAME_URL ?? "";
}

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
    `最高到達：${representativeJobName(s)}`,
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
// ---------- Result image (S1: full redesign, dense layout, rank themes) ----------
interface RankTheme {
  bg1: string;
  accent: string;
  accent2: string;
  glow: string;
}
const RANK_THEMES: Record<string, RankTheme> = {
  // 2.0 rank design system: each rank differs in palette AND decoration.
  SSS: {
    bg1: "#2A1650",
    accent: "#FFD166",
    accent2: "#FF5DF2",
    glow: "#FFD166",
  },
  SS: {
    bg1: "#1E2436",
    accent: "#E5E7EB",
    accent2: "#93C5FD",
    glow: "#E0F2FE",
  },
  S: { bg1: "#241A05", accent: "#FFD166", accent2: "#FF9F1C", glow: "#FFB703" },
  A: { bg1: "#1D0B38", accent: "#A970FF", accent2: "#FF5DF2", glow: "#A970FF" },
  B: { bg1: "#0A1B33", accent: "#5EA8FF", accent2: "#37E7FF", glow: "#5EA8FF" },
  C: { bg1: "#07251A", accent: "#39E58C", accent2: "#A3E635", glow: "#39E58C" },
  D: { bg1: "#161C26", accent: "#C0C8D4", accent2: "#94A3B8", glow: "#94A3B8" },
  E: { bg1: "#241207", accent: "#D08A4E", accent2: "#B45309", glow: "#D08A4E" },
  F: { bg1: "#101014", accent: "#9CA3AF", accent2: "#6B7280", glow: "#4B5563" },
};
function rr(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + "…").width > maxWidth)
    t = t.slice(0, -1);
  return t + "…";
}
function avatarEmoji(s: GameState, rank: string): string {
  const j = s.jobId;
  if (j === "doctor" || j === "surgeon" || j === "nurse") return "🩺";
  if (j === "pm" || j === "minister" || j === "diet") return "🏛️";
  if (j === "astronaut" || j === "space-king") return "🚀";
  if (j === "youtuber" || j === "streamer" || j === "vtuber") return "🎥";
  if (j === "god") return "✨";
  if (j === "hero") return "⚔️";
  if (j === "demon-king") return "😈";
  if (j === "ceo" || j === "founder" || j === "president") return "💼";
  if (rank === "SSS" || rank === "SS") return "👑";
  if (rank === "S") return "😎";
  if (rank === "A") return "😄";
  if (rank === "B" || rank === "C") return "🙂";
  if (rank === "D") return "😌";
  if (rank === "E") return "😴";
  return "🌱";
}
function drawDecor(
  ctx: CanvasRenderingContext2D,
  s: GameState,
  w: number,
  h: number,
  theme: RankTheme,
  rainbow: boolean,
): void {
  const rng = new Rng(hashSeed(s.seed + ":decor"));
  const palette = rainbow
    ? ["#FFD166", "#FF365D", "#37E7FF", "#A970FF", "#39E58C"]
    : [theme.accent, theme.accent2, "#FFFFFF"];
  // stars
  for (let i = 0; i < 46; i++) {
    const x = rng.next() * w;
    const y = rng.next() * h;
    const r = 1 + rng.next() * 2.2;
    ctx.globalAlpha = 0.25 + rng.next() * 0.5;
    ctx.fillStyle = palette[rng.int(0, palette.length - 1)];
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // confetti shards
  for (let i = 0; i < 26; i++) {
    const x = rng.next() * w;
    const y = rng.next() * h;
    const size = 5 + rng.next() * 7;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rng.next() * Math.PI);
    ctx.globalAlpha = 0.16 + rng.next() * 0.3;
    ctx.fillStyle = palette[rng.int(0, palette.length - 1)];
    ctx.fillRect(-size / 2, -size / 4, size, size / 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
function drawFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: RankTheme,
): void {
  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = 5;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.65;
  ctx.strokeRect(24, 24, w - 48, h - 48);
  ctx.globalAlpha = 1;
  // corner ornaments: L brackets + diamonds
  const L = 54;
  const off = 12;
  ctx.lineWidth = 9;
  ctx.strokeStyle = theme.accent;
  const corners: [number, number, number, number][] = [
    [off, off, 1, 1],
    [w - off, off, -1, 1],
    [off, h - off, 1, -1],
    [w - off, h - off, -1, -1],
  ];
  for (const [x, y, sx, sy] of corners) {
    ctx.beginPath();
    ctx.moveTo(x + sx * L, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + sy * L);
    ctx.stroke();
    ctx.save();
    ctx.translate(x + sx * 26, y + sy * 26);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = theme.accent2;
    ctx.fillRect(-6, -6, 12, 12);
    ctx.restore();
  }
}
function drawAvatarBadge(
  ctx: CanvasRenderingContext2D,
  s: GameState,
  rank: string,
  cx: number,
  cy: number,
  r: number,
  theme: RankTheme,
): void {
  ctx.save();
  ctx.shadowColor = theme.glow;
  ctx.shadowBlur = 24;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = "#101828";
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 5;
  ctx.strokeStyle = theme.accent;
  ctx.stroke();
  ctx.font = `${Math.round(r * 1.05)}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(avatarEmoji(s, rank), cx, cy + r * 0.06);
  ctx.restore();
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}
function drawGraph(
  ctx: CanvasRenderingContext2D,
  s: GameState,
  x: number,
  y: number,
  w: number,
  h: number,
  theme: RankTheme,
): void {
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 1;
  ctx.stroke();
  const snaps = s.snapshots;
  ctx.fillStyle = "#CBD5E1";
  ctx.font = "bold 19px sans-serif";
  ctx.fillText("資産推移", x + 16, y + 28);
  if (snaps.length < 2) return;
  const max = Math.max(...snaps.map((p) => p.netWorth), 1);
  const min = Math.min(...snaps.map((p) => p.netWorth), 0);
  const gx = x + 16;
  const gy = y + 40;
  const gw = w - 32;
  const gh = h - 66;
  const px = (i: number) => gx + (i / (snaps.length - 1)) * gw;
  const py = (v: number) => gy + gh - ((v - min) / (max - min || 1)) * gh;
  // area fill
  ctx.beginPath();
  ctx.moveTo(px(0), py(snaps[0].netWorth));
  snaps.forEach((p, i) => ctx.lineTo(px(i), py(p.netWorth)));
  ctx.lineTo(px(snaps.length - 1), gy + gh);
  ctx.lineTo(px(0), gy + gh);
  ctx.closePath();
  const ag = ctx.createLinearGradient(0, gy, 0, gy + gh);
  ag.addColorStop(0, theme.accent + "55");
  ag.addColorStop(1, theme.accent + "05");
  ctx.fillStyle = ag;
  ctx.fill();
  // line
  ctx.beginPath();
  snaps.forEach((p, i) =>
    i === 0
      ? ctx.moveTo(px(i), py(p.netWorth))
      : ctx.lineTo(px(i), py(p.netWorth)),
  );
  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "#94A3B8";
  ctx.font = "16px sans-serif";
  ctx.fillText("18歳", gx, y + h - 8);
  const endLabel = "80歳";
  ctx.fillText(endLabel, gx + gw - ctx.measureText(endLabel).width, y + h - 8);
  ctx.fillStyle = theme.accent2;
  ctx.font = "bold 17px sans-serif";
  const maxLabel = `最高 ${fmtYen(max)}`;
  ctx.fillText(maxLabel, gx + gw - ctx.measureText(maxLabel).width, y + 28);
}
function statCell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  value: string,
  theme: RankTheme,
): void {
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = "rgba(255,255,255,0.055)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = "#94A3B8";
  ctx.font = "17px sans-serif";
  ctx.fillText(label, x + 14, y + 24);
  ctx.fillStyle = "#F8FAFC";
  ctx.font = "bold 25px sans-serif";
  ctx.fillText(fitText(ctx, value, w - 26), x + 14, y + h - 13);
  ctx.fillStyle = theme.accent;
  ctx.fillRect(x + 14, y + 31, 26, 3);
}
/** Rank emblem: shape/decoration differs per rank (not just color). */
function drawRankEmblem(
  ctx: CanvasRenderingContext2D,
  rank: string,
  cx: number,
  cy: number,
  scale: number,
  theme: RankTheme,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  if (rank === "SSS") {
    // crown + wings + light particles
    ctx.fillStyle = "#FFD166";
    ctx.beginPath();
    ctx.moveTo(-34, 10);
    ctx.lineTo(-26, -16);
    ctx.lineTo(-12, 0);
    ctx.lineTo(0, -22);
    ctx.lineTo(12, 0);
    ctx.lineTo(26, -16);
    ctx.lineTo(34, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (const dx of [-52, 52]) {
      ctx.beginPath();
      ctx.ellipse(dx, 2, 16, 6, dx > 0 ? -0.5 : 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    const rng = new Rng(7);
    ctx.fillStyle = "#FFF7CC";
    for (let i = 0; i < 14; i++) {
      ctx.globalAlpha = 0.35 + rng.next() * 0.6;
      ctx.beginPath();
      ctx.arc(
        (rng.next() - 0.5) * 150,
        (rng.next() - 0.5) * 60,
        1.6 + rng.next() * 2.2,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (rank === "SS") {
    // platinum diamond
    ctx.fillStyle = "#E0F2FE";
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(22, 2);
    ctx.lineTo(0, 24);
    ctx.lineTo(-22, 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#93C5FD";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-22, 2);
    ctx.lineTo(22, 2);
    ctx.moveTo(0, -20);
    ctx.lineTo(-8, 2);
    ctx.lineTo(0, 24);
    ctx.moveTo(0, -20);
    ctx.lineTo(8, 2);
    ctx.lineTo(0, 24);
    ctx.stroke();
  } else if (rank === "S") {
    // gold star + coins
    ctx.fillStyle = "#FFD166";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 20 : 8.5;
      const a = (Math.PI / 5) * i - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#FFB703";
    for (const dx of [-34, 34]) {
      ctx.beginPath();
      ctx.arc(dx, 12, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (rank === "F") {
    // monochrome cracks
    ctx.strokeStyle = "rgba(156,163,175,0.8)";
    ctx.lineWidth = 2;
    const rng = new Rng(42);
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      let x = (rng.next() - 0.5) * 60;
      let y = -24;
      ctx.moveTo(x, y);
      for (let j = 0; j < 4; j++) {
        x += (rng.next() - 0.5) * 26;
        y += 13;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = theme.accent;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
export function drawResultImage(
  s: GameState,
  w = 1200,
  h = 630,
): HTMLCanvasElement {
  const sc = scoreGame(s);
  const theme = RANK_THEMES[sc.rank] ?? RANK_THEMES.C;
  const rainbow = sc.rank === "SSS";
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#070B16");
  grad.addColorStop(0.55, "#0D1330");
  grad.addColorStop(1, theme.bg1);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  drawDecor(ctx, s, w, h, theme, rainbow);
  drawFrame(ctx, w, h, theme);
  const portrait = h > w;

  const cells: [string, string][] = [
    ["純資産", fmtYen(netWorth(s.assets))],
    ["生涯収入", fmtYen(s.assets.lifetimeIncome)],
    ["代表職業", representativeJobName(s)],
    [
      "結婚 / 子ども",
      `${s.family.marriages}回 / ${s.family.children.length}人`,
    ],
    ["JACKPOT / SUPER", `${s.jackpots}回 / ${s.superJackpots}回`],
    ["破産 / 最大RUSH", `${s.bankruptcies}回 / ${s.maxRush}回継続`],
    ["人生確変", `${s.kakuhenEntries}回突入`],
    ["最高年収", fmtYen(s.maxSalary)],
  ];
  const url = gameUrl();
  const story = portrait && h >= 1600;

  if (!portrait) {
    // ===== landscape 1200x630 =====
    ctx.fillStyle = theme.accent;
    ctx.font = "900 40px Orbitron, sans-serif";
    ctx.fillText("LIFE JACKPOT", 52, 82);
    ctx.fillStyle = "#37E7FF";
    ctx.font = "19px sans-serif";
    ctx.fillText("人生大逆転 ― たった一回のスピンが、人生を変える。", 54, 112);
    ctx.textAlign = "right";
    ctx.fillStyle = "#94A3B8";
    ctx.font = "19px sans-serif";
    ctx.fillText(`シード：${s.seed}`, w - 52, 82);
    ctx.fillText("#LifeJackpot", w - 52, 112);
    ctx.textAlign = "left";
    // left: rank block
    ctx.save();
    ctx.shadowColor = theme.glow;
    ctx.shadowBlur = 42;
    ctx.fillStyle = theme.accent;
    ctx.font = `900 ${sc.rank.length >= 3 ? 118 : sc.rank.length === 2 ? 138 : 168}px sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(sc.rank, 180, 330);
    ctx.restore();
    ctx.textAlign = "center";
    ctx.fillStyle = "#F8FAFC";
    ctx.font = "bold 44px sans-serif";
    ctx.fillText(`${sc.total}点`, 185, 385);
    ctx.fillStyle = "#94A3B8";
    ctx.font = "18px sans-serif";
    ctx.fillText("人生評価", 185, 414);
    drawAvatarBadge(ctx, s, sc.rank, 185, 492, 52, theme);
    ctx.fillStyle = "#E2E8F0";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText(fitText(ctx, s.name, 210), 185, 580);
    ctx.textAlign = "left";
    // right: title banner
    const bx = 330;
    const bw = w - bx - 52;
    const bgrad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    bgrad.addColorStop(0, theme.accent);
    bgrad.addColorStop(1, theme.accent2);
    rr(ctx, bx, 132, bw, 62, 14);
    ctx.fillStyle = bgrad;
    ctx.fill();
    ctx.fillStyle = "#14100A";
    ctx.font = "900 34px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(fitText(ctx, `「${sc.title}」`, bw - 40), bx + bw / 2, 175);
    ctx.textAlign = "left";
    ctx.fillStyle = "#E2E8F0";
    ctx.font = "21px sans-serif";
    ctx.fillText(
      fitText(
        ctx,
        `${s.name} ／ 最終職業：${s.jobTitle} ／ 才能と環境で紡いだ62年間`,
        bw,
      ),
      bx,
      228,
    );
    // stats grid 2 x 3 (+1 wide row for kakuhen/events)
    const gap = 10;
    const cw = (bw - gap) / 2;
    const ch = 64;
    cells.slice(0, 6).forEach(([label, value], i) => {
      const cx = bx + (i % 2) * (cw + gap);
      const cy = 246 + Math.floor(i / 2) * (ch + gap);
      statCell(ctx, cx, cy, cw, ch, label, value, theme);
    });
    drawGraph(ctx, s, bx, 246 + 3 * (ch + gap) + 2, bw, 118, theme);
    if (sc.rank === "F") drawRankEmblem(ctx, sc.rank, 185, 448, 0.8, theme);
    else if (sc.rank === "SSS" || sc.rank === "SS" || sc.rank === "S")
      drawRankEmblem(ctx, sc.rank, 185, 148, 0.75, theme);
  } else if (story) {
    // ===== story 1080x1920: header 10% / rank+chara 35% / title+score 15%
    // / stats 20% / highlights 15% / footer 5% =====
    ctx.textAlign = "center";
    ctx.fillStyle = theme.accent;
    ctx.font = "900 64px Orbitron, sans-serif";
    ctx.fillText("LIFE JACKPOT", w / 2, 130);
    ctx.fillStyle = "#37E7FF";
    ctx.font = "26px sans-serif";
    ctx.fillText(
      "人生大逆転 ― たった一回のスピンが、人生を変える。",
      w / 2,
      178,
    );
    if (["SSS", "SS", "S", "F"].includes(sc.rank))
      drawRankEmblem(ctx, sc.rank, w / 2, 300, 1.6, theme);
    ctx.save();
    ctx.shadowColor = theme.glow;
    ctx.shadowBlur = 60;
    ctx.fillStyle = theme.accent;
    ctx.font = "900 300px sans-serif";
    ctx.fillText(sc.rank, w / 2, 620);
    ctx.restore();
    drawAvatarBadge(ctx, s, sc.rank, w / 2, 800, 84, theme);
    ctx.fillStyle = "#F8FAFC";
    ctx.font = "bold 62px sans-serif";
    ctx.fillText(`${sc.total}点`, w / 2, 950);
    const bw2 = w - 140;
    const bgrad2 = ctx.createLinearGradient(70, 0, 70 + bw2, 0);
    bgrad2.addColorStop(0, theme.accent);
    bgrad2.addColorStop(1, theme.accent2);
    rr(ctx, 70, 990, bw2, 96, 16);
    ctx.fillStyle = bgrad2;
    ctx.fill();
    ctx.fillStyle = "#14100A";
    ctx.font = "900 48px sans-serif";
    ctx.fillText(fitText(ctx, `「${sc.title}」`, bw2 - 48), w / 2, 1056);
    ctx.fillStyle = "#E2E8F0";
    ctx.font = "bold 32px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      fitText(ctx, `${s.name} ／ 最終職業：${s.jobTitle}`, w - 160),
      w / 2,
      1140,
    );
    ctx.textAlign = "left";
    const gap2 = 12;
    const cw2 = (w - 140 - gap2) / 2;
    const ch2 = 84;
    cells.forEach(([label, value], i) => {
      const cx = 70 + (i % 2) * (cw2 + gap2);
      const cy = 1180 + Math.floor(i / 2) * (ch2 + gap2);
      statCell(ctx, cx, cy, cw2, ch2, label, value, theme);
    });
    drawGraph(ctx, s, 70, 1180 + 4 * (ch2 + gap2) + 10, w - 140, 150, theme);
    ctx.fillStyle = "#E2E8F0";
    ctx.font = "bold 26px sans-serif";
    const highlights = (
      s.album.length
        ? [...s.album].sort((a, b) => b.age - a.age).slice(0, 3)
        : []
    ).map((a) => `${a.age}歳 ${a.title}`);
    const hl =
      highlights.length > 0
        ? highlights
        : s.history.slice(-3).map((h) => `${h.age}歳 ${h.text}`);
    hl.slice(0, 3).forEach((t, i) => {
      ctx.fillText(fitText(ctx, `★ ${t}`, w - 160), 80, 1770 + i * 42);
    });
    ctx.textAlign = "center";
    ctx.fillStyle = "#94A3B8";
    ctx.font = "22px sans-serif";
    ctx.fillText(
      url
        ? `シード：${s.seed}　#LifeJackpot　${url}`
        : `シード：${s.seed}　#LifeJackpot #人生大逆転`,
      w / 2,
      h - 48,
    );
    ctx.textAlign = "left";
  } else {
    // ===== portrait 1080x1350 =====
    ctx.textAlign = "center";
    ctx.fillStyle = theme.accent;
    ctx.font = "900 56px Orbitron, sans-serif";
    ctx.fillText("LIFE JACKPOT", w / 2, 108);
    ctx.fillStyle = "#37E7FF";
    ctx.font = "24px sans-serif";
    ctx.fillText(
      "人生大逆転 ― たった一回のスピンが、人生を変える。",
      w / 2,
      150,
    );
    ctx.save();
    ctx.shadowColor = theme.glow;
    ctx.shadowBlur = 55;
    ctx.fillStyle = theme.accent;
    ctx.font = "900 250px sans-serif";
    ctx.fillText(sc.rank, w / 2, 420);
    ctx.restore();
    if (["SSS", "SS", "S", "F"].includes(sc.rank))
      drawRankEmblem(ctx, sc.rank, w / 2, 226, 0.85, theme);
    ctx.fillStyle = "#F8FAFC";
    ctx.font = "bold 54px sans-serif";
    ctx.fillText(`${sc.total}点`, w / 2, 486);
    // title banner
    const bw = w - 140;
    const bgrad = ctx.createLinearGradient(70, 0, 70 + bw, 0);
    bgrad.addColorStop(0, theme.accent);
    bgrad.addColorStop(1, theme.accent2);
    rr(ctx, 70, 524, bw, 84, 16);
    ctx.fillStyle = bgrad;
    ctx.fill();
    ctx.fillStyle = "#14100A";
    ctx.font = "900 44px sans-serif";
    ctx.fillText(fitText(ctx, `「${sc.title}」`, bw - 48), w / 2, 580);
    drawAvatarBadge(ctx, s, sc.rank, w / 2, 712, 66, theme);
    ctx.fillStyle = "#E2E8F0";
    ctx.font = "bold 30px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      fitText(ctx, `${s.name} ／ 最終職業：${s.jobTitle}`, w - 160),
      w / 2,
      824,
    );
    ctx.textAlign = "left";
    // stats grid 2 x 4
    const gap = 10;
    const gx = 70;
    const cw = (w - 140 - gap) / 2;
    const ch = 70;
    cells.forEach(([label, value], i) => {
      const cx = gx + (i % 2) * (cw + gap);
      const cy = 856 + Math.floor(i / 2) * (ch + gap);
      statCell(ctx, cx, cy, cw, ch, label, value, theme);
    });
    drawGraph(ctx, s, 70, 856 + 4 * (ch + gap) + 8, w - 140, 108, theme);
    ctx.textAlign = "center";
    ctx.fillStyle = "#94A3B8";
    ctx.font = "21px sans-serif";
    ctx.fillText(
      url
        ? `シード：${s.seed}　#LifeJackpot　${url}`
        : `シード：${s.seed}　#LifeJackpot #人生大逆転`,
      w / 2,
      h - 42,
    );
    ctx.textAlign = "left";
  }
  return cv;
}
export async function downloadResultImage(
  s: GameState,
  w = 1200,
  h = 630,
): Promise<void> {
  // Wait for webfonts so text is not rendered in a fallback font.
  try {
    await document.fonts.ready;
  } catch {
    /* fonts API unavailable: proceed */
  }
  const cv = drawResultImage(s, w, h);
  const a = document.createElement("a");
  a.href = cv.toDataURL("image/png");
  a.download = `life-jackpot-${s.seed}-${w}x${h}.png`;
  a.click();
}

/** LIFE JACKPOT TIMES newspaper image (1080x1350). */
export function drawNewspaperImage(
  s: GameState,
  paper: {
    headline: string;
    sub: string;
    date: string;
    weather: string;
    articles: { age: number; title: string; body: string }[];
  },
): HTMLCanvasElement {
  const w = 1080;
  const h = 1350;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = "#F5EFE0";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#1F2937";
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, w - 48, h - 48);
  ctx.fillStyle = "#111827";
  ctx.textAlign = "center";
  ctx.font = "900 72px Georgia, serif";
  ctx.fillText("LIFE JACKPOT TIMES", w / 2, 118);
  ctx.font = "20px sans-serif";
  ctx.fillText(`${paper.date}　／　天気：${paper.weather}`, w / 2, 158);
  ctx.beginPath();
  ctx.moveTo(48, 178);
  ctx.lineTo(w - 48, 178);
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.font = "900 44px sans-serif";
  const hl = fitText(ctx, paper.headline, w - 110);
  ctx.fillText(hl, w / 2, 248);
  ctx.font = "22px sans-serif";
  ctx.fillStyle = "#374151";
  ctx.fillText(fitText(ctx, paper.sub, w - 120), w / 2, 292);
  ctx.textAlign = "left";
  let y = 350;
  for (const a of paper.articles.slice(0, 5)) {
    ctx.fillStyle = "#111827";
    ctx.font = "bold 30px sans-serif";
    ctx.fillText(fitText(ctx, `【${a.age}歳】${a.title}`, w - 130), 64, y);
    y += 40;
    ctx.fillStyle = "#4B5563";
    ctx.font = "21px sans-serif";
    // naive wrap by characters
    const body = a.body;
    const maxChars = 42;
    for (let i = 0; i < body.length && y < h - 120; i += maxChars) {
      ctx.fillText(body.slice(i, i + maxChars), 64, y);
      y += 30;
    }
    y += 34;
    if (y > h - 160) break;
  }
  ctx.textAlign = "center";
  ctx.fillStyle = "#6B7280";
  ctx.font = "19px sans-serif";
  ctx.fillText(
    "本紙の記事はすべて実際のプレイ記録から生成されています",
    w / 2,
    h - 52,
  );
  ctx.textAlign = "left";
  return cv;
}
export async function downloadNewspaperImage(
  s: GameState,
  paper: Parameters<typeof drawNewspaperImage>[1],
): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    /* proceed */
  }
  const cv = drawNewspaperImage(s, paper);
  const a = document.createElement("a");
  a.href = cv.toDataURL("image/png");
  a.download = `life-jackpot-times-${s.seed}.png`;
  a.click();
}
