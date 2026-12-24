"use client";
import { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import SymbolIcon, { SYMBOL_STYLE } from "./SymbolIcon";
import { SYMBOLS } from "@/game/slot";
import { audio } from "@/lib/audio";
import type { PendingSpin } from "@/game/types";

export type FxLevel = "none" | "reach" | "freeze" | "rainbow";

export default function SlotMachine({
  spinning,
  pending,
  speed,
  simpleFx,
  onDone,
}: {
  spinning: boolean;
  pending: PendingSpin | null;
  speed: number;
  simpleFx: boolean;
  onDone: () => void;
}) {
  const [display, setDisplay] = useState<[string, string, string]>([
    "SEVEN",
    "SEVEN",
    "SEVEN",
  ]);
  const [stopped, setStopped] = useState(3);
  const [fx, setFx] = useState<FxLevel>("none");
  const [fxText, setFxText] = useState("");
  const doneRef = useRef(false);
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    if (!spinning || !pending) return;
    doneRef.current = false;
    setStopped(0);
    setFx("none");
    setFxText("");
    audio.reelStart();
    const fast = simpleFx || reduced;
    const base = fast ? 350 : 1100 / speed;
    const final = pending.symbols;
    const isBig = pending.outcome === "jackpot" || pending.outcome === "super";
    const isReach =
      final[0] === final[1] ||
      pending.outcome === "rush" ||
      pending.outcome === "triple" ||
      pending.outcome === "rare";
    const timers: ReturnType<typeof setTimeout>[] = [];
    const iv = setInterval(() => {
      setDisplay(
        (d) =>
          d.map((cur, i) =>
            i < stoppedRef.current
              ? cur
              : SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)],
          ) as [string, string, string],
      );
    }, 70);
    const stoppedRef = { current: 0 };
    const stopAt = (idx: number, delay: number) => {
      timers.push(
        setTimeout(() => {
          stoppedRef.current = idx + 1;
          setStopped(idx + 1);
          setDisplay((d) => {
            const n = [...d] as [string, string, string];
            n[idx] = final[idx];
            return n;
          });
          audio.reelStop();
          if (idx === 1 && isReach && !fast) {
            setFx("reach");
            audio.reach();
          }
          if (idx === 2) {
            clearInterval(iv);
            if (isBig && !fast) {
              setFx("freeze");
              audio.heartbeat();
              if (pending.outcome === "super") setFx("rainbow");
              setFxText(
                pending.cashDelta > 0 && pending.outcome === "jackpot"
                  ? "まだ、終わっちゃいない。"
                  : "",
              );
              timers.push(setTimeout(() => finish(), 900 / speed));
            } else finish();
          }
        }, delay),
      );
    };
    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      if (isBig) {
        audio.jackpot();
        if (!reduced && !simpleFx) {
          confetti({
            particleCount: 180,
            spread: 100,
            origin: { y: 0.5 },
            colors: ["#FFD166", "#FF365D", "#37E7FF", "#A970FF"],
          });
          setTimeout(
            () =>
              confetti({ particleCount: 120, spread: 130, origin: { y: 0.4 } }),
            250,
          );
        }
      } else if (pending.cashDelta > 0) {
        audio.win();
        audio.coin();
      } else if (pending.outcome === "trouble") audio.trouble();
      setFx("none");
      onDone();
    };
    stopAt(0, base);
    stopAt(1, base + (fast ? 150 : 450 / speed));
    stopAt(2, base + (fast ? 300 : (isReach ? 1400 : 800) / speed));
    return () => {
      clearInterval(iv);
      timers.forEach(clearTimeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinning, pending?.spinId]);

  const rankColor =
    pending && stopped === 3
      ? pending.rank === "LEGENDARY"
        ? "text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-yellow-300 to-cyan-300"
        : pending.rank === "PREMIUM"
          ? "text-[#FFD166]"
          : pending.rank === "SUPER HOT"
            ? "text-[#FF365D]"
            : "text-[#37E7FF]"
      : "text-white";

  return (
    <div
      className={`relative rounded-3xl border-4 ${fx === "rainbow" ? "border-fuchsia-400 shadow-[0_0_60px_#FF5DF2]" : fx === "freeze" ? "border-white shadow-[0_0_50px_#fff]" : "border-[#FFD166]/70 shadow-[0_0_40px_rgba(255,209,102,0.25)]"} bg-gradient-to-b from-[#1B2542] to-[#0D1322] p-3 transition-shadow`}
      data-testid="slot-machine"
    >
      <div className="text-center mb-2">
        <span
          className="font-black tracking-widest text-[#FFD166] text-lg"
          style={{ fontFamily: "Orbitron, sans-serif" }}
        >
          LIFE JACKPOT
        </span>
      </div>
      {fx !== "none" && (
        <div
          className={`absolute inset-0 z-20 flex items-center justify-center rounded-3xl ${fx === "freeze" ? "bg-black/70" : "bg-black/30"}`}
        >
          <p className="text-2xl font-black text-white animate-pulse">
            {fx === "reach" ? "リーチ！" : fxText || "……！"}
          </p>
        </div>
      )}
      <div className="relative grid grid-cols-3 gap-2">
        <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-1 bg-[#FF365D]/70 z-10 pointer-events-none" />
        {display.map((sym, i) => (
          <div
            key={i}
            className={`relative overflow-hidden rounded-xl bg-[#F8FAFC] aspect-[3/4] flex flex-col items-center justify-center ${spinning && stopped <= i ? "animate-[reelblur_0.12s_linear_infinite]" : ""}`}
          >
            <span className="opacity-30 scale-75 -mb-2">
              <SymbolIcon
                id={
                  SYMBOLS[
                    (SYMBOLS.indexOf(sym as never) + SYMBOLS.length - 1) %
                      SYMBOLS.length
                  ]
                }
                size={34}
              />
            </span>
            <SymbolIcon id={sym} size={62} />
            <span
              className="text-[10px] font-bold"
              style={{ color: SYMBOL_STYLE[sym]?.color }}
            >
              {sym}
            </span>
            <span className="opacity-30 scale-75 -mt-1">
              <SymbolIcon
                id={
                  SYMBOLS[(SYMBOLS.indexOf(sym as never) + 1) % SYMBOLS.length]
                }
                size={34}
              />
            </span>
          </div>
        ))}
      </div>
      <div className="h-9 mt-2 flex items-center justify-center">
        {pending && stopped === 3 && !spinning ? (
          <p
            className={`text-lg font-black ${rankColor}`}
            data-testid="spin-result"
          >
            {pending.label}{" "}
            {pending.cashDelta !== 0 && (
              <span>
                {pending.cashDelta > 0 ? "+" : ""}
                {Math.round(pending.cashDelta / 10000).toLocaleString()}万円
              </span>
            )}
          </p>
        ) : spinning ? (
          <p className="text-sm text-[#37E7FF] font-bold animate-pulse">
            回転中…
          </p>
        ) : (
          <p className="text-sm text-slate-400">SPINで1年が進む</p>
        )}
      </div>
      <style jsx>{`
        @keyframes reelblur {
          0% {
            transform: translateY(-2px);
            filter: blur(1.5px);
          }
          100% {
            transform: translateY(2px);
            filter: blur(1.5px);
          }
        }
      `}</style>
    </div>
  );
}
