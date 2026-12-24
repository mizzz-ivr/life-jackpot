import type { GameState } from "@/game/types";
import { netWorth } from "@/game/types";
import { scoreGame, representativeJobName } from "@/game/engine";
import { fmtYen } from "@/lib/share";

// LIFE JACKPOT TIMES: generated only from events that actually happened
// (album snapshots + recorded history). No invented facts, no external AI.
export interface NewsArticle {
  age: number;
  title: string;
  body: string;
}
export interface Newspaper {
  headline: string;
  sub: string;
  date: string;
  articles: NewsArticle[];
  weather: string;
}

export function buildNewspaper(s: GameState): Newspaper {
  const sc = scoreGame(s);
  const rep = representativeJobName(s);
  const headline =
    sc.rank === "SSS" || sc.rank === "SS"
      ? `「${sc.title}」誕生――伝説の80年を振り返る`
      : sc.rank === "S" || sc.rank === "A"
        ? `${rep}として名を刻んだ80年`
        : s.bankruptcies > 0
          ? `破産${s.bankruptcies}回から這い上がった不屈の人生`
          : `波乱万丈、${s.name}の80年`;
  const articles: NewsArticle[] = [];
  const seen = new Set<string>();
  const push = (age: number, title: string, body: string) => {
    const key = `${age}:${title}`;
    if (seen.has(key) || !title) return;
    seen.add(key);
    articles.push({ age, title, body });
  };
  // Album snapshots are the primary source (they store what really happened).
  for (const a of [...s.album].sort((x, y) => y.age - x.age).slice(0, 14)) {
    push(
      a.age,
      a.title,
      `${a.age}歳、${a.jobTitle}として過ごしていた時期。${a.text} 当時の純資産は${fmtYen(a.netWorth)}だった。`,
    );
  }
  for (const h of s.history) {
    if (
      ["job", "promotion", "family", "bankrupt", "revival", "mode"].includes(
        h.kind,
      )
    ) {
      const snap = s.snapshots.find((x) => x.age === h.age);
      push(
        h.age,
        h.text,
        snap
          ? `${h.age}歳の記録より。当時の純資産は${fmtYen(snap.netWorth)}だった。`
          : `${h.age}歳の記録より。`,
      );
    }
  }
  articles.sort((a, b) => a.age - b.age);
  const top = articles.slice(0, 6);
  const weather =
    s.stats.happiness >= 70
      ? "快晴（幸福度が高く、穏やかな晩年）"
      : s.stats.happiness >= 40
        ? "晴れ時々くもり"
        : "波乱のち晴れ";
  return {
    headline,
    sub: `${s.name}さん（80歳）／最終評価ランク${sc.rank}・${sc.total}点／代表職業 ${rep}／純資産 ${fmtYen(netWorth(s.assets))}`,
    date: `シード ${s.seed} 号`,
    articles: top,
    weather,
  };
}
