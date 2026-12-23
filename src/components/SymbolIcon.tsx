export const SYMBOL_STYLE: Record<string, { label: string; color: string }> = {
  MONEY: { label: "金", color: "#39E58C" },
  KNOWLEDGE: { label: "知", color: "#37E7FF" },
  POWER: { label: "力", color: "#FF8A3D" },
  LOVE: { label: "愛", color: "#FF6B9D" },
  NETWORK: { label: "縁", color: "#A970FF" },
  FAME: { label: "星", color: "#FFE066" },
  CAREER: { label: "職", color: "#6BCBFF" },
  HOUSE: { label: "家", color: "#C89B6D" },
  DIAMOND: { label: "宝", color: "#9FF3FF" },
  FIRE: { label: "炎", color: "#FF365D" },
  SEVEN: { label: "7", color: "#FFD166" },
  SKULL: { label: "凶", color: "#9AA3B2" },
  WILD: { label: "W", color: "#FF5DF2" },
};

export default function SymbolIcon({
  id,
  size = 56,
}: {
  id: string;
  size?: number;
}) {
  const st = SYMBOL_STYLE[id] ?? { label: "?", color: "#fff" };
  const c = st.color;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label={id}
    >
      <defs>
        <radialGradient id={`g-${id}`} cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.35" />
          <stop offset="45%" stopColor={c} stopOpacity="0.85" />
          <stop offset="100%" stopColor="#141B2D" stopOpacity="0.9" />
        </radialGradient>
      </defs>
      {id === "SEVEN" ? (
        <text
          x="32"
          y="48"
          textAnchor="middle"
          fontSize="44"
          fontWeight="900"
          fill={c}
          stroke="#7A4d00"
          strokeWidth="1.5"
        >
          7
        </text>
      ) : id === "WILD" ? (
        <>
          <polygon
            points="32,4 39,24 60,24 43,37 49,58 32,45 15,58 21,37 4,24 25,24"
            fill={`url(#g-${id})`}
            stroke={c}
            strokeWidth="2"
          />
          <text
            x="32"
            y="40"
            textAnchor="middle"
            fontSize="18"
            fontWeight="900"
            fill="#fff"
          >
            W
          </text>
        </>
      ) : id === "DIAMOND" ? (
        <polygon
          points="16,22 48,22 58,32 32,58 6,32"
          fill={`url(#g-${id})`}
          stroke={c}
          strokeWidth="2"
        />
      ) : id === "SKULL" ? (
        <>
          <circle
            cx="32"
            cy="28"
            r="17"
            fill="#2A3247"
            stroke={c}
            strokeWidth="2"
          />
          <circle cx="25" cy="28" r="4.5" fill="#090D1A" />
          <circle cx="39" cy="28" r="4.5" fill="#090D1A" />
          <rect
            x="25"
            y="42"
            width="14"
            height="7"
            rx="2"
            fill="#2A3247"
            stroke={c}
          />
        </>
      ) : id === "FIRE" ? (
        <path
          d="M32 4 C38 16 50 22 50 38 A18 18 0 1 1 14 38 C14 22 26 16 32 4 Z"
          fill={`url(#g-${id})`}
          stroke={c}
          strokeWidth="2"
        />
      ) : id === "LOVE" ? (
        <path
          d="M32 56 C10 40 6 24 16 15 C24 8 32 14 32 22 C32 14 40 8 48 15 C58 24 54 40 32 56Z"
          fill={`url(#g-${id})`}
          stroke={c}
          strokeWidth="2"
        />
      ) : id === "HOUSE" ? (
        <>
          <polygon points="8,32 32,12 56,32" fill={c} />
          <rect
            x="16"
            y="32"
            width="32"
            height="22"
            fill={`url(#g-${id})`}
            stroke={c}
            strokeWidth="2"
          />
          <rect x="27" y="40" width="10" height="14" fill="#090D1A" />
        </>
      ) : (
        <>
          <circle
            cx="32"
            cy="32"
            r="26"
            fill={`url(#g-${id})`}
            stroke={c}
            strokeWidth="2.5"
          />
          <text
            x="32"
            y="44"
            textAnchor="middle"
            fontSize="26"
            fontWeight="900"
            fill="#fff"
          >
            {st.label}
          </text>
        </>
      )}
    </svg>
  );
}
