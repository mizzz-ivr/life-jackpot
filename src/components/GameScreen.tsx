"use client";
import { useEffect } from "react";
import {
  User,
  Briefcase,
  Heart,
  Wallet,
  History,
  FastForward,
  Gauge,
} from "lucide-react";
import { useStore } from "@/stores/gameStore";
import { netWorth } from "@/game/types";
import { POLICY_INFO } from "@/game/slot";
import type { Policy } from "@/game/types";
import SlotMachine from "./SlotMachine";
import Avatar, { bgFor } from "./Avatar";
import Sheets from "./Sheets";
import { fmtYen } from "@/lib/share";
import { audio } from "@/lib/audio";
import { EVENT_MAP } from "@/data/events";

export default function GameScreen() {
  const {
    game: s,
    spinning,
    spin,
    finishSpinAnimation,
    setPolicy,
    lastEvent,
    chooseEvent,
    lastEventResult,
    dismissEvent,
    setSheet,
    settings,
    updateSettings,
    setScreen,
  } = useStore();

  useEffect(() => {
    if (!s) return;
    audio.bgmVolume = settings.bgmVolume;
    audio.seVolume = settings.seVolume;
    audio.muted = settings.muted;
    audio.startBgm(
      s.mode ? "rush" : netWorth(s.assets) < 0 ? "pinch" : "normal",
    );
  }, [settings, s?.mode?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!s)
    return (
      <div className="p-6 text-center">
        セーブデータがありません。
        <button className="underline" onClick={() => setScreen("title")}>
          タイトルへ
        </button>
      </div>
    );
  const bg = bgFor(s);
  const ev =
    lastEvent ??
    (s.pendingEventId ? (EVENT_MAP.get(s.pendingEventId) ?? null) : null);
  const inRush = s.mode?.id === "rush" || s.mode?.id === "super-rush";

  return (
    <div className="min-h-dvh max-w-6xl mx-auto px-3 sm:px-5 pb-24 lg:pb-6">
      {/* HUD */}
      <header className="sticky top-0 z-30 bg-[#090D1A]/90 backdrop-blur py-2">
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="font-black text-lg whitespace-nowrap">
            {s.age}歳
          </span>
          <span className="truncate text-slate-300">{s.jobTitle}</span>
          <span className="font-bold text-[#39E58C] whitespace-nowrap">
            {fmtYen(s.assets.cash)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
          <span>
            純資産 <b className="text-white">{fmtYen(netWorth(s.assets))}</b>
          </span>
          <span>
            年収 <b className="text-white">{fmtYen(s.assets.salary)}</b>
          </span>
          <span>シード {s.seed}</span>
        </div>
        <div className="h-1.5 mt-1 rounded bg-white/10 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#37E7FF] to-[#FFD166]"
            style={{ width: `${((s.age - 18) / 62) * 100}%` }}
          />
        </div>
      </header>

      <div className="lg:grid lg:grid-cols-[280px_1fr_280px] lg:gap-5">
        {/* left: status (desktop) / compact */}
        <aside className="hidden lg:block rounded-3xl bg-[#141B2D] p-4 h-fit">
          <div className="flex flex-col items-center">
            <Avatar s={s} size={110} />
            <p className="font-black mt-2">{s.name}</p>
            <p className="text-xs text-slate-400">{bg.name}</p>
          </div>
          <MiniStats />
        </aside>

        <main>
          <div
            className={`rounded-3xl bg-gradient-to-b ${bg.grad} border border-white/10 p-3 flex items-center gap-3 mb-3`}
          >
            <div className="lg:hidden">
              <Avatar s={s} size={60} />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-300">
                {bg.name}／{s.name}
              </p>
              {s.mode ? (
                <p
                  className={`font-black ${inRush ? "text-[#FFD166]" : "text-[#A970FF]"}`}
                >
                  {s.mode.name} 残り{s.mode.remaining}年
                </p>
              ) : (
                <p className="font-bold text-slate-200">通常モード</p>
              )}
              <p className="text-xs text-slate-300 line-clamp-2">
                {s.lastEventText}
              </p>
            </div>
            <div className="ml-auto text-right shrink-0">
              <p className="text-[10px] text-slate-400">幸福度</p>
              <p className="font-black">{s.stats.happiness}</p>
              <p className="text-[10px] text-slate-400">健康</p>
              <p className="font-black">{s.stats.health}</p>
            </div>
          </div>

          <SlotMachine
            spinning={spinning}
            pending={s.pendingSpin}
            speed={settings.speed}
            simpleFx={settings.simpleFx}
            onDone={finishSpinAnimation}
          />

          {/* policy */}
          <div className="mt-3">
            <div
              className="flex gap-1.5 overflow-x-auto pb-1"
              role="tablist"
              aria-label="行動方針"
            >
              {(Object.keys(POLICY_INFO) as Policy[]).map((p) => (
                <button
                  key={p}
                  data-testid={`policy-${p}`}
                  onClick={() => {
                    setPolicy(p);
                    audio.click();
                  }}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-bold border ${s.policy === p ? "bg-[#FFD166] text-black border-[#FFD166]" : "bg-[#141B2D] border-white/15 text-slate-200"}`}
                >
                  {POLICY_INFO[p].name}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {POLICY_INFO[s.policy].desc}（リスク：{POLICY_INFO[s.policy].risk}
              ）
            </p>
          </div>

          <div className="flex items-center gap-2 mt-3">
            <button
              data-testid="spin"
              disabled={spinning || !!ev || s.gameOver}
              onClick={() => {
                audio.init();
                spin();
              }}
              className="flex-1 rounded-full bg-gradient-to-b from-[#FF5D7A] to-[#FF365D] py-4 text-2xl font-black tracking-widest shadow-[0_6px_0_#8f1230,0_0_35px_rgba(255,54,93,0.45)] active:translate-y-1 active:shadow-none disabled:opacity-40 disabled:shadow-none"
            >
              SPIN
            </button>
            <button
              aria-label="速度切替"
              className="rounded-full bg-[#141B2D] border border-white/15 p-3"
              onClick={() =>
                updateSettings({ speed: settings.speed === 1 ? 2 : 1 })
              }
            >
              <Gauge
                size={20}
                className={
                  settings.speed === 2 ? "text-[#FFD166]" : "text-slate-300"
                }
              />
            </button>
            <button
              aria-label="簡易演出切替"
              className="rounded-full bg-[#141B2D] border border-white/15 p-3"
              onClick={() => updateSettings({ simpleFx: !settings.simpleFx })}
            >
              <FastForward
                size={20}
                className={
                  settings.simpleFx ? "text-[#FFD166]" : "text-slate-300"
                }
              />
            </button>
          </div>
          <p className="text-center text-[11px] text-slate-500 mt-2">
            残り{Math.max(0, 80 - s.age)}年／スピン{s.spins}回／JACKPOT{" "}
            {s.jackpots}回
          </p>
        </main>

        {/* right: history (desktop) */}
        <aside className="hidden lg:block rounded-3xl bg-[#141B2D] p-4 h-fit max-h-[70vh] overflow-y-auto">
          <h3 className="font-black mb-2">人生履歴</h3>
          {[...s.history]
            .reverse()
            .slice(0, 30)
            .map((h, i) => (
              <p key={i} className="text-xs border-b border-white/5 py-1">
                <span className="text-[#37E7FF] font-bold mr-1">{h.age}歳</span>
                {h.text}
              </p>
            ))}
        </aside>
      </div>

      {/* bottom nav */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-30 bg-[#0D1322]/95 backdrop-blur border-t border-white/10 lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="grid grid-cols-5 max-w-lg mx-auto">
          {(
            [
              ["person", User, "人物"],
              ["job", Briefcase, "仕事"],
              ["family", Heart, "家族"],
              ["assets", Wallet, "資産"],
              ["history", History, "履歴"],
            ] as const
          ).map(([key, Icon, label]) => (
            <button
              key={key}
              onClick={() => setSheet(key)}
              className="flex flex-col items-center py-2 text-[11px] text-slate-300 active:text-[#FFD166]"
            >
              <Icon size={20} />
              {label}
            </button>
          ))}
        </div>
      </nav>
      <div className="hidden lg:flex gap-2 justify-center mt-4">
        {(
          [
            ["person", "人物"],
            ["job", "仕事"],
            ["family", "家族"],
            ["assets", "資産"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setSheet(key)}
            className="rounded-full bg-[#141B2D] border border-white/15 px-4 py-2 font-bold text-sm"
          >
            {label}
          </button>
        ))}
      </div>

      <Sheets />

      {/* Event modal */}
      {ev && !spinning && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-3"
          data-testid="event-modal"
        >
          <div className="w-full max-w-md rounded-3xl bg-[#141B2D] border border-[#A970FF]/50 p-5 max-h-[85vh] overflow-y-auto">
            <p className="text-xs font-bold text-[#A970FF]">
              {ev.category}イベント／レアリティ {ev.rarity}
            </p>
            <h3 className="text-xl font-black mt-1 mb-2">{ev.title}</h3>
            {!lastEventResult ? (
              <>
                <p className="text-sm text-slate-300 mb-4">{ev.desc}</p>
                <div className="space-y-2">
                  {ev.choices.map((c, i) => (
                    <button
                      key={i}
                      disabled={c.cost !== undefined && s.assets.cash < c.cost}
                      onClick={() => chooseEvent(i)}
                      className="w-full text-left rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 p-3 disabled:opacity-40"
                    >
                      <span className="font-bold block">{c.label}</span>
                      <span className="text-xs text-slate-400 block">
                        {c.desc}
                      </span>
                      <span className="text-xs text-[#FFD166]">
                        {c.cost
                          ? `費用 ${Math.round(c.cost / 10000)}万円　`
                          : ""}
                        {c.successRate !== undefined
                          ? `成功率 ${Math.round(c.successRate * 100)}%`
                          : ""}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <p
                  className="text-sm text-slate-200 mb-4"
                  data-testid="event-result"
                >
                  {lastEventResult}
                </p>
                <button
                  className="w-full rounded-xl bg-[#FFD166] text-black font-black py-3"
                  onClick={dismissEvent}
                >
                  次へ進む
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {process.env.NODE_ENV === "development" && <DebugPanel />}
    </div>
  );
}

function MiniStats() {
  const s = useStore((st) => st.game);
  if (!s) return null;
  const labels: [string, number][] = [
    ["知力", s.stats.intelligence],
    ["体力", s.stats.stamina],
    ["魅力", s.stats.charm],
    ["人脈", s.stats.network],
    ["運", s.stats.luck],
    ["知名度", s.stats.fame],
    ["行動力", s.stats.action],
    ["ストレス", s.stats.stress],
  ];
  return (
    <div className="mt-3 space-y-1.5">
      {labels.map(([k, v]) => (
        <div key={k} className="flex items-center gap-2 text-xs">
          <span className="w-12">{k}</span>
          <div className="flex-1 h-2 rounded bg-white/10 overflow-hidden">
            <div className="h-full bg-[#37E7FF]" style={{ width: `${v}%` }} />
          </div>
          <b>{v}</b>
        </div>
      ))}
    </div>
  );
}

function DebugPanel() {
  const { game: s } = useStore();
  if (!s) return null;
  const patch = (fn: (g: NonNullable<typeof s>) => void) => {
    useStore.setState((st) => {
      if (!st.game) return st;
      const g = structuredClone(st.game);
      fn(g);
      return { game: g };
    });
  };
  return (
    <details className="mt-6 rounded-xl bg-red-950/40 border border-red-500/40 p-3 text-xs">
      <summary className="font-bold text-red-300">
        開発用デバッグ（本番では表示されません）
      </summary>
      <div className="flex flex-wrap gap-2 mt-2">
        <button
          className="bg-white/10 rounded px-2 py-1"
          onClick={() =>
            patch((g) => {
              g.assets.cash += 100000000;
            })
          }
        >
          所持金+1億
        </button>
        <button
          className="bg-white/10 rounded px-2 py-1"
          onClick={() =>
            patch((g) => {
              g.age = Math.min(79, g.age + 10);
            })
          }
        >
          年齢+10
        </button>
        <button
          className="bg-white/10 rounded px-2 py-1"
          onClick={() =>
            patch((g) => {
              g.mode = { id: "rush", name: "人生絶頂RUSH", remaining: 5 };
            })
          }
        >
          RUSH突入
        </button>
        <button
          className="bg-white/10 rounded px-2 py-1"
          onClick={() =>
            patch((g) => {
              g.stats.luck = 100;
              g.stats.intelligence = 100;
              g.stats.charm = 100;
              g.stats.network = 100;
              g.stats.stamina = 100;
              g.stats.action = 100;
              g.stats.fame = 100;
            })
          }
        >
          能力ALL100
        </button>
        <button
          className="bg-white/10 rounded px-2 py-1"
          onClick={() =>
            patch((g) => {
              g.age = 79;
            })
          }
        >
          79歳へ
        </button>
      </div>
      <pre className="mt-2 overflow-x-auto text-[10px] text-slate-400">
        {JSON.stringify(
          { age: s.age, cash: s.assets.cash, job: s.jobId, rng: s.rngState },
          null,
          1,
        )}
      </pre>
    </details>
  );
}
