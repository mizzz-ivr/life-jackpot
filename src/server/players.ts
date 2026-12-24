// Player naming (no-login design): auto-generated display names from a pool,
// free rename within strict limits. Names are data, never markup: the UI must
// render them as text (React does), and validation strips anything dangerous.
const NAME_POOL = [
  "伝説の無職",
  "未来の石油王",
  "見習い社長",
  "明日の総理大臣",
  "名もなき挑戦者",
  "人生初心者",
  "逆転の天才",
  "億万長者候補",
  "スロットの申し子",
  "波乱の旅人",
  "再起の達人",
  "夢追い投資家",
  "成り上がり志望",
  "幸運の放浪者",
  "どん底サバイバー",
  "未来の起業家",
];

export function generatePlayerName(seedNumber: number): string {
  const base = NAME_POOL[Math.abs(seedNumber) % NAME_POOL.length];
  const num = 1000 + (Math.abs(seedNumber * 7919) % 9000);
  return `${base}${num}`;
}

/** Short public discriminator shown next to names on leaderboards. */
export function nameTag(publicId: string): string {
  let h = 0;
  for (let i = 0; i < publicId.length; i++)
    h = (h * 31 + publicId.charCodeAt(i)) >>> 0;
  return `#${1000 + (h % 9000)}`;
}

const BANNED_PATTERNS: RegExp[] = [
  /https?:\/\//i,
  /www\./i,
  /[<>]/, // angle brackets: never let a name look like markup
  /[@＠][a-z0-9_.-]+\.[a-z]{2,}/i, // email-like
  /(公式|運営|管理者|admin|official|サポート)/i,
  /(.)\1{7,}/, // spammy repetition
];

export type NameValidation =
  { ok: true; name: string } | { ok: false; reason: string };

export function validatePlayerName(raw: unknown): NameValidation {
  if (typeof raw !== "string") return { ok: false, reason: "not_a_string" };
  const name = raw.trim().replace(/\s+/g, " ");
  if (name.length < 1 || name.length > 16)
    return { ok: false, reason: "length_1_to_16" };
  // Allow Japanese, alphanumerics and a small symbol set only.
  if (
    !/^[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}a-zA-Z0-9 ー・_!！?？☆★♡#＃-]+$/u.test(
      name,
    )
  )
    return { ok: false, reason: "unsupported_characters" };
  for (const p of BANNED_PATTERNS)
    if (p.test(name)) return { ok: false, reason: "banned_pattern" };
  return { ok: true, name };
}
