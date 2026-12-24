"use client";
import { useEffect, useState } from "react";
import { ArrowLeft, Trophy } from "lucide-react";
import { useStore } from "@/stores/gameStore";
import {
  ensureSession,
  fetchLeaderboard,
  fetchMyStanding,
  type BoardEntryDto,
} from "@/lib/online";
import { fmtYen } from "@/lib/share";

const PERIODS: [string, string][] = [
  ["daily", "デイリー"],
  ["weekly", "ウィークリー"],
  ["monthly", "マンスリー"],
  ["alltime", "オールタイム"],
  ["daily_challenge", "デイリーチャレンジ"],
];
const CATEGORIES: [string, string][] = [
  ["score", "総合スコア"],
  ["net_worth", "最終純資産"],
  ["lifetime_income", "生涯収入"],
  ["max_salary", "最高年収"],
  ["happiness", "幸福度"],
  ["jackpots", "JACKPOT回数"],
  ["max_rush", "最大RUSH継続"],
];

function fmtValue(category: string, v: number): string {
  if (
    category === "net_worth" ||
    category === "lifetime_income" ||
    category === "max_salary"
  )
    return fmtYen(v);
  if (category === "score") return `${v}点`;
  return `${v}`;
}

export default function RankingScreen() {
  const { setScreen, meta } = useStore();
  const [period, setPeriod] = useState("alltime");
  const [category, setCategory] = useState("score");
  const [state, setState] = useState<
    | { kind: "loading" }
    | { kind: "unavailable" }
    | { kind: "ok"; entries: BoardEntryDto[]; myPos: number | null }
  >({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;
    setState({ kind: "loading" });
    (async () => {
      await ensureSession();
      const board = await fetchLeaderboard(period, category);
      if (cancelled) return;
      if (!board.available) {
        setState({ kind: "unavailable" });
        return;
      }
      const me = await fetchMyStanding(period, category);
      if (cancelled) return;
      setState({
        kind: "ok",
        entries: board.entries,
        myPos: me.available && me.standing ? me.standing.position : null,
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [period, category]);

  return (
    <div
      className="min-h-dvh px-4 py-6 max-w-2xl mx-auto"
      data-testid="ranking-screen"
    >
      <button
        className="flex items-center gap-1 text-slate-300 mb-4"
        onClick={() => setScreen("title")}
      >
        <ArrowLeft size={18} /> タイトルへ
      </button>
      <h2 className="text-2xl font-black flex items-center gap-2 mb-1">
        <Trophy className="text-[#FFD166]" /> WORLD RANKING
      </h2>
      <p className="text-xs text-slate-400 mb-4">
        ログイン不要で誰でも参加できます。掲載されるのはサーバー検証済みの記録だけです。
      </p>
      <div className="flex gap-1.5 overflow-x-auto pb-1 mb-2">
        {PERIODS.map(([id, name]) => (
          <button
            key={id}
            onClick={() => setPeriod(id)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-bold border ${period === id ? "bg-[#FFD166] text-black border-[#FFD166]" : "bg-[#141B2D] border-white/15"}`}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="flex gap-1.5 overflow-x-auto pb-1 mb-4">
        {CATEGORIES.map(([id, name]) => (
          <button
            key={id}
            onClick={() => setCategory(id)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold border ${category === id ? "bg-[#37E7FF] text-black border-[#37E7FF]" : "bg-[#141B2D] border-white/15"}`}
          >
            {name}
          </button>
        ))}
      </div>

      {state.kind === "loading" && (
        <p className="text-slate-400 text-sm">読み込み中…</p>
      )}
      {state.kind === "unavailable" && (
        <div
          className="rounded-2xl bg-[#141B2D] border border-white/10 p-5"
          data-testid="ranking-unavailable"
        >
          <p className="font-black text-lg mb-2">
            オンライン機能は現在利用できません
          </p>
          <p className="text-sm text-slate-300">
            世界ランキングはオンライン機能の接続後に有効になります。通常プレイ・ローカル記録はそのまま遊べます。
          </p>
          <div className="mt-4 rounded-xl bg-white/5 p-3 text-sm">
            <p className="font-bold mb-1">あなたのローカル自己ベスト</p>
            <p>
              ベストスコア:{" "}
              {meta.bestScore > 0
                ? `${meta.bestRank} ${meta.bestScore}点`
                : "未記録"}
              ／ 累計{meta.plays}プレイ
            </p>
            {meta.dailyRecords.length > 0 && (
              <p className="mt-1">
                デイリー直近: {meta.dailyRecords[0].date}{" "}
                {meta.dailyRecords[0].rank} {meta.dailyRecords[0].score}点
                {meta.dailyRecords[0].official ? "（公式）" : "（練習）"}
              </p>
            )}
          </div>
        </div>
      )}
      {state.kind === "ok" && (
        <div className="space-y-1.5">
          {state.entries.length === 0 && (
            <p className="text-slate-400 text-sm">
              まだ記録がありません。最初の登録者になろう。
            </p>
          )}
          {state.entries.slice(0, 3).map((e) => (
            <div
              key={e.position}
              className="rounded-2xl bg-gradient-to-r from-[#FFD166]/25 to-[#141B2D] border border-[#FFD166]/50 p-3 flex items-center gap-3"
            >
              <span className="text-2xl">
                {e.position === 1 ? "🥇" : e.position === 2 ? "🥈" : "🥉"}
              </span>
              <span className="font-black flex-1 truncate">
                {e.displayName}{" "}
                <span className="text-slate-400 text-xs">{e.tag}</span>
              </span>
              <b>{fmtValue(category, e.value)}</b>
            </div>
          ))}
          {state.entries.slice(3).map((e) => (
            <div
              key={e.position}
              className="rounded-xl bg-[#141B2D] p-3 flex items-center gap-3 text-sm"
            >
              <span className="w-8 font-black text-slate-400">
                {e.position}
              </span>
              <span className="flex-1 truncate">
                {e.displayName}{" "}
                <span className="text-slate-500 text-xs">{e.tag}</span>
              </span>
              <b>{fmtValue(category, e.value)}</b>
            </div>
          ))}
          {state.myPos !== null && (
            <p className="text-center text-sm text-[#FFD166] font-bold pt-2">
              あなたの順位: {state.myPos}位
            </p>
          )}
        </div>
      )}
    </div>
  );
}
