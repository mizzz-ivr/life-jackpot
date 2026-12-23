import type { GameState } from "@/game/types";
import { netWorth } from "@/game/types";

const SKINS = [
  "#FFD166",
  "#37E7FF",
  "#FF6B9D",
  "#39E58C",
  "#A970FF",
  "#FF8A3D",
];
export function bgFor(s: GameState): { name: string; grad: string } {
  const nw = netWorth(s.assets);
  if (s.jobId === "astronaut" || s.jobId === "space-king")
    return { name: "宇宙", grad: "from-indigo-950 via-purple-900 to-black" };
  if (s.jobId === "pm" || s.jobId === "minister" || s.jobId === "diet")
    return { name: "国会", grad: "from-slate-800 via-blue-950 to-slate-900" };
  if (s.jobId === "doctor" || s.jobId === "surgeon" || s.jobId === "nurse")
    return { name: "病院", grad: "from-cyan-950 via-teal-900 to-slate-900" };
  if (s.jobId === "youtuber" || s.jobId === "streamer" || s.jobId === "vtuber")
    return {
      name: "配信部屋",
      grad: "from-fuchsia-950 via-purple-900 to-slate-900",
    };
  if (nw >= 1000000000)
    return {
      name: "海外リゾート",
      grad: "from-sky-900 via-cyan-800 to-slate-900",
    };
  if (nw >= 100000000)
    return {
      name: "タワーマンション",
      grad: "from-slate-800 via-indigo-950 to-slate-900",
    };
  if (nw >= 10000000)
    return { name: "豪邸", grad: "from-amber-950 via-yellow-900 to-slate-900" };
  if (s.jobId !== "unemployed" && s.jobId !== "retired")
    return { name: "オフィス", grad: "from-slate-800 via-slate-900 to-black" };
  if (s.age < 25)
    return { name: "学校", grad: "from-sky-950 via-blue-900 to-slate-900" };
  return { name: "ワンルーム", grad: "from-slate-800 via-slate-900 to-black" };
}

export default function Avatar({
  s,
  size = 76,
}: {
  s: GameState;
  size?: number;
}) {
  const skin = SKINS[s.avatar % SKINS.length];
  const old = s.age >= 60;
  const rich = netWorth(s.assets) >= 100000000;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-label="アバター">
      <circle
        cx="50"
        cy="50"
        r="47"
        fill="#141B2D"
        stroke={skin}
        strokeWidth="3"
      />
      <circle cx="50" cy="40" r="17" fill="#F2C894" />
      <path
        d={`M33 40 a17 17 0 0 1 34 0 l0 -6 a17 10 0 0 0 -34 0 Z`}
        fill={old ? "#D7DCE6" : "#3A2E28"}
      />
      {old && (
        <path d="M38 52 q12 10 24 0 l-3 10 q-9 5 -18 0 Z" fill="#D7DCE6" />
      )}
      <circle cx="43" cy="41" r="2.4" fill="#141B2D" />
      <circle cx="57" cy="41" r="2.4" fill="#141B2D" />
      <path
        d="M44 50 q6 4 12 0"
        stroke="#141B2D"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M24 92 q4 -22 26 -22 q22 0 26 22 Z"
        fill={rich ? "#FFD166" : skin}
      />
      {s.jobId === "doctor" || s.jobId === "surgeon" ? (
        <path
          d="M24 92 q4 -22 26 -22 q22 0 26 22 Z"
          fill="#F8FAFC"
          opacity="0.85"
        />
      ) : null}
      {s.jobId === "god" ? (
        <circle
          cx="50"
          cy="14"
          r="6"
          fill="none"
          stroke="#FFD166"
          strokeWidth="3"
        />
      ) : null}
    </svg>
  );
}
