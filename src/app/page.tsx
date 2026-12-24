"use client";
import { useEffect, useState } from "react";
import { useStore } from "@/stores/gameStore";
import { TitleScreen, CreationScreen } from "@/components/TitleCreation";
import GameScreen from "@/components/GameScreen";
import {
  ResultScreen,
  CollectionsScreen,
  SettingsScreen,
  HowtoScreen,
} from "@/components/ResultEtc";
import RankingScreen from "@/components/RankingScreen";
import { audio } from "@/lib/audio";

export default function Page() {
  const { screen, toast, setToast } = useStore();
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    const saved = useStore.getState().game;
    if (saved) {
      useStore.setState({
        screen: saved.gameOver
          ? "result"
          : saved.phase === "INITIAL_EVENT"
            ? "creation"
            : "game",
      });
    }
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(t);
  }, [toast, setToast]);
  useEffect(() => {
    const init = () => audio.init();
    window.addEventListener("pointerdown", init, { once: true });
    return () => window.removeEventListener("pointerdown", init);
  }, []);
  if (!mounted)
    return (
      <div className="min-h-dvh flex items-center justify-center text-[#FFD166] font-black">
        LOADING…
      </div>
    );
  return (
    <>
      {screen === "title" && <TitleScreen />}
      {screen === "creation" && <CreationScreen />}
      {screen === "game" && <GameScreen />}
      {screen === "result" && <ResultScreen />}
      {screen === "collections" && <CollectionsScreen />}
      {screen === "ranking" && <RankingScreen />}
      {screen === "settings" && <SettingsScreen />}
      {screen === "howto" && <HowtoScreen />}
      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[60] rounded-full bg-[#FFD166] text-black font-bold px-4 py-2 text-sm shadow-lg">
          {toast}
        </div>
      )}
    </>
  );
}
