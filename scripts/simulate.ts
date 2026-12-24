// 10,000-play simulation across 7 strategies. Run: pnpm simulate [playsPerStrategy]
import {
  createGame,
  chooseEducation,
  commitSpin,
  commitBonusSpin,
  applySpin,
  applyBonusSpin,
  applyEventChoice,
  scoreGame,
  investStocks,
  buyProperty,
  takeJob,
  eligibleJobs,
} from "../src/game/engine";
import { netWorth } from "../src/game/types";
import type { GameState, Policy, Education } from "../src/game/types";

const PLAYS = Number(process.argv[2] ?? 10000);
const strategies: {
  name: string;
  policy: Policy;
  edu: Education;
  investPct: number;
  houseAt: number;
}[] = [
  {
    name: "ランダム",
    policy: "balance",
    edu: "university",
    investPct: 0,
    houseAt: 0,
  },
  {
    name: "バランス重視",
    policy: "balance",
    edu: "university",
    investPct: 0.1,
    houseAt: 15000000,
  },
  {
    name: "仕事重視",
    policy: "work",
    edu: "university",
    investPct: 0,
    houseAt: 20000000,
  },
  {
    name: "勉強重視",
    policy: "study",
    edu: "medical",
    investPct: 0,
    houseAt: 0,
  },
  {
    name: "恋愛重視",
    policy: "love",
    edu: "vocational",
    investPct: 0,
    houseAt: 10000000,
  },
  {
    name: "投資重視",
    policy: "invest",
    edu: "university",
    investPct: 0.35,
    houseAt: 0,
  },
  {
    name: "一攫千金重視",
    policy: "gamble",
    edu: "highschool",
    investPct: 0.1,
    houseAt: 0,
  },
];

function playOne(seed: string, st: (typeof strategies)[number]): GameState {
  let g = chooseEducation(createGame("sim", 0, seed), st.edu, true);
  g = { ...g, policy: st.policy };
  let guard = 0;
  while ((!g.gameOver || g.rush) && guard++ < 400) {
    // RUSH series: bonus spins only (no age advance, no settlement)
    if (g.rush) {
      const bc = commitBonusSpin(g);
      g = applyBonusSpin(bc.state).state;
      continue;
    }
    if (g.gameOver) break;
    // simple AI: invest surplus, buy house when affordable, take best job occasionally
    if (st.investPct > 0 && g.assets.cash > 3000000)
      g = investStocks(g, Math.floor(g.assets.cash * st.investPct * 0.2));
    if (
      st.houseAt > 0 &&
      !g.flags.boughtHouse &&
      g.assets.cash > st.houseAt &&
      g.age >= 28 &&
      g.age <= 45
    ) {
      g = buyProperty(
        g,
        g.assets.cash > 50000000 ? "house" : "used-mansion",
        false,
      );
    }
    if (g.jobId === "unemployed" || guard % 9 === 0) {
      const opts = eligibleJobs(g).sort((a, b) => b.baseSalary - a.baseSalary);
      if (opts[0] && opts[0].baseSalary > g.assets.salary * 1.15)
        g = takeJob(g, opts[0].id);
    }
    const c = commitSpin(g);
    const a = applySpin(c.state);
    g = a.state;
    if (a.event)
      g = applyEventChoice(
        g,
        a.event.id,
        Math.floor(Math.random() * 0) +
          ((seed.length + guard) % a.event.choices.length),
      ).state;
  }
  return g;
}

interface Agg {
  n: number;
  nw: number[];
  scores: number[];
  bankrupt: number;
  married: number;
  house: number;
  doctor: number;
  pm: number;
  topJobs: number;
  jackpotRuns: number;
  jackpotTotal: number;
  rushRuns: number;
  kakuhenRuns: number;
  kakuhenEntries: number;
  kakuhenTurns: number;
  comeback: number;
  ranks: Record<string, number>;
  noExcitement: number;
  bonusSpins: number;
  rushSeries: number;
  specialJobs: number;
  turns: number;
}
const pct = (arr: number[], p: number) => {
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(p * s.length))];
};

console.log(
  `# LIFE JACKPOT Simulation — ${PLAYS} plays x ${strategies.length} strategies = ${PLAYS * strategies.length} total`,
);
const allAgg: Record<string, Agg> = {};
for (const st of strategies) {
  const agg: Agg = {
    n: 0,
    nw: [],
    scores: [],
    bankrupt: 0,
    married: 0,
    house: 0,
    doctor: 0,
    pm: 0,
    topJobs: 0,
    jackpotRuns: 0,
    jackpotTotal: 0,
    rushRuns: 0,
    kakuhenRuns: 0,
    kakuhenEntries: 0,
    kakuhenTurns: 0,
    comeback: 0,
    ranks: {},
    noExcitement: 0,
    bonusSpins: 0,
    rushSeries: 0,
    specialJobs: 0,
    turns: 0,
  };
  for (let i = 0; i < PLAYS; i++) {
    const g = playOne(`SIM-${st.name}-${i}`, st);
    const sc = scoreGame(g);
    agg.n++;
    agg.nw.push(netWorth(g.assets));
    agg.scores.push(sc.total);
    if (g.bankruptcies > 0) agg.bankrupt++;
    if (g.family.marriages > 0) agg.married++;
    if (g.flags.boughtHouse) agg.house++;
    if (g.seenJobs.includes("doctor") || g.seenJobs.includes("surgeon"))
      agg.doctor++;
    if (g.seenJobs.includes("pm")) agg.pm++;
    if (g.peakJobRank >= 6) agg.topJobs++;
    if (g.jackpots > 0) agg.jackpotRuns++;
    agg.jackpotTotal += g.jackpots;
    if (g.maxRush > 0) agg.rushRuns++;
    if (g.kakuhenEntries > 0) agg.kakuhenRuns++;
    agg.kakuhenEntries += g.kakuhenEntries;
    agg.kakuhenTurns += g.kakuhenTurns;
    if (g.bankruptcies > 0 && netWorth(g.assets) > 0) agg.comeback++;
    agg.bonusSpins += g.bonusSpinsTotal;
    agg.rushSeries += g.rushSeries;
    agg.turns += g.spins + g.bonusSpinsTotal;
    const SPECIAL = [
      "world-director",
      "legend-investor",
      "world-progamer",
      "astronaut",
      "oil-king",
      "god",
      "hero",
      "demon-king",
      "unicorn-founder",
      "global-ceo",
      "mars-pioneer",
    ];
    if (g.seenJobs.some((j) => SPECIAL.includes(j))) agg.specialJobs++;
    if (g.jackpots === 0 && g.maxRush === 0 && g.seenEvents.length < 10)
      agg.noExcitement++;
    agg.ranks[sc.rank] = (agg.ranks[sc.rank] ?? 0) + 1;
  }
  allAgg[st.name] = agg;
  const mean = agg.nw.reduce((a, b) => a + b, 0) / agg.n;
  const smean = agg.scores.reduce((a, b) => a + b, 0) / agg.n;
  console.log(`\n## ${st.name} (方針:${st.policy} / 進路:${st.edu})`);
  console.log(
    `- 最終純資産 平均 ${Math.round(mean / 10000).toLocaleString()}万円 / 中央値 ${Math.round(pct(agg.nw, 0.5) / 10000).toLocaleString()}万円 / p10 ${Math.round(pct(agg.nw, 0.1) / 10000).toLocaleString()}万円 / p90 ${Math.round(pct(agg.nw, 0.9) / 10000).toLocaleString()}万円`,
  );
  console.log(
    `- 最終評価 平均 ${smean.toFixed(1)}点 / ランク分布 ${JSON.stringify(agg.ranks)}`,
  );
  console.log(
    `- 破産率 ${((agg.bankrupt / agg.n) * 100).toFixed(1)}% / 結婚率 ${((agg.married / agg.n) * 100).toFixed(1)}% / 住宅購入率 ${((agg.house / agg.n) * 100).toFixed(1)}%`,
  );
  console.log(
    `- 医者到達率 ${((agg.doctor / agg.n) * 100).toFixed(2)}% / 首相到達率 ${((agg.pm / agg.n) * 100).toFixed(2)}% / 上位職(rank>=6)到達率 ${((agg.topJobs / agg.n) * 100).toFixed(1)}%`,
  );
  console.log(
    `- JACKPOT発生率(1回以上) ${((agg.jackpotRuns / agg.n) * 100).toFixed(1)}% / 平均JACKPOT回数 ${(agg.jackpotTotal / agg.n).toFixed(2)} / RUSH突入率 ${((agg.rushRuns / agg.n) * 100).toFixed(1)}%`,
  );
  console.log(
    `- 人生確変 突入率(1回以上) ${((agg.kakuhenRuns / agg.n) * 100).toFixed(1)}% / 平均突入回数 ${(agg.kakuhenEntries / agg.n).toFixed(2)} / 平均継続年数 ${(agg.kakuhenTurns / agg.n).toFixed(1)}年`,
  );
  console.log(
    `- どん底からの復活率(破産後プラス回復) ${((agg.comeback / agg.n) * 100).toFixed(1)}% / 盛り上がり無し率 ${((agg.noExcitement / agg.n) * 100).toFixed(1)}%`,
  );
  console.log(
    `- [2.0] 平均総ターン数 ${(agg.turns / agg.n).toFixed(1)}（通常スピン+ボーナススピン）/ 平均ボーナススピン ${(agg.bonusSpins / agg.n).toFixed(2)}回 / 平均RUSH系列 ${(agg.rushSeries / agg.n).toFixed(2)} / 最大RUSH継続は maxRush 集計参照 / 特殊職業到達率 ${((agg.specialJobs / agg.n) * 100).toFixed(2)}%`,
  );
}
console.log("\nSIMULATION_JSON_BEGIN");
console.log(
  JSON.stringify(
    Object.fromEntries(
      Object.entries(allAgg).map(([k, a]) => [
        k,
        {
          meanNW: Math.round(a.nw.reduce((x, y) => x + y, 0) / a.n),
          medianNW: pct(a.nw, 0.5),
          meanScore: a.scores.reduce((x, y) => x + y, 0) / a.n,
          bankruptRate: a.bankrupt / a.n,
          marriedRate: a.married / a.n,
          houseRate: a.house / a.n,
          doctorRate: a.doctor / a.n,
          pmRate: a.pm / a.n,
          jackpotRunRate: a.jackpotRuns / a.n,
          rushRate: a.rushRuns / a.n,
          kakuhenRunRate: a.kakuhenRuns / a.n,
          kakuhenEntriesAvg: a.kakuhenEntries / a.n,
          kakuhenTurnsAvg: a.kakuhenTurns / a.n,
          comebackRate: a.comeback / a.n,
          bonusSpinsAvg: a.bonusSpins / a.n,
          rushSeriesAvg: a.rushSeries / a.n,
          turnsAvg: a.turns / a.n,
          specialJobRate: a.specialJobs / a.n,
          ranks: a.ranks,
        },
      ]),
    ),
  ),
);
console.log("SIMULATION_JSON_END");
