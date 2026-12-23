"use client";
import { useRef, useState } from "react";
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
} from "lucide-react";
import { useStore } from "@/stores/gameStore";
import { scoreGame } from "@/game/engine";
import { netWorth } from "@/game/types";
import { shareText, xShareUrl, downloadResultImage, fmtYen } from "@/lib/share";
import { JOBS } from "@/data/jobs";
import { EVENTS } from "@/data/events";
import { ACHIEVEMENTS, TITLES } from "@/data/meta";
import { TALENTS } from "@/data/basics";
import Avatar from "./Avatar";
import { exportSave, importSave } from "@/lib/storage";

export function ResultScreen() {
  const { game: s, newGame, setScreen, setToast } = useStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  if (!s) return null;
  const sc = scoreGame(s);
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
      <p className="text-center text-[#37E7FF] font-bold tracking-widest text-xs">
        80歳 ― 人生の結果発表
      </p>
      <div className="text-center my-4">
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
      </div>
      <div className="flex justify-center mb-4">
        <Avatar s={s} size={96} />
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
          onClick={() => {
            newGame(s.name, s.avatar, s.seed);
          }}
          className="rounded-xl bg-[#141B2D] border border-[#37E7FF]/50 py-3 font-black flex items-center justify-center gap-2"
        >
          <RotateCcw size={18} /> 同じシードで再挑戦
        </button>
      </div>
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
