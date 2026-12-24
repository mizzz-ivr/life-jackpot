import type { LifeEvent } from "./types";

export type EventTier = "normal" | "rare" | "ultra";

/** Presentation tier for the event modal (S4): rarity + special categories. */
export function eventTier(e: LifeEvent): EventTier {
  if (e.rarity >= 4) return "ultra";
  if (
    e.rarity >= 3 ||
    e.category === "確変" ||
    e.category === "特殊" ||
    e.category === "幸運" ||
    e.category === "逆転"
  )
    return "rare";
  return "normal";
}
export const EVENT_TIER_LABEL: Record<EventTier, string> = {
  normal: "通常イベント",
  rare: "★レアイベント",
  ultra: "★★激レアイベント",
};
