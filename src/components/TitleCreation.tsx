"use client";
import { useState } from "react";
import {
  Play,
  RotateCcw,
  BookOpen,
  Trophy,
  Settings as SettingsIcon,
  HelpCircle,
  Sparkles,
} from "lucide-react";
import { useStore } from "@/stores/gameStore";
import { EDUCATION_INFO } from "@/game/engine";
import type { Education } from "@/game/types";
import { TALENT_MAP, FAMILY_MAP } from "@/data/basics";
import { STAT_KEYS, STAT_LABELS } from "@/game/types";
import Avatar from "./Avatar";
import { audio } from "@/lib/audio";

export function TitleScreen() {
  const { setScreen, continueGame, game, meta, newGame, startDaily } =
    useStore();
  const [seed, setSeed] = useState("");
  const [dailyOpen, setDailyOpen] = useState(false);
  const btn =
    "flex items-center gap-3 w-full rounded-2xl px-5 py-3.5 font-black text-left transition active:scale-[0.98]";
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-5 py-8 relative overflow-hidden">
      <div
        className="absolute inset-0 opacity-25 pointer-events-none"
        aria-hidden
      >
        <div className="absolute -top-10 -left-10 w-64 h-64 rounded-full bg-[#A970FF] blur-[100px]" />
        <div className="absolute bottom-0 right-0 w-72 h-72 rounded-full bg-[#FF365D] blur-[110px]" />
        <div className="absolute top-1/3 left-1/2 w-56 h-56 rounded-full bg-[#FFD166] blur-[100px]" />
      </div>
      <div className="relative text-center mb-8">
        <p className="text-[#37E7FF] font-bold tracking-[0.3em] text-xs mb-2">
          人生シミュレーション × スロット
        </p>
        <h1
          data-testid="game-logo"
          className="text-5xl sm:text-6xl font-black leading-none"
          style={{ fontFamily: "Orbitron, sans-serif" }}
        >
          <span className="text-[#FFD166] drop-shadow-[0_0_18px_rgba(255,209,102,0.6)]">
            LIFE
          </span>{" "}
          <span className="text-white">JACKPOT</span>
        </h1>
        <p className="mt-3 text-xl font-black text-[#FF365D]">人生大逆転</p>
        <p className="mt-2 text-slate-300 font-bold">
          たった一回のスピンが、人生を変える。
        </p>
        <p className="mt-1 text-xs text-slate-500">
          18歳から80歳まで、62回のスピンで一生を駆け抜けろ
        </p>
      </div>
      <div className="relative w-full max-w-sm space-y-3">
        <button
          data-testid="new-game"
          className={`${btn} bg-gradient-to-r from-[#FFD166] to-[#FF9F1C] text-black text-lg shadow-[0_0_30px_rgba(255,209,102,0.4)]`}
          onClick={() => {
            audio.init();
            audio.click();
            newGame("", 0);
          }}
        >
          <Play /> NEW GAME
        </button>
        {game && (
          <button
            data-testid="continue"
            className={`${btn} bg-[#141B2D] border border-[#37E7FF]/50 text-white`}
            onClick={() => {
              audio.init();
              continueGame();
            }}
          >
            <RotateCcw className="text-[#37E7FF]" /> CONTINUE（{game.age}歳・
            {game.jobTitle}）
          </button>
        )}
        <button
          data-testid="daily-challenge"
          className={`${btn} bg-[#141B2D] border border-[#FF365D]/60 text-white`}
          onClick={() => setDailyOpen(!dailyOpen)}
        >
          <Sparkles className="text-[#FF365D]" /> DAILY CHALLENGE
        </button>
        {dailyOpen && (
          <div className="rounded-2xl bg-[#141B2D] border border-white/10 p-3 space-y-2">
            <p className="text-xs text-slate-300">
              今日の共通シードと日替わりルールで挑戦。公式挑戦は1日1回、練習は何度でも。
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                data-testid="daily-official"
                className="rounded-xl bg-[#FF365D] py-2.5 font-black text-sm"
                onClick={() => {
                  audio.init();
                  startDaily("", 0, true);
                }}
              >
                公式挑戦
              </button>
              <button
                data-testid="daily-practice"
                className="rounded-xl bg-white/10 py-2.5 font-black text-sm"
                onClick={() => {
                  audio.init();
                  startDaily("", 0, false);
                }}
              >
                練習モード
              </button>
            </div>
          </div>
        )}
        <div className="flex gap-2">
          <input
            value={seed}
            onChange={(e) => setSeed(e.target.value.toUpperCase())}
            placeholder="シードで再挑戦（任意）"
            className="flex-1 min-w-0 rounded-xl bg-[#141B2D] border border-white/15 px-3 py-2 text-sm"
            maxLength={12}
          />
          <button
            className="rounded-xl bg-white/10 px-3 font-bold text-sm"
            onClick={() => {
              if (seed) {
                audio.init();
                newGame("", 0, seed);
              }
            }}
          >
            開始
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button
            data-testid="world-ranking"
            className={`${btn} bg-[#141B2D] border border-white/10`}
            onClick={() => setScreen("ranking")}
          >
            <Trophy className="text-[#FFD166]" /> WORLD RANKING
          </button>
          <button
            className={`${btn} bg-[#141B2D] border border-white/10`}
            onClick={() => setScreen("collections")}
          >
            <BookOpen className="text-[#A970FF]" /> COLLECTION
          </button>
          <button
            className={`${btn} bg-[#141B2D] border border-white/10`}
            onClick={() => setScreen("collections")}
          >
            <RotateCcw className="text-[#39E58C]" /> RECORDS
          </button>
          <button
            className={`${btn} bg-[#141B2D] border border-white/10`}
            onClick={() => setScreen("howto")}
          >
            <HelpCircle className="text-[#37E7FF]" /> 遊び方
          </button>
          <button
            className={`${btn} bg-[#141B2D] border border-white/10 col-span-2`}
            onClick={() => setScreen("settings")}
          >
            <SettingsIcon className="text-slate-300" /> SETTINGS
          </button>
        </div>
        <p className="text-center text-xs text-slate-500 pt-2">
          累計{meta.plays}プレイ／自己ベスト{" "}
          {meta.bestScore > 0
            ? `${meta.bestRank} ${meta.bestScore}点`
            : "未記録"}
          ／実績 {meta.achievements.length}個
        </p>
        <p className="text-center text-[10px] text-slate-600">
          LIFE JACKPOT v2.0.0 ― ログイン不要・リアルマネー要素はありません
        </p>
      </div>
    </div>
  );
}

const AVATAR_NAMES = [
  "ゴールド",
  "シアン",
  "ピンク",
  "グリーン",
  "パープル",
  "オレンジ",
];
export function CreationScreen() {
  const { game: s, chooseEdu, setScreen } = useStore();
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [edu, setEdu] = useState<Education>("university");
  const [loan, setLoan] = useState(true);
  if (!s) return null;
  const talent = TALENT_MAP.get(s.talentId);
  const fam = FAMILY_MAP.get(s.familyEnvId);
  return (
    <div className="min-h-dvh px-5 py-6 max-w-lg mx-auto">
      <h2 className="text-2xl font-black mb-1">人生のはじまり</h2>
      <p className="text-sm text-slate-400 mb-5">
        シード：{s.seed}（同じシード＋同じ選択で同じ人生を再現できます）
      </p>
      <label className="block text-sm font-bold mb-1">
        プレイヤー名（12文字まで）
      </label>
      <input
        data-testid="player-name"
        value={name}
        onChange={(e) => setName(e.target.value.slice(0, 12))}
        placeholder="名前を入力"
        className="w-full rounded-xl bg-[#141B2D] border border-white/15 px-4 py-3 mb-4"
      />
      <label className="block text-sm font-bold mb-2">アバターカラー</label>
      <div className="flex gap-2 mb-5">
        {AVATAR_NAMES.map((n, i) => (
          <button
            key={n}
            onClick={() => setAvatar(i)}
            className={`w-11 h-11 rounded-full border-4 ${avatar === i ? "border-white" : "border-transparent"}`}
            style={{
              background: [
                "#FFD166",
                "#37E7FF",
                "#FF6B9D",
                "#39E58C",
                "#A970FF",
                "#FF8A3D",
              ][i],
            }}
            aria-label={n}
          />
        ))}
      </div>
      {!revealed ? (
        <button
          data-testid="reveal-fate"
          className="w-full rounded-2xl bg-gradient-to-r from-[#A970FF] to-[#FF365D] py-4 font-black text-lg mb-5"
          onClick={() => {
            audio.init();
            audio.levelup();
            setRevealed(true);
          }}
        >
          <Sparkles className="inline mr-2" />
          初期才能と家庭環境を抽選する
        </button>
      ) : (
        <div
          className="rounded-2xl bg-[#141B2D] border border-[#FFD166]/40 p-4 mb-5"
          data-testid="fate-result"
        >
          <p className="font-black text-[#FFD166]">才能：{talent?.name}</p>
          <p className="text-sm text-slate-300 mb-2">
            {talent?.desc} ― {talent?.special}
          </p>
          <p className="font-black text-[#37E7FF]">家庭環境：{fam?.name}</p>
          <p className="text-sm text-slate-300 mb-3">
            {fam?.desc}／初期資金 {Math.round((fam?.startCash ?? 0) / 10000)}
            万円／難易度 ×{fam?.difficulty}
          </p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            {STAT_KEYS.map((k) => (
              <p
                key={k}
                className="flex justify-between border-b border-white/5"
              >
                <span>{STAT_LABELS[k]}</span>
                <b>{s.stats[k]}</b>
              </p>
            ))}
          </div>
        </div>
      )}
      <label className="block text-sm font-bold mb-2">18歳の進路</label>
      <div className="space-y-2 mb-4">
        {(Object.keys(EDUCATION_INFO) as Education[]).map((k) => {
          const info = EDUCATION_INFO[k];
          return (
            <button
              key={k}
              onClick={() => setEdu(k)}
              className={`w-full text-left rounded-xl p-3 border ${edu === k ? "border-[#FFD166] bg-[#FFD166]/10" : "border-white/10 bg-[#141B2D]"}`}
            >
              <span className="font-bold">{info.name}</span>
              <span className="block text-xs text-slate-400">
                {info.desc}
                {info.years > 0 ? `／${info.years}年間` : ""}
                {info.cost > 0
                  ? `／学費 ${Math.round(info.cost / 10000)}万円`
                  : ""}
              </span>
            </button>
          );
        })}
      </div>
      {EDUCATION_INFO[edu].cost > 0 && (
        <label className="flex items-center gap-2 text-sm mb-5">
          <input
            type="checkbox"
            checked={loan}
            onChange={(e) => setLoan(e.target.checked)}
            className="w-4 h-4"
          />
          資金が足りない分は奨学金・教育ローンを使う
        </label>
      )}
      <div className="flex items-center gap-3 mb-4">
        <Avatar s={{ ...s, avatar }} size={64} />
        <p className="text-sm text-slate-400">
          不利な環境でも、スロットと選択次第で大逆転できます。
        </p>
      </div>
      <button
        data-testid="start-life"
        disabled={!revealed}
        className="w-full rounded-2xl bg-gradient-to-r from-[#FFD166] to-[#FF9F1C] text-black py-4 font-black text-lg disabled:opacity-40"
        onClick={() => {
          // rename via fresh game state patch
          useStore.setState((st) => ({
            game: st.game
              ? { ...st.game, name: name.trim() || "プレイヤー", avatar }
              : st.game,
          }));
          chooseEdu(edu, loan);
        }}
      >
        人生スタート
      </button>
      <button
        className="w-full mt-3 text-slate-400 text-sm"
        onClick={() => setScreen("title")}
      >
        タイトルへ戻る
      </button>
    </div>
  );
}
