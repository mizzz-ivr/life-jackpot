"use client";
import { useEffect, useRef, useState } from "react";
import {
  Share2,
  Copy,
  ImageDown,
  RotateCcw,
  Play,
  ArrowLeft,
  Volume2,
  VolumeX,
  Trash2,
  Download,
  Upload,
  Trophy,
} from "lucide-react";
import { useStore } from "@/stores/gameStore";
import { scoreGame, representativeJobName } from "@/game/engine";
import { netWorth } from "@/game/types";
import {
  shareText,
  xShareUrl,
  downloadResultImage,
  downloadNewspaperImage,
  fmtYen,
} from "@/lib/share";
import { buildNewspaper } from "@/lib/newspaper";
import { JOBS, JOB_MAP } from "@/data/jobs";
import Chara from "./Chara";
import { EVENTS } from "@/data/events";
import { ACHIEVEMENTS, TITLES } from "@/data/meta";
import { TALENTS } from "@/data/basics";
import { exportSave, importSave } from "@/lib/storage";

const RANK_CARD: Record<string, string> = {
  SSS: "border-[#FFD166] bg-gradient-to-b from-[#2A1650] to-[#141B2D] shadow-[0_0_45px_rgba(255,209,102,0.45)]",
  SS: "border-[#E5E7EB] bg-gradient-to-b from-[#1E2436] to-[#141B2D] shadow-[0_0_35px_rgba(224,242,254,0.35)]",
  S: "border-[#FFD166] bg-gradient-to-b from-[#241A05] to-[#141B2D]",
  A: "border-[#A970FF] bg-gradient-to-b from-[#1D0B38] to-[#141B2D] shadow-[0_0_30px_rgba(169,112,255,0.35)]",
  B: "border-[#5EA8FF] bg-gradient-to-b from-[#0A1B33] to-[#141B2D]",
  C: "border-[#39E58C] bg-gradient-to-b from-[#07251A] to-[#141B2D]",
  D: "border-[#94A3B8] bg-gradient-to-b from-[#161C26] to-[#141B2D]",
  E: "border-[#D08A4E] bg-gradient-to-b from-[#241207] to-[#141B2D]",
  F: "border-[#4B5563] bg-gradient-to-b from-[#101014] to-[#141B2D] grayscale-[0.4]",
};

export function ResultScreen() {
  const {
    game: s,
    newGame,
    setScreen,
    setToast,
    setRepJob,
    settings,
  } = useStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Announcement sequence: 0 dark -> 1 highlights -> 2 score -> 3 rank silhouette
  // -> 4 rank reveal -> 5 title/chara -> 6 card (final)
  const [phase, setPhase] = useState(settings.simpleFx ? 6 : 0);
  const [showPaper, setShowPaper] = useState(false);
  useEffect(() => {
    if (phase >= 6) return;
    const t = setTimeout(
      () => setPhase((p) => Math.min(6, p + 1)),
      (phase === 0 ? 500 : 850) / settings.speed,
    );
    return () => clearTimeout(t);
  }, [phase, settings.speed]);
  if (!s) return null;
  const sc = scoreGame(s);
  const paper = buildNewspaper(s);
  const rankCard = RANK_CARD[sc.rank] ?? RANK_CARD.C;
  const rankColor = sc.rank.startsWith("S")
    ? "text-[#FFD166]"
    : sc.rank === "A"
      ? "text-[#37E7FF]"
      : sc.rank === "F"
        ? "text-[#FF365D]"
        : "text-white";
  const maxNw = Math.max(...s.snapshots.map((x) => x.netWorth), 1);
  const minNw = Math.min(...s.snapshots.map((x) => x.netWorth), 0);
  const points = s.snapshots
    .map(
      (x, i) =>
        `${(i / Math.max(1, s.snapshots.length - 1)) * 560},${110 - ((x.netWorth - minNw) / (maxNw - minNw || 1)) * 100}`,
    )
    .join(" ");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareText(s));
      setToast("結果テキストをコピーしました");
    } catch {
      setToast("コピーに失敗しました");
    }
  };
  const webShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "LIFE JACKPOT",
          text: shareText(s),
          url: location.href,
        });
      } catch {
        /* cancelled */
      }
    } else copy();
  };
  return (
    <div
      className="min-h-dvh px-4 py-6 max-w-2xl mx-auto"
      data-testid="result-screen"
    >
      {phase < 6 && (
        <button
          className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center text-center px-6"
          onClick={() => setPhase(6)}
          data-testid="announce-skip"
        >
          {phase === 0 && (
            <p className="text-slate-400 font-bold animate-pulse">
              80年間の人生を振り返る…
            </p>
          )}
          {phase === 1 && (
            <div className="space-y-2">
              <p className="text-[#37E7FF] font-black mb-3">名場面</p>
              {(s.album.length
                ? [...s.album].slice(-3)
                : s.history.slice(-3).map((h) => ({
                    age: h.age,
                    title: h.text,
                    text: "",
                    jobTitle: "",
                    kind: "life" as const,
                    netWorth: 0,
                  }))
              ).map((a, i) => (
                <p key={i} className="text-lg font-bold text-white">
                  {a.age}歳 ― {a.title}
                </p>
              ))}
            </div>
          )}
          {phase === 2 && (
            <p className="text-5xl font-black text-white">
              総合スコア {sc.total}点
            </p>
          )}
          {phase === 3 && (
            <p className="text-9xl font-black text-slate-700 blur-[2px]">
              {sc.rank}
            </p>
          )}
          {phase === 4 && (
            <p
              className={`text-9xl font-black ${rankColor} drop-shadow-[0_0_35px_rgba(255,209,102,0.5)]`}
            >
              {sc.rank}
            </p>
          )}
          {phase === 5 && (
            <p className="text-3xl font-black text-[#FFD166]">「{sc.title}」</p>
          )}
          <p className="absolute bottom-10 text-xs text-slate-500">
            タップでスキップ
          </p>
        </button>
      )}
      <p className="text-center text-[#37E7FF] font-bold tracking-widest text-xs">
        80歳 ― 人生の結果発表
      </p>
      <div
        className={`text-center my-4 rounded-3xl border-2 p-5 ${rankCard}`}
        data-testid="rank-card"
      >
        {sc.rank === "SSS" && <p className="text-3xl">👑</p>}
        {sc.rank === "SS" && <p className="text-3xl">💎</p>}
        {sc.rank === "S" && <p className="text-3xl">⭐</p>}
        {sc.rank === "F" && <p className="text-3xl">🌱</p>}
        <span
          className={`text-8xl font-black ${rankColor} drop-shadow-[0_0_25px_rgba(255,209,102,0.35)]`}
          data-testid="result-rank"
        >
          {sc.rank}
        </span>
        <p className="text-xl font-bold mt-1">{sc.total}点</p>
        <p className="text-2xl font-black text-[#FFD166] mt-2">
          「{sc.title}」
        </p>
        <div className="flex justify-center mt-3">
          <Chara
            age={80}
            jobId={s.jobId}
            avatar={s.avatar}
            expression={
              sc.rank === "SSS" || sc.rank === "SS" || sc.rank === "S"
                ? "rich"
                : sc.rank === "F"
                  ? "sad"
                  : "happy"
            }
            size={92}
          />
        </div>
        <p className="text-xs text-slate-400 mt-1">
          代表職業：{representativeJobName(s)}
        </p>
      </div>
      <p className="text-sm text-slate-300 bg-[#141B2D] rounded-2xl p-4 mb-4">
        {sc.summary}
      </p>
      <div className="grid grid-cols-2 gap-2 mb-4 text-sm">
        {Object.entries(sc.breakdown).map(([k, v]) => (
          <div
            key={k}
            className="rounded-xl bg-[#141B2D] p-3 flex justify-between"
          >
            <span>{k}</span>
            <b>{v}点</b>
          </div>
        ))}
        {[
          ["最終職業", s.jobTitle],
          ["最高到達職業", s.peakJobName],
          ["純資産", fmtYen(netWorth(s.assets))],
          ["過去最高純資産", fmtYen(s.peakNetWorth)],
          ["生涯収入", fmtYen(s.assets.lifetimeIncome)],
          ["最大借金", fmtYen(s.maxDebt)],
          ["幸福度", `${s.stats.happiness}`],
          ["結婚", `${s.family.marriages}回`],
          ["子ども", `${s.family.children.length}人`],
          ["総当選回数", `${s.totalWins}回`],
          ["JACKPOT", `${s.jackpots}回`],
          ["最大RUSH", `${s.maxRush}ターン`],
          ["破産", `${s.bankruptcies}回`],
        ].map(([k, v]) => (
          <div
            key={k}
            className="rounded-xl bg-[#141B2D] p-3 flex justify-between gap-2"
          >
            <span className="text-slate-400">{k}</span>
            <b className="text-right">{v}</b>
          </div>
        ))}
      </div>
      <div className="rounded-2xl bg-[#141B2D] p-4 mb-4">
        <h3 className="font-black mb-2">資産推移</h3>
        <svg viewBox="0 0 560 120" className="w-full">
          <polyline
            points={points}
            fill="none"
            stroke="#FFD166"
            strokeWidth="2.5"
          />
        </svg>
      </div>
      <div className="rounded-2xl bg-[#141B2D] p-4 mb-5 max-h-64 overflow-y-auto">
        <h3 className="font-black mb-2">人生年表（ハイライト）</h3>
        {s.history
          .filter((h) =>
            [
              "start",
              "job",
              "promotion",
              "family",
              "bankrupt",
              "revival",
              "mode",
            ].includes(h.kind),
          )
          .slice(-25)
          .map((h, i) => (
            <p key={i} className="text-sm border-b border-white/5 py-1">
              <span className="text-[#37E7FF] font-bold mr-2">{h.age}歳</span>
              {h.text}
            </p>
          ))}
      </div>
      <div className="rounded-2xl bg-[#141B2D] p-4 mb-4">
        <h3 className="font-black mb-2">代表職業を選ぶ</h3>
        <p className="text-xs text-slate-400 mb-2">
          共有画像とランキングに表示される代表職業です（既定は最高到達職業）。
        </p>
        <select
          data-testid="rep-job-select"
          className="w-full rounded-xl bg-white/5 border border-white/15 p-3 font-bold"
          value={s.repJobId ?? ""}
          onChange={(e) => setRepJob(e.target.value || null)}
        >
          <option value="">自動（最高到達職業：{s.peakJobName}）</option>
          {s.seenJobs.map((id) => (
            <option key={id} value={id}>
              {JOB_MAP.get(id)?.name ?? id}
            </option>
          ))}
        </select>
      </div>
      {s.album.length > 0 && (
        <div className="rounded-2xl bg-[#141B2D] p-4 mb-4">
          <h3 className="font-black mb-2">人生アルバム</h3>
          <div className="grid grid-cols-2 gap-2">
            {[...s.album]
              .slice(-6)
              .reverse()
              .map((a, i) => (
                <div
                  key={i}
                  className="rounded-xl bg-white/5 border border-white/10 p-3"
                >
                  <p className="text-[11px] text-[#37E7FF] font-bold">
                    {a.age}歳／{a.jobTitle}
                  </p>
                  <p className="font-bold text-sm">{a.title}</p>
                  <p className="text-xs text-slate-400 line-clamp-2">
                    {a.text}
                  </p>
                </div>
              ))}
          </div>
        </div>
      )}
      <div className="rounded-2xl bg-[#141B2D] p-4 mb-4">
        <h3 className="font-black mb-2">人生新聞 LIFE JACKPOT TIMES</h3>
        <p className="text-lg font-black">{paper.headline}</p>
        <p className="text-xs text-slate-400 mb-2">{paper.sub}</p>
        {showPaper &&
          paper.articles.map((a, i) => (
            <div key={i} className="border-t border-white/5 py-2">
              <p className="font-bold text-sm">
                【{a.age}歳】{a.title}
              </p>
              <p className="text-xs text-slate-400">{a.body}</p>
            </div>
          ))}
        <div className="flex gap-2 mt-2">
          <button
            className="flex-1 rounded-xl bg-white/5 border border-white/15 py-2 font-bold text-sm"
            onClick={() => setShowPaper(!showPaper)}
          >
            {showPaper ? "新聞を閉じる" : "新聞を読む"}
          </button>
          <button
            data-testid="download-newspaper"
            className="flex-1 rounded-xl bg-white/5 border border-white/15 py-2 font-bold text-sm"
            onClick={() => downloadNewspaperImage(s, paper)}
          >
            新聞をPNG保存
          </button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 mb-3">
        <a
          data-testid="share-x"
          href={xShareUrl(
            s,
            typeof window !== "undefined"
              ? location.origin + location.pathname
              : "",
          )}
          target="_blank"
          rel="noreferrer"
          className="rounded-xl bg-black border border-white/30 py-3 font-black text-center flex items-center justify-center gap-2"
        >
          <Share2 size={18} /> Xでシェア
        </a>
        <button
          onClick={webShare}
          className="rounded-xl bg-[#141B2D] border border-white/15 py-3 font-black"
        >
          共有する
        </button>
        <button
          onClick={copy}
          className="rounded-xl bg-[#141B2D] border border-white/15 py-3 font-black flex items-center justify-center gap-2"
        >
          <Copy size={18} /> テキストコピー
        </button>
        <button
          data-testid="download-image"
          onClick={() => downloadResultImage(s, 1200, 630)}
          className="rounded-xl bg-[#141B2D] border border-white/15 py-3 font-black flex items-center justify-center gap-2"
        >
          <ImageDown size={18} /> 結果画像を保存
        </button>
        <button
          onClick={() => downloadResultImage(s, 1080, 1350)}
          className="rounded-xl bg-[#141B2D] border border-white/15 py-3 font-black"
        >
          縦型画像(1080×1350)
        </button>
        <button
          data-testid="download-story"
          onClick={() => downloadResultImage(s, 1080, 1920)}
          className="rounded-xl bg-[#141B2D] border border-white/15 py-3 font-black"
        >
          ストーリー画像(1080×1920)
        </button>
        <button
          onClick={() => {
            newGame(s.name, s.avatar, s.seed);
          }}
          className="rounded-xl bg-[#141B2D] border border-[#37E7FF]/50 py-3 font-black flex items-center justify-center gap-2"
        >
          <RotateCcw size={18} /> 同じシードで再挑戦
        </button>
      </div>
      <button
        data-testid="register-ranking"
        onClick={async () => {
          const { ensureSession } = await import("@/lib/online");
          const r = await ensureSession();
          setToast(
            r.available
              ? "オンライン接続を確認しました（検証基盤の接続後に登録されます）"
              : "オンライン機能は現在利用できません。この人生はローカル記録として保存されています",
          );
        }}
        className="w-full rounded-2xl bg-[#141B2D] border border-[#FFD166]/50 py-3.5 font-black mb-3 flex items-center justify-center gap-2"
      >
        <Trophy size={18} className="text-[#FFD166]" />{" "}
        この人生を世界ランキングに登録する
      </button>
      <button
        onClick={() => newGame("", 0)}
        className="w-full rounded-2xl bg-gradient-to-r from-[#FFD166] to-[#FF9F1C] text-black py-4 font-black text-lg flex items-center justify-center gap-2"
      >
        <Play /> 新しい人生を始める
      </button>
      <button
        onClick={() => setScreen("title")}
        className="w-full mt-3 text-slate-400 text-sm"
      >
        タイトルへ戻る
      </button>
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}

export function CollectionsScreen() {
  const { meta, setScreen } = useStore();
  const [tab, setTab] = useState<
    "jobs" | "events" | "titles" | "ach" | "history"
  >("jobs");
  const tabs = [
    ["jobs", `職業図鑑 ${meta.seenJobs.length}/${JOBS.length}`],
    ["events", `イベント図鑑 ${meta.seenEvents.length}/${EVENTS.length}`],
    ["titles", `称号 ${meta.seenTitles.length}/${TITLES.length}`],
    ["ach", `実績 ${meta.achievements.length}/${ACHIEVEMENTS.length}`],
    ["history", "プレイ記録"],
  ] as const;
  return (
    <div className="min-h-dvh px-4 py-6 max-w-2xl mx-auto">
      <button
        onClick={() => setScreen("title")}
        className="flex items-center gap-1 text-slate-300 mb-4"
      >
        <ArrowLeft size={18} /> 戻る
      </button>
      <h2 className="text-2xl font-black mb-4">人生図鑑・実績</h2>
      <div className="flex gap-2 flex-wrap mb-4">
        {tabs.map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`rounded-full px-3 py-1.5 text-sm font-bold ${tab === k ? "bg-[#FFD166] text-black" : "bg-[#141B2D] border border-white/15"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "jobs" && (
        <Grid
          items={JOBS.map((j) => ({
            id: j.id,
            name: j.name,
            sub: `${j.category}／年収${Math.round(j.baseSalary / 10000)}万〜`,
            got: meta.seenJobs.includes(j.id),
          }))}
        />
      )}
      {tab === "events" && (
        <Grid
          items={EVENTS.map((e) => ({
            id: e.id,
            name: e.title,
            sub: e.category,
            got: meta.seenEvents.includes(e.id),
          }))}
        />
      )}
      {tab === "titles" && (
        <Grid
          items={TITLES.map((t) => ({
            id: t.id,
            name: t.name,
            sub: "人生称号",
            got: meta.seenTitles.includes(t.id),
          }))}
        />
      )}
      {tab === "ach" && (
        <Grid
          items={ACHIEVEMENTS.map((a) => ({
            id: a.id,
            name: a.name,
            sub: a.desc,
            got: meta.achievements.includes(a.id),
          }))}
        />
      )}
      {tab === "history" && (
        <div className="space-y-2">
          <p className="text-sm text-slate-400">
            累計プレイ {meta.plays}回／累計JACKPOT {meta.totalJackpots}
            回／累計生涯収入 {fmtYen(meta.totalIncome)}／経験した才能{" "}
            {meta.talentsSeen.length}/{TALENTS.length}種
          </p>
          {meta.history.map((h, i) => (
            <div
              key={i}
              className="rounded-xl bg-[#141B2D] p-3 text-sm flex justify-between gap-2"
            >
              <span>
                {h.date} {h.name} ― {h.title}（{h.job}）
              </span>
              <b>
                {h.rank} {h.score}点
              </b>
            </div>
          ))}
          {meta.history.length === 0 && (
            <p className="text-slate-500 text-sm">まだ記録がありません。</p>
          )}
        </div>
      )}
    </div>
  );
}
function Grid({
  items,
}: {
  items: { id: string; name: string; sub: string; got: boolean }[];
}) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {items.map((it) => (
        <div
          key={it.id}
          className={`rounded-xl p-3 border ${it.got ? "bg-[#141B2D] border-[#FFD166]/40" : "bg-[#141B2D]/50 border-white/5 opacity-50"}`}
        >
          <p className="font-bold text-sm">{it.got ? it.name : "？？？"}</p>
          <p className="text-[11px] text-slate-400">
            {it.got ? it.sub : "未発見"}
          </p>
        </div>
      ))}
    </div>
  );
}

function OnlineSettings() {
  const { setToast } = useStore();
  const [name, setName] = useState("");
  const [state, setState] = useState<
    | { kind: "idle" }
    | { kind: "unavailable" }
    | { kind: "ok"; displayName: string; tag?: string }
  >({ kind: "idle" });
  const check = async () => {
    const { ensureSession, fetchPlayer } = await import("@/lib/online");
    const s = await ensureSession();
    if (!s.available) {
      setState({ kind: "unavailable" });
      return;
    }
    const p = await fetchPlayer();
    if (p.available)
      setState({
        kind: "ok",
        displayName: p.player.displayName,
        tag: p.player.tag,
      });
    else setState({ kind: "unavailable" });
  };
  return (
    <div className="rounded-2xl bg-[#141B2D] border border-white/10 p-4">
      <p className="font-bold mb-1">プレイヤー（ログイン不要）</p>
      <p className="text-xs text-slate-400 mb-3">
        名前とアバターは匿名IDに紐づきます。個人情報は収集しません。個人情報を名前に入れないでください。
      </p>
      {state.kind === "idle" && (
        <button
          className="rounded-lg bg-white/10 px-3 py-2 font-bold"
          onClick={check}
        >
          オンライン状態を確認
        </button>
      )}
      {state.kind === "unavailable" && (
        <p className="text-sm text-slate-300" data-testid="online-unavailable">
          オンライン機能は現在利用できません（名前変更・ランキング公開設定・サーバー上のデータ削除は接続後に有効になります）。ローカルデータはこのまま使えます。
        </p>
      )}
      {state.kind === "ok" && (
        <div className="space-y-2">
          <p className="text-sm">
            現在の名前: <b>{state.displayName}</b>{" "}
            <span className="text-slate-400">{state.tag}</span>
          </p>
          <div className="flex gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, 16))}
              placeholder="新しい名前（1〜16文字）"
              className="flex-1 min-w-0 rounded-lg bg-white/5 border border-white/15 px-3 py-2"
            />
            <button
              className="rounded-lg bg-[#FFD166] text-black px-3 py-2 font-bold"
              onClick={async () => {
                const { updatePlayer } = await import("@/lib/online");
                const r = await updatePlayer({ displayName: name });
                setToast(
                  r.available
                    ? "名前を変更しました"
                    : "変更できませんでした（オンライン未接続または名前が不正です）",
                );
                if (r.available)
                  setState({
                    kind: "ok",
                    displayName: r.player.displayName,
                    tag: r.player.tag,
                  });
              }}
            >
              変更
            </button>
          </div>
          <button
            className="rounded-lg bg-[#FF365D]/20 px-3 py-2 font-bold"
            onClick={async () => {
              if (!confirm("サーバー上の匿名データを削除しますか？")) return;
              const { deleteOnlinePlayer } = await import("@/lib/online");
              const r = await deleteOnlinePlayer();
              setToast(
                r.available
                  ? "サーバー上の匿名データを削除しました"
                  : "オンライン未接続のため削除できません",
              );
              if (r.available) setState({ kind: "unavailable" });
            }}
          >
            サーバー上の匿名データを削除
          </button>
        </div>
      )}
    </div>
  );
}

export function SettingsScreen() {
  const { settings, updateSettings, setScreen, resetAll, setToast, game } =
    useStore();
  const [importText, setImportText] = useState("");
  return (
    <div className="min-h-dvh px-4 py-6 max-w-lg mx-auto">
      <button
        onClick={() => setScreen(game ? "game" : "title")}
        className="flex items-center gap-1 text-slate-300 mb-4"
      >
        <ArrowLeft size={18} /> 戻る
      </button>
      <h2 className="text-2xl font-black mb-5">設定</h2>
      <div className="space-y-5 text-sm">
        <label className="block">
          BGM音量 {Math.round(settings.bgmVolume * 100)}%
          <input
            type="range"
            min={0}
            max={100}
            value={settings.bgmVolume * 100}
            onChange={(e) =>
              updateSettings({ bgmVolume: Number(e.target.value) / 100 })
            }
            className="w-full"
          />
        </label>
        <label className="block">
          SE音量 {Math.round(settings.seVolume * 100)}%
          <input
            type="range"
            min={0}
            max={100}
            value={settings.seVolume * 100}
            onChange={(e) =>
              updateSettings({ seVolume: Number(e.target.value) / 100 })
            }
            className="w-full"
          />
        </label>
        <button
          onClick={() => updateSettings({ muted: !settings.muted })}
          className="flex items-center gap-2 rounded-xl bg-[#141B2D] border border-white/15 px-4 py-3 font-bold w-full"
        >
          {settings.muted ? <VolumeX /> : <Volume2 />}{" "}
          {settings.muted ? "ミュート中" : "サウンドON"}
        </button>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={settings.simpleFx}
            onChange={(e) => updateSettings({ simpleFx: e.target.checked })}
            className="w-4 h-4"
          />{" "}
          簡易演出（短い演出でテンポよく遊ぶ）
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={settings.autoStopOnMode}
            onChange={(e) =>
              updateSettings({ autoStopOnMode: e.target.checked })
            }
            className="w-4 h-4"
          />{" "}
          オートスピン：特殊モード突入の演出で一旦停止する
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={settings.autoStopMajor}
            onChange={(e) =>
              updateSettings({ autoStopMajor: e.target.checked })
            }
            className="w-4 h-4"
          />{" "}
          オートスピン：就職・結婚・出産・住宅購入・借金・破産で停止する
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={settings.autoStopJackpot}
            onChange={(e) =>
              updateSettings({ autoStopJackpot: e.target.checked })
            }
            className="w-4 h-4"
          />{" "}
          オートスピン：JACKPOTで停止する
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={settings.vibration}
            onChange={(e) => updateSettings({ vibration: e.target.checked })}
            className="w-4 h-4"
          />{" "}
          振動フィードバック（対応端末のみ）
        </label>
        <OnlineSettings />
        <div>
          <p className="font-bold mb-2">セーブデータ</p>
          <div className="flex gap-2 flex-wrap">
            <button
              className="rounded-lg bg-white/10 px-3 py-2 font-bold flex gap-1 items-center"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(exportSave());
                  setToast("エクスポートをコピーしました");
                } catch {
                  setToast("コピー失敗");
                }
              }}
            >
              <Download size={16} /> エクスポート
            </button>
            <button
              className="rounded-lg bg-[#FF365D]/20 px-3 py-2 font-bold flex gap-1 items-center"
              onClick={() => {
                if (confirm("セーブデータを削除しますか？")) {
                  resetAll();
                  setToast("削除しました");
                }
              }}
            >
              <Trash2 size={16} /> データ削除
            </button>
          </div>
          <textarea
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="インポート用JSONを貼り付け"
            className="w-full mt-3 rounded-xl bg-[#141B2D] border border-white/15 p-3 h-24 text-xs"
          />
          <button
            className="rounded-lg bg-white/10 px-3 py-2 font-bold mt-2 flex gap-1 items-center"
            onClick={() => {
              setToast(
                importSave(importText)
                  ? "インポート成功。再読み込みしてください"
                  : "インポート失敗：データが壊れています",
              );
            }}
          >
            <Upload size={16} /> インポート
          </button>
        </div>
      </div>
    </div>
  );
}

export function HowtoScreen() {
  const { setScreen } = useStore();
  return (
    <div className="min-h-dvh px-4 py-6 max-w-lg mx-auto text-sm leading-relaxed">
      <button
        onClick={() => setScreen("title")}
        className="flex items-center gap-1 text-slate-300 mb-4"
      >
        <ArrowLeft size={18} /> 戻る
      </button>
      <h2 className="text-2xl font-black mb-4">遊び方</h2>
      <div className="space-y-3 text-slate-300">
        <p>
          <b className="text-white">目的：</b>
          18歳から80歳までの62年間を生き抜き、人生評価SSSを目指そう。資産だけでなく、幸福・健康・人間関係・逆転劇も評価される。
        </p>
        <p>
          <b className="text-white">基本操作：</b>
          行動方針を選んでSPINを押すだけ。1スピンで1年が進み、スロットの役でボーナスや能力成長が得られる。
        </p>
        <p>
          <b className="text-white">役：</b>
          2つ揃い・3つ揃い・レア役・JACKPOT（777）・SUPER
          JACKPOT。WILDはどの絵柄の代わりにもなる。SKULL揃いはトラブル。
        </p>
        <p>
          <b className="text-white">RUSH：</b>
          フィーバーで「人生絶頂RUSH」に突入すると数年間、大当たり確率が大きく上がる。
        </p>
        <p>
          <b className="text-white">人生確変：</b>
          JACKPOTやレア役、専用イベントから突入する特別な期間。5〜10年間、高位役の確率が約3倍・年収+20%・イベントも好結果寄りになり、確変専用イベントが出現する。画面枠が虹色に光るのが目印。
        </p>
        <p>
          <b className="text-white">オートスピン：</b>
          AUTOボタンで自動で年を進められる。イベントの選択肢が出たら自動で止まるので安心。特殊モード突入で止めるかどうかは設定で変更できる。
        </p>
        <p>
          <b className="text-white">人生の選択：</b>
          進路、転職（仕事シート）、住宅購入（資産シート）、投資、恋愛イベントの選択が人生を分ける。借金でも777を引けば「人生大逆転」。
        </p>
        <p>
          <b className="text-white">ヒント：</b>
          首相には市議→市長→知事／国会議員→大臣のキャリアと高い人脈・魅力が、医者には医学部が近道。一攫千金は強いがトラブルも多い。
        </p>
        <p>
          演出は設定で簡易化でき、倍速ボタンでも短縮できます。強い点滅演出はありません。
        </p>
      </div>
    </div>
  );
}
