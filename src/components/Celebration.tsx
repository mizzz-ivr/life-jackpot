"use client";
import { useEffect } from "react";
import confetti from "canvas-confetti";
import { useStore, type Celebration } from "@/stores/gameStore";
import { audio } from "@/lib/audio";
import { getEffectPlan, type EffectSound } from "@/lib/effects";
import { SCENES } from "@/lib/scenes";

const RAINBOW = ["#FFD166", "#FF365D", "#37E7FF", "#A970FF", "#39E58C"];
const GOLD = ["#FFD166", "#FF9F1C", "#FFF3B0"];

const KIND_STYLE: Record<
  Celebration["kind"],
  { emoji: string; titleClass: string; confetti: string[] | null }
> = {
  kakuhen: {
    emoji: "🌈",
    titleClass:
      "text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-yellow-300 to-cyan-300",
    confetti: RAINBOW,
  },
  mode: {
    emoji: "🔥",
    titleClass: "text-[#A970FF]",
    confetti: ["#A970FF", "#FFD166"],
  },
  jackpot: { emoji: "🎰", titleClass: "text-[#FFD166]", confetti: GOLD },
  super: {
    emoji: "👑",
    titleClass:
      "text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-yellow-300 to-cyan-300",
    confetti: RAINBOW,
  },
  marriage: {
    emoji: "💍",
    titleClass: "text-[#FF6B9D]",
    confetti: ["#FF6B9D", "#FFD166", "#FFFFFF"],
  },
  bankrupt: { emoji: "💸", titleClass: "text-[#FF365D]", confetti: null },
  promotion: {
    emoji: "🚀",
    titleClass: "text-[#37E7FF]",
    confetti: ["#37E7FF", "#FFD166"],
  },
  modeEnd: { emoji: "🌙", titleClass: "text-slate-200", confetti: null },
  scene: { emoji: "✨", titleClass: "text-[#FFD166]", confetti: GOLD },
};

function playSound(sound: EffectSound): void {
  switch (sound) {
    case "jackpot":
      audio.jackpot();
      break;
    case "bigWin":
      audio.bigWin();
      break;
    case "win":
      audio.win();
      break;
    case "coin":
      audio.coin();
      break;
    case "kakuhen":
      audio.kakuhen();
      break;
    case "rush":
      audio.rush();
      break;
    case "levelup":
      audio.levelup();
      break;
    case "trouble":
      audio.trouble();
      break;
    case "rareEvent":
      audio.rareEvent();
      break;
    case "ultraEvent":
      audio.ultraEvent();
      break;
    case "modeEnd":
      audio.modeEnd();
      break;
    case "heartbeat":
      audio.heartbeat();
      break;
    default:
      break;
  }
}

export default function CelebrationOverlay() {
  const { celebration, dismissCelebration, settings } = useStore();
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const simple = settings.simpleFx || reduced;

  useEffect(() => {
    if (!celebration) return;
    const plan = getEffectPlan(celebration.pattern);
    const scene = celebration.scene ? SCENES[celebration.scene] : null;
    const scenePlan = scene ? getEffectPlan(scene.plan) : null;
    const sound = plan?.sound ?? scenePlan?.sound;
    if (sound) playSound(sound);
    else if (celebration.kind === "kakuhen") audio.kakuhen();
    else if (celebration.kind === "super" || celebration.kind === "jackpot")
      audio.jackpot();
    else if (celebration.kind === "mode") audio.rush();
    else if (celebration.kind === "modeEnd") audio.modeEnd();
    else if (celebration.kind === "bankrupt") audio.trouble();
    else audio.levelup();
    if (
      settings.vibration &&
      typeof navigator !== "undefined" &&
      navigator.vibrate
    )
      navigator.vibrate(celebration.kind === "bankrupt" ? [60, 40, 60] : 40);
    const colors =
      plan?.confetti?.colors ??
      scenePlan?.confetti?.colors ??
      KIND_STYLE[celebration.kind].confetti;
    const count =
      plan?.confetti?.count ?? scenePlan?.confetti?.count ?? (colors ? 130 : 0);
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (colors && count > 0 && !simple) {
      confetti({
        particleCount: count,
        spread: 110,
        origin: { y: 0.45 },
        colors,
      });
      if (count >= 200)
        timers.push(
          setTimeout(
            () =>
              confetti({
                particleCount: 140,
                spread: 140,
                origin: { y: 0.35 },
                colors,
              }),
            280,
          ),
        );
    }
    const base = plan?.duration ?? scenePlan?.duration ?? 1900;
    timers.push(
      setTimeout(dismissCelebration, (simple ? 1100 : base) / settings.speed),
    );
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [celebration]);

  if (!celebration) return null;
  const st = KIND_STYLE[celebration.kind];
  const scene = celebration.scene ? SCENES[celebration.scene] : null;
  const plan = getEffectPlan(celebration.pattern);
  const dramatic =
    celebration.kind === "kakuhen" ||
    celebration.kind === "super" ||
    celebration.kind === "bankrupt" ||
    !!scene;
  return (
    <div
      className={`fixed inset-0 z-[60] flex items-center justify-center bg-black/70 ${dramatic && !simple ? "animate-[celebFlash_0.5s_ease-out]" : ""}`}
      onClick={dismissCelebration}
      data-testid="celebration"
      role="presentation"
    >
      {plan?.flash && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: plan.flash }}
        />
      )}
      <div
        className={`text-center px-6 relative ${!simple ? "animate-[celebPop_0.45s_cubic-bezier(0.2,1.6,0.4,1)]" : ""} ${celebration.kind === "bankrupt" && !simple ? "animate-[celebShake_0.5s_ease-in-out]" : ""}`}
      >
        {scene ? (
          <div
            className={`mx-auto mb-4 w-56 rounded-3xl bg-gradient-to-b ${scene.grad} border border-white/25 p-6 shadow-[0_0_45px_rgba(255,209,102,0.3)]`}
          >
            <p className="text-7xl">{scene.art}</p>
            <p className="font-black mt-3 text-white">{scene.title}</p>
          </div>
        ) : (
          <p className="text-6xl mb-3">{st.emoji}</p>
        )}
        <p
          className={`text-4xl sm:text-5xl font-black tracking-wide drop-shadow-[0_0_25px_rgba(255,209,102,0.45)] ${st.titleClass}`}
        >
          {celebration.title}
        </p>
        <p className="text-slate-200 font-bold mt-3">{celebration.sub}</p>
        <p className="text-[11px] text-slate-400 mt-6">
          タップで閉じる（自動でも閉じます）
        </p>
      </div>
    </div>
  );
}
