// Original SVG character (2.0): chibi proportions, cel shading, bold outline.
// 10 expressions x 17+ job costumes x age stages. No external assets.
export type Expression =
  | "normal"
  | "happy"
  | "excited"
  | "sad"
  | "sick"
  | "rich"
  | "love"
  | "surprised"
  | "sleepy"
  | "determined";

export const EXPRESSIONS: Expression[] = [
  "normal",
  "happy",
  "excited",
  "sad",
  "sick",
  "rich",
  "love",
  "surprised",
  "sleepy",
  "determined",
];

export interface Costume {
  body: string;
  trim: string;
  emblem: string;
  hat: "none" | "crown" | "cap" | "helmet" | "chef" | "space" | "grad";
  label: string;
}
const C = (
  body: string,
  trim: string,
  emblem: string,
  hat: Costume["hat"],
  label: string,
): Costume => ({ body, trim, emblem, hat, label });

const COSTUMES: Record<string, Costume> = {
  casual: C("#37E7FF", "#0EA5C6", "★", "none", "私服"),
  student: C("#3B82F6", "#1D4ED8", "✎", "none", "学生服"),
  office: C("#334155", "#F8FAFC", "💼", "none", "スーツ"),
  doctor: C("#F8FAFC", "#0EA5C6", "✚", "none", "白衣"),
  pm: C("#1E293B", "#FFD166", "👑", "crown", "首相スーツ"),
  police: C("#1D4ED8", "#FFD166", "🛡", "cap", "制服"),
  chef: C("#FFF7ED", "#F97316", "🍳", "chef", "コック服"),
  construction: C("#F59E0B", "#78350F", "⛏", "helmet", "作業服"),
  lawyer: C("#312E81", "#E0E7FF", "⚖", "none", "法服"),
  athlete: C("#EF4444", "#FFFFFF", "🏅", "none", "ジャージ"),
  idol: C("#EC4899", "#FBCFE8", "🎤", "none", "ステージ衣装"),
  astronaut: C("#E2E8F0", "#F97316", "🚀", "space", "宇宙服"),
  teacher: C("#065F46", "#A7F3D0", "📚", "none", "教師服"),
  farmer: C("#84CC16", "#365314", "🌾", "cap", "農作業服"),
  artist: C("#7C3AED", "#DDD6FE", "🎨", "none", "アーティスト"),
  engineer: C("#0F766E", "#99F6E4", "💻", "none", "エンジニア"),
  pilot: C("#0C4A6E", "#FFD166", "✈", "cap", "パイロット"),
  firefighter: C("#B91C1C", "#FDE68A", "🔥", "helmet", "消防服"),
  king: C("#7C2D12", "#FFD166", "👑", "crown", "王者の装い"),
  retired: C("#78716C", "#E7E5E4", "🍵", "none", "隠居服"),
  grad: C("#111827", "#FFD166", "🎓", "grad", "アカデミックガウン"),
};

export function costumeForJob(jobId: string | null): Costume {
  if (!jobId) return COSTUMES.casual;
  if (
    [
      "doctor",
      "surgeon",
      "chief-doctor",
      "dentist",
      "vet",
      "pharmacist",
    ].includes(jobId)
  )
    return COSTUMES.doctor;
  if (jobId === "pm" || jobId === "god") return COSTUMES.king;
  if (["police", "detective", "soldier", "guard"].includes(jobId))
    return COSTUMES.police;
  if (["chef", "patissier", "sushi-chef"].includes(jobId)) return COSTUMES.chef;
  if (["construction", "carpenter", "electrician", "plumber"].includes(jobId))
    return COSTUMES.construction;
  if (["lawyer", "judge", "prosecutor"].includes(jobId)) return COSTUMES.lawyer;
  if (
    [
      "athlete",
      "progamer",
      "world-progamer",
      "soccer",
      "baseball",
      "mma",
    ].includes(jobId)
  )
    return COSTUMES.athlete;
  if (
    [
      "idol",
      "actor",
      "singer",
      "voice-actor",
      "world-director",
      "director",
      "model",
      "streamer",
      "vtuber",
    ].includes(jobId)
  )
    return COSTUMES.idol;
  if (["astronaut", "mars-pioneer", "space-entrepreneur"].includes(jobId))
    return COSTUMES.astronaut;
  if (
    [
      "teacher",
      "professor",
      "nobel-scientist",
      "researcher",
      "scientist",
    ].includes(jobId)
  )
    return COSTUMES.teacher;
  if (["farmer", "fisherman", "florist"].includes(jobId))
    return COSTUMES.farmer;
  if (
    ["artist", "manga", "novelist", "designer", "painter", "musician"].includes(
      jobId,
    )
  )
    return COSTUMES.artist;
  if (
    ["engineer", "programmer", "ai-mogul", "data-scientist", "it"].includes(
      jobId,
    )
  )
    return COSTUMES.engineer;
  if (["pilot", "ca", "train-driver"].includes(jobId)) return COSTUMES.pilot;
  if (["firefighter", "paramedic"].includes(jobId)) return COSTUMES.firefighter;
  if (jobId === "retired" || jobId === "pensioner") return COSTUMES.retired;
  if (["professor"].includes(jobId)) return COSTUMES.grad;
  if (
    [
      "founder",
      "ceo",
      "executive",
      "manager",
      "unicorn-founder",
      "global-ceo",
      "oil-king",
      "legend-investor",
      "investor",
      "trader",
      "banker",
    ].includes(jobId)
  )
    return COSTUMES.office;
  return COSTUMES.office;
}

const SKIN = ["#FFE3C2", "#FFD9AE", "#F5C396", "#E8A87C", "#C97B4A", "#8D5524"];
const HAIR = ["#2D2A32", "#5B3A29", "#8A5A2B", "#C9A227", "#B0B7C3", "#E8E8EC"];

function Eyes({ e, cx }: { e: Expression; cx: number }) {
  const y = 62;
  const dx = 13;
  const common = {
    stroke: "#2D2A32",
    strokeWidth: 3,
    fill: "none",
    strokeLinecap: "round" as const,
  };
  switch (e) {
    case "happy":
    case "excited":
      return (
        <g {...common}>
          <path
            d={`M ${cx - dx - 6} ${y} Q ${cx - dx} ${y - 7} ${cx - dx + 6} ${y}`}
          />
          <path
            d={`M ${cx + dx - 6} ${y} Q ${cx + dx} ${y - 7} ${cx + dx + 6} ${y}`}
          />
        </g>
      );
    case "sad":
    case "sick":
      return (
        <g {...common}>
          <path
            d={`M ${cx - dx - 6} ${y - 4} Q ${cx - dx} ${y + 3} ${cx - dx + 6} ${y - 4}`}
          />
          <path
            d={`M ${cx + dx - 6} ${y - 4} Q ${cx + dx} ${y + 3} ${cx + dx + 6} ${y - 4}`}
          />
        </g>
      );
    case "rich":
      return (
        <g fill="#E9B949" fontSize="15" fontWeight="900" textAnchor="middle">
          <text x={cx - dx} y={y + 5}>
            ★
          </text>
          <text x={cx + dx} y={y + 5}>
            ★
          </text>
        </g>
      );
    case "love":
      return (
        <g fill="#FF5D8F" fontSize="14" textAnchor="middle">
          <text x={cx - dx} y={y + 5}>
            ♥
          </text>
          <text x={cx + dx} y={y + 5}>
            ♥
          </text>
        </g>
      );
    case "sleepy":
      return (
        <g {...common}>
          <path d={`M ${cx - dx - 6} ${y + 2} L ${cx - dx + 6} ${y + 2}`} />
          <path d={`M ${cx + dx - 6} ${y + 2} L ${cx + dx + 6} ${y + 2}`} />
        </g>
      );
    case "surprised":
      return (
        <g fill="#2D2A32">
          <circle cx={cx - dx} cy={y} r="4.5" />
          <circle cx={cx + dx} cy={y} r="4.5" />
        </g>
      );
    default:
      return (
        <g fill="#2D2A32">
          <ellipse cx={cx - dx} cy={y} rx="3.4" ry="5" />
          <ellipse cx={cx + dx} cy={y} rx="3.4" ry="5" />
          <circle cx={cx - dx + 1.2} cy={y - 1.6} r="1.3" fill="#fff" />
          <circle cx={cx + dx + 1.2} cy={y - 1.6} r="1.3" fill="#fff" />
        </g>
      );
  }
}

function Mouth({ e, cx }: { e: Expression; cx: number }) {
  const y = 78;
  const common = {
    stroke: "#2D2A32",
    strokeWidth: 3,
    fill: "none",
    strokeLinecap: "round" as const,
  };
  switch (e) {
    case "happy":
    case "love":
      return (
        <path
          d={`M ${cx - 7} ${y - 2} Q ${cx} ${y + 7} ${cx + 7} ${y - 2}`}
          {...common}
        />
      );
    case "excited":
    case "rich":
      return (
        <path
          d={`M ${cx - 8} ${y - 3} Q ${cx} ${y + 12} ${cx + 8} ${y - 3} Z`}
          fill="#7F1D1D"
          stroke="#2D2A32"
          strokeWidth="2.5"
        />
      );
    case "sad":
    case "sick":
      return (
        <path
          d={`M ${cx - 7} ${y + 5} Q ${cx} ${y - 3} ${cx + 7} ${y + 5}`}
          {...common}
        />
      );
    case "surprised":
      return (
        <ellipse
          cx={cx}
          cy={y + 2}
          rx="4.5"
          ry="6"
          fill="#7F1D1D"
          stroke="#2D2A32"
          strokeWidth="2.5"
        />
      );
    case "sleepy":
      return (
        <ellipse
          cx={cx}
          cy={y + 2}
          rx="3.5"
          ry="4.5"
          fill="#7F1D1D"
          stroke="#2D2A32"
          strokeWidth="2.5"
        />
      );
    case "determined":
      return (
        <path d={`M ${cx - 7} ${y + 2} L ${cx + 7} ${y + 2}`} {...common} />
      );
    default:
      return (
        <path
          d={`M ${cx - 5} ${y} Q ${cx} ${y + 4} ${cx + 5} ${y}`}
          {...common}
        />
      );
  }
}

export default function Chara({
  age,
  jobId,
  expression = "normal",
  avatar = 0,
  size = 120,
}: {
  age: number;
  jobId: string | null;
  expression?: Expression;
  avatar?: number;
  size?: number;
}) {
  const costume = costumeForJob(jobId);
  const skin = SKIN[avatar % SKIN.length];
  const old = age >= 65;
  const hair = old ? "#D8D8DE" : HAIR[avatar % HAIR.length];
  const cx = 60;
  return (
    <svg
      viewBox="0 0 120 150"
      width={size}
      height={size * 1.25}
      role="img"
      aria-label="主人公"
      data-testid="chara"
    >
      {/* body / costume */}
      <path
        d="M28 148 L34 104 Q60 92 86 104 L92 148 Z"
        fill={costume.body}
        stroke="#23202B"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M52 100 L60 116 L68 100 L64 97 L60 104 L56 97 Z"
        fill={costume.trim}
        stroke="#23202B"
        strokeWidth="2"
      />
      <text x={cx} y={140} fontSize="15" textAnchor="middle">
        {costume.emblem}
      </text>
      {/* arms */}
      <path
        d="M33 108 Q22 122 26 134"
        fill="none"
        stroke="#23202B"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M87 108 Q98 122 94 134"
        fill="none"
        stroke="#23202B"
        strokeWidth="7"
        strokeLinecap="round"
      />
      {/* head */}
      <circle
        cx={cx}
        cy={58}
        r={34}
        fill={skin}
        stroke="#23202B"
        strokeWidth="3.5"
      />
      {/* hair by age stage */}
      {age < 20 ? (
        <path
          d="M26 56 Q24 22 60 20 Q96 22 94 56 Q84 34 60 33 Q36 34 26 56Z"
          fill={hair}
          stroke="#23202B"
          strokeWidth="3"
        />
      ) : age < 65 ? (
        <path
          d="M27 52 Q28 24 60 23 Q92 24 93 52 Q80 30 58 31 Q38 32 27 52Z"
          fill={hair}
          stroke="#23202B"
          strokeWidth="3"
        />
      ) : (
        <path
          d="M29 50 Q34 27 60 26 Q86 27 91 50 Q78 34 60 34 Q42 34 29 50Z"
          fill={hair}
          stroke="#23202B"
          strokeWidth="3"
        />
      )}
      {old && (
        <path
          d="M48 88 Q60 96 72 88 L70 98 Q60 102 50 98Z"
          fill="#E8E8EC"
          stroke="#23202B"
          strokeWidth="2"
        />
      )}
      {/* cheeks */}
      <ellipse
        cx={cx - 21}
        cy={74}
        rx="5.5"
        ry="3.4"
        fill="#FFB3C1"
        opacity="0.75"
      />
      <ellipse
        cx={cx + 21}
        cy={74}
        rx="5.5"
        ry="3.4"
        fill="#FFB3C1"
        opacity="0.75"
      />
      <Eyes e={expression} cx={cx} />
      <Mouth e={expression} cx={cx} />
      {/* hats */}
      {costume.hat === "crown" && (
        <path
          d="M38 26 L44 8 L54 20 L60 4 L66 20 L76 8 L82 26 Z"
          fill="#FFD166"
          stroke="#B45309"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}
      {costume.hat === "cap" && (
        <path
          d="M28 44 Q60 16 92 44 L92 38 Q60 12 28 38Z"
          fill={costume.body}
          stroke="#23202B"
          strokeWidth="3"
        />
      )}
      {costume.hat === "helmet" && (
        <path
          d="M26 46 Q28 16 60 15 Q92 16 94 46 L26 46Z"
          fill="#FBBF24"
          stroke="#23202B"
          strokeWidth="3"
        />
      )}
      {costume.hat === "chef" && (
        <path
          d="M36 30 Q30 8 46 10 Q50 0 60 6 Q70 0 74 10 Q90 8 84 30 Q60 22 36 30Z"
          fill="#FFFFFF"
          stroke="#23202B"
          strokeWidth="3"
        />
      )}
      {costume.hat === "space" && (
        <circle
          cx={cx}
          cy={56}
          r={41}
          fill="rgba(186,230,253,0.35)"
          stroke="#7DD3FC"
          strokeWidth="3"
        />
      )}
      {costume.hat === "grad" && (
        <path
          d="M24 34 L60 20 L96 34 L60 48Z"
          fill="#111827"
          stroke="#23202B"
          strokeWidth="3"
        />
      )}
    </svg>
  );
}

export function expressionForState(s: {
  stats: { health: number; happiness: number };
  assets: { cash: number; debt: number };
  mode: unknown;
  rush: unknown;
  gameOver: boolean;
}): Expression {
  if (s.gameOver) return s.assets.cash > 100_000_000 ? "rich" : "normal";
  if (s.rush) return "excited";
  if (s.mode) return "happy";
  if (s.assets.debt > 0) return "sad";
  if (s.stats.health < 30) return "sick";
  if (s.stats.happiness >= 75) return "happy";
  if (s.stats.happiness < 30) return "sad";
  return "normal";
}
