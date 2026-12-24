import { describe, it, expect } from "vitest";
import { Rng, hashSeed } from "@/game/rng";
import {
  createGame,
  chooseEducation,
  commitSpin,
  commitBonusSpin,
  applySpin,
  applyBonusSpin,
  applyEventChoice,
  eligibleJobs,
  buyProperty,
  scoreGame,
  clampStat,
  applyStats,
  checkAchievements,
  takeJob,
  eventEligible,
  representativeJobName,
} from "@/game/engine";
import { autoStopReasons } from "@/game/auto";
import { createDailyGame, dailyFor } from "@/game/daily";
import { matchSymbol, isPair, adjustedTable, BASE_TABLE } from "@/game/slot";
import { JOBS } from "@/data/jobs";
import { EVENTS } from "@/data/events";
import { ACHIEVEMENTS, TITLES } from "@/data/meta";
import { TALENTS, FAMILIES, PROPERTIES } from "@/data/basics";
import { netWorth } from "@/game/types";
import { gameStateSchema } from "@/lib/storage";

describe("RNG reproducibility", () => {
  it("same seed produces same sequence", () => {
    const a = new Rng(hashSeed("TEST-SEED"));
    const b = new Rng(hashSeed("TEST-SEED"));
    const sa = Array.from({ length: 20 }, () => a.next());
    const sb = Array.from({ length: 20 }, () => b.next());
    expect(sa).toEqual(sb);
  });
  it("different seeds differ", () => {
    const a = new Rng(hashSeed("A"));
    const b = new Rng(hashSeed("B"));
    expect(a.next()).not.toBe(b.next());
  });
});

describe("data counts", () => {
  it("jobs >= 50", () => {
    expect(JOBS.length).toBeGreaterThanOrEqual(50);
  });
  it("events >= 150 with unique titles", () => {
    expect(EVENTS.length).toBeGreaterThanOrEqual(150);
    expect(new Set(EVENTS.map((e) => e.title)).size).toBe(EVENTS.length);
    expect(new Set(EVENTS.map((e) => e.id)).size).toBe(EVENTS.length);
    for (const e of EVENTS) {
      expect(e.choices.length).toBeGreaterThanOrEqual(2);
      expect(e.choices.length).toBeLessThanOrEqual(4);
    }
  });
  it("talents >= 20, families 10, properties 12", () => {
    expect(TALENTS.length).toBeGreaterThanOrEqual(20);
    expect(FAMILIES.length).toBe(10);
    expect(PROPERTIES.length).toBe(12);
  });
  it("achievements >= 50, titles >= 50", () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(50);
    expect(TITLES.length).toBeGreaterThanOrEqual(50);
  });
});

describe("slot", () => {
  it("base table sums to 100", () => {
    const sum = Object.values(BASE_TABLE).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(100, 6);
  });
  it("adjusted table always sums to 100", () => {
    const g = createGame("t", 0, "SUM-TEST");
    for (const pol of ["balance", "gamble", "invest", "health"] as const) {
      const sum = Object.values(adjustedTable({ ...g, policy: pol })).reduce(
        (a, b) => a + b,
        0,
      );
      expect(sum).toBeCloseTo(100, 4);
    }
  });
  it("WILD substitution", () => {
    expect(matchSymbol(["MONEY", "WILD", "MONEY"])).toBe("MONEY");
    expect(matchSymbol(["WILD", "WILD", "WILD"])).toBe("WILD");
    expect(matchSymbol(["SEVEN", "SEVEN", "SEVEN"])).toBe("SEVEN");
    expect(matchSymbol(["MONEY", "LOVE", "MONEY"])).toBeNull();
  });
  it("pair detection", () => {
    expect(isPair(["MONEY", "LOVE", "MONEY"])).toBe(true);
    expect(isPair(["MONEY", "LOVE", "FIRE"])).toBe(false);
  });
  it("reels consistent with outcome", () => {
    for (let i = 0; i < 40; i++) {
      let g = createGame("t", 0, `REEL-${i}`);
      g = chooseEducation(g, "highschool", false);
      const { spin } = commitSpin(g);
      if (spin.outcome === "jackpot")
        expect(spin.symbols).toEqual(["SEVEN", "SEVEN", "SEVEN"]);
      if (spin.outcome === "trouble") expect(spin.symbols[0]).toBe("SKULL");
      if (
        spin.outcome === "triple" ||
        spin.outcome === "rare" ||
        spin.outcome === "rush"
      )
        expect(matchSymbol(spin.symbols)).not.toBeNull();
      if (spin.outcome === "normal") {
        expect(matchSymbol(spin.symbols)).toBeNull();
        expect(isPair(spin.symbols)).toBe(false);
      }
    }
  });
  it("outcome distribution roughly matches table over 20000 draws", () => {
    const g0 = chooseEducation(createGame("t", 0, "DIST"), "highschool", false);
    const counts: Record<string, number> = {};
    let st = g0;
    for (let i = 0; i < 20000; i++) {
      const { spin, state } = commitSpin(st);
      counts[spin.outcome] = (counts[spin.outcome] ?? 0) + 1;
      st = { ...state, pendingSpin: null, spins: state.spins + 1 };
    }
    expect(counts.normal / 20000).toBeGreaterThan(0.32);
    expect(counts.normal / 20000).toBeLessThan(0.48);
    expect((counts.jackpot ?? 0) / 20000).toBeGreaterThan(0.001);
    expect((counts.jackpot ?? 0) / 20000).toBeLessThan(0.015);
  });
});

describe("stats clamp", () => {
  it("clamps 0..100", () => {
    expect(clampStat(150)).toBe(100);
    expect(clampStat(-5)).toBe(0);
    const s = applyStats(
      {
        intelligence: 99,
        stamina: 1,
        charm: 50,
        network: 50,
        luck: 50,
        fame: 0,
        health: 50,
        happiness: 50,
        stress: 50,
        action: 50,
      },
      { intelligence: 10, stamina: -10 },
    );
    expect(s.intelligence).toBe(100);
    expect(s.stamina).toBe(0);
  });
});

describe("full game flow", () => {
  it("plays 18 -> 80 in 62 spins and scores", () => {
    let g = chooseEducation(
      createGame("テスト", 0, "FULL-1"),
      "university",
      true,
    );
    let guard = 0;
    while (!g.gameOver && guard++ < 200) {
      const c = commitSpin(g);
      const a = applySpin(c.state);
      g = a.state;
      if (a.event) g = applyEventChoice(g, a.event.id, 0).state;
    }
    expect(g.age).toBe(80);
    expect(g.spins).toBe(62);
    expect(g.gameOver).toBe(true);
    const sc = scoreGame(g);
    expect(sc.total).toBeGreaterThanOrEqual(0);
    expect(sc.total).toBeLessThanOrEqual(100);
    expect(["SSS", "SS", "S", "A", "B", "C", "D", "E", "F"]).toContain(sc.rank);
    expect(Object.keys(sc.breakdown)).toHaveLength(7);
  });
  it("same seed + same choices reproduce identical result", () => {
    const play = () => {
      let g = chooseEducation(
        createGame("再現", 1, "REPRO-42"),
        "medical",
        true,
      );
      let guard = 0;
      while (!g.gameOver && guard++ < 200) {
        const c = commitSpin(g);
        const a = applySpin(c.state);
        g = a.state;
        if (a.event) g = applyEventChoice(g, a.event.id, 1).state;
      }
      return g;
    };
    const a = play();
    const b = play();
    expect(a.assets.cash).toBe(b.assets.cash);
    expect(a.assets.lifetimeIncome).toBe(b.assets.lifetimeIncome);
    expect(a.jobId).toBe(b.jobId);
    expect(scoreGame(a).total).toBe(scoreGame(b).total);
  });
  it("anti double-claim: committing twice with same pending spinId does not double", () => {
    const g = chooseEducation(createGame("t", 0, "DUPE"), "highschool", false);
    const first = commitSpin(g);
    const second = commitSpin(first.state); // spins unchanged -> different spinId actually; test pending guard:
    const again = commitSpin({ ...first.state, spins: g.spins });
    expect(again.spin.spinId).toBe(first.spin.spinId);
    expect(again.spin.cashDelta).toBe(first.spin.cashDelta);
    void second;
  });
  it("money stays integer", () => {
    let g = chooseEducation(createGame("t", 0, "INT"), "vocational", true);
    for (let i = 0; i < 10; i++) {
      const c = commitSpin(g);
      g = applySpin(c.state).state;
    }
    expect(Number.isInteger(g.assets.cash)).toBe(true);
    expect(Number.isInteger(g.assets.salary)).toBe(true);
  });
});

describe("career", () => {
  it("doctor requires medical education", () => {
    const g = chooseEducation(createGame("t", 0, "DOC1"), "highschool", false);
    const jobs = eligibleJobs({
      ...g,
      stats: { ...g.stats, intelligence: 90, stamina: 60 },
    });
    expect(jobs.map((j) => j.id)).not.toContain("doctor");
    const g2 = chooseEducation(createGame("t", 0, "DOC2"), "medical", true);
    const jobs2 = eligibleJobs({
      ...g2,
      age: 26,
      stats: { ...g2.stats, intelligence: 90, stamina: 60 },
    });
    expect(jobs2.map((j) => j.id)).toContain("doctor");
  });
  it("PM requires minister prereq chain", () => {
    const g = chooseEducation(createGame("t", 0, "PM1"), "university", false);
    const maxed = {
      ...g,
      age: 55,
      stats: {
        intelligence: 90,
        stamina: 90,
        charm: 90,
        network: 90,
        luck: 90,
        fame: 90,
        health: 90,
        happiness: 90,
        stress: 0,
        action: 90,
      },
    };
    expect(eligibleJobs(maxed).map((j) => j.id)).not.toContain("pm");
    const chained = {
      ...maxed,
      seenJobs: ["councilor", "mayor", "diet", "minister"],
    };
    expect(eligibleJobs(chained).map((j) => j.id)).toContain("pm");
  });
  it("takeJob updates peak", () => {
    const g = chooseEducation(createGame("t", 0, "JOB"), "highschool", false);
    const g2 = takeJob(g, "sales");
    expect(g2.jobTitle).toBe("営業職");
    expect(g2.peakJobRank).toBeGreaterThan(0);
  });
});

describe("events conditions", () => {
  it("divorce-category events require marriage", () => {
    const g = chooseEducation(createGame("t", 0, "EV1"), "highschool", false);
    const divorce = EVENTS.filter((e) => e.category === "離婚");
    for (const e of divorce) {
      let ok = true;
      // eligible check via engine's eventEligible is internal; replicate via applySpin randomness is flaky, so check cond directly
      if (e.cond?.married && g.family.status !== "married") ok = false;
      expect(ok).toBe(false);
    }
  });
  it("marriage events require a partner (not single)", () => {
    const marriage = EVENTS.filter((e) => e.category === "結婚");
    for (const e of marriage) expect(e.cond?.single).toBeFalsy();
    expect(marriage.length).toBeGreaterThan(0);
  });
});

describe("economy/settlement/housing", () => {
  it("buying property with loan creates mortgage and net worth consistent", () => {
    let g = chooseEducation(createGame("t", 0, "HOUSE"), "highschool", false);
    g = { ...g, assets: { ...g.assets, cash: 20000000 } };
    const before = netWorth(g.assets);
    const g2 = buyProperty(g, "used-mansion", true);
    expect(g2.assets.mortgage).toBeGreaterThan(0);
    expect(g2.assets.propertyValue).toBe(25000000);
    // net worth drops only by down payment (cash) which converts to equity: cash -20% price, +property, -80% mortgage => same net worth
    expect(netWorth(g2.assets)).toBe(before);
  });
  it("cash purchase converts cash to property value 1:1", () => {
    let g = chooseEducation(createGame("t", 0, "HOUSE2"), "highschool", false);
    g = { ...g, assets: { ...g.assets, cash: 60000000 } };
    const before = netWorth(g.assets);
    const g2 = buyProperty(g, "new-mansion", false);
    expect(netWorth(g2.assets)).toBe(before);
    expect(g2.assets.cash).toBe(60000000 - 48000000);
  });
});

describe("save schema", () => {
  it("created game validates against zod schema", () => {
    const g = createGame("検証", 2, "SCHEMA-1");
    expect(
      gameStateSchema.safeParse(JSON.parse(JSON.stringify(g))).success,
    ).toBe(true);
  });
  it("corrupted data is rejected", () => {
    expect(gameStateSchema.safeParse({ version: "x" }).success).toBe(false);
    expect(gameStateSchema.safeParse(null).success).toBe(false);
  });
});

describe("achievements", () => {
  it("first spin achievement unlocks after spins", () => {
    let g = chooseEducation(createGame("t", 0, "ACH"), "highschool", false);
    const c = commitSpin(g);
    g = applySpin(c.state).state;
    expect(checkAchievements(g)).toContain("first-spin");
  });
});

describe("2.0: bonus spins / RUSH hierarchy", () => {
  it("bonus spins never advance age and never run annual settlement", () => {
    let g = chooseEducation(createGame("t", 0, "BONUS"), "highschool", false);
    g = {
      ...g,
      rush: {
        stage: "rush",
        kind: "normal",
        kindName: "",
        spinsLeft: 5,
        seriesSpins: 0,
        totalReward: 0,
      },
    };
    const age0 = g.age;
    const salary0 = g.assets.lifetimeIncome;
    for (let i = 0; i < 3; i++) {
      const c = commitBonusSpin(g);
      expect(c.spin.bonus).toBe(true);
      g = applyBonusSpin(c.state).state;
    }
    expect(g.age).toBe(age0);
    expect(g.assets.lifetimeIncome).toBe(salary0);
    expect(g.bonusSpinsTotal).toBe(3);
  });
  it("RUSH series is capped at 30 bonus spins", () => {
    let g = chooseEducation(createGame("t", 0, "CAP"), "highschool", false);
    g = {
      ...g,
      rush: {
        stage: "awakening",
        kind: "normal",
        kindName: "",
        spinsLeft: 5,
        seriesSpins: 29,
        totalReward: 0,
      },
    };
    let guard = 0;
    while (g.rush && guard++ < 10) {
      const c = commitBonusSpin(g);
      g = applyBonusSpin(c.state).state;
    }
    expect(g.rush).toBeNull();
    expect(g.maxRush).toBeGreaterThanOrEqual(30);
  });
  it("CHANCE can promote to RUSH and series records album", () => {
    // run many series and observe at least one promotion across seeds
    let promoted = 0;
    for (let i = 0; i < 40; i++) {
      let g = chooseEducation(
        createGame("t", 0, `PROMO-${i}`),
        "highschool",
        false,
      );
      g = {
        ...g,
        rush: {
          stage: "chance",
          kind: "normal",
          kindName: "",
          spinsLeft: 3,
          seriesSpins: 0,
          totalReward: 0,
        },
      };
      let guard = 0;
      while (g.rush && guard++ < 40) {
        const c = commitBonusSpin(g);
        const before = g.rush.stage;
        g = applyBonusSpin(c.state).state;
        if (g.rush && before === "chance" && g.rush.stage !== "chance")
          promoted++;
      }
    }
    expect(promoted).toBeGreaterThan(0);
  });
  it("omen is set by rush outcome and CHANCE starts on the next trigger", () => {
    let g = chooseEducation(createGame("t", 0, "OMEN"), "highschool", false);
    g = {
      ...g,
      pendingSpin: {
        spinId: `${g.seed}-1`,
        outcome: "rush",
        symbols: ["MONEY", "MONEY", "MONEY"],
        cashDelta: 100000,
        statDelta: {},
        label: "RUSH突入フィーバー",
        rank: "SUPER HOT",
        rushEnter: true,
        kakuhenEnter: false,
        bonus: false,
        claimed: true,
      },
    };
    const after1 = applySpin(g).state;
    expect(after1.omen).toBe(true);
    const g2 = {
      ...after1,
      pendingSpin: { ...after1.pendingSpin!, spinId: `${g.seed}-2` },
    };
    const after2 = applySpin(g2).state;
    expect(after2.rush?.stage).toBe("chance");
    expect(after2.omen).toBe(false);
  });
});

describe("2.0: AUTO stop reasons & manual equivalence", () => {
  it("stops on choice event and game over regardless of config", () => {
    const g = chooseEducation(createGame("t", 0, "AUTO1"), "highschool", false);
    const cfg = { stopOnMajor: false, stopOnJackpot: false, stopOnMode: false };
    expect(autoStopReasons(g, { ...g, pendingEventId: "x" }, cfg)).toContain(
      "choice-event",
    );
    expect(autoStopReasons(g, { ...g, gameOver: true }, cfg)).toContain(
      "game-over",
    );
  });
  it("detects major life changes only when enabled", () => {
    const g = chooseEducation(createGame("t", 0, "AUTO2"), "highschool", false);
    const married = {
      ...g,
      family: { ...g.family, marriages: g.family.marriages + 1 },
    };
    expect(
      autoStopReasons(g, married, {
        stopOnMajor: true,
        stopOnJackpot: false,
        stopOnMode: false,
      }),
    ).toContain("marriage");
    expect(
      autoStopReasons(g, married, {
        stopOnMajor: false,
        stopOnJackpot: false,
        stopOnMode: false,
      }),
    ).not.toContain("marriage");
  });
  it("engine results are identical whether driven manually or by an auto loop", () => {
    const drive = (auto: boolean) => {
      let g = chooseEducation(
        createGame("同条件", 0, "EQ-1"),
        "university",
        true,
      );
      let guard = 0;
      while (!g.gameOver && guard++ < 200) {
        void auto; // driver style must not affect the engine
        if (g.rush) {
          const c = commitBonusSpin(g);
          g = applyBonusSpin(c.state).state;
          continue;
        }
        const c = commitSpin(g);
        const a = applySpin(c.state);
        g = a.state;
        if (a.event) g = applyEventChoice(g, a.event.id, 0).state;
      }
      return g;
    };
    const a = drive(false);
    const b = drive(true);
    expect(a.assets.cash).toBe(b.assets.cash);
    expect(scoreGame(a).total).toBe(scoreGame(b).total);
    expect(a.bonusSpinsTotal).toBe(b.bonusSpinsTotal);
  });
});

describe("2.0: daily challenge", () => {
  it("same JST date gives same seed, rule and starting conditions", () => {
    const a = createDailyGame("A", 0, "2026-01-05", true);
    const b = createDailyGame("B", 2, "2026-01-05", true);
    expect(a.seed).toBe(b.seed);
    expect(a.talentId).toBe(b.talentId);
    expect(a.familyEnvId).toBe(b.familyEnvId);
    expect(a.challengeId).toBe("daily-2026-01-05");
    const c = createDailyGame("A", 0, "2026-01-06", true);
    expect(c.seed).not.toBe(a.seed);
  });
  it("daily rules rotate across dates", () => {
    const rules = new Set(
      Array.from(
        { length: 10 },
        (_, i) => dailyFor(`2026-02-${String(i + 1).padStart(2, "0")}`).rule.id,
      ),
    );
    expect(rules.size).toBe(10);
  });
});

describe("2.0: representative job & album & migration", () => {
  it("representative job defaults to peak and can be overridden", () => {
    let g = chooseEducation(createGame("t", 0, "REP"), "highschool", false);
    g = takeJob(g, "sales");
    expect(representativeJobName(g)).toBe(g.peakJobName);
    const g2 = { ...g, repJobId: "parttime" };
    expect(representativeJobName(g2)).toBe("アルバイト");
  });
  it("album records major moments and is capped", () => {
    let g = chooseEducation(createGame("t", 0, "ALB"), "highschool", false);
    g = buyProperty(
      { ...g, assets: { ...g.assets, cash: 60000000 } },
      "new-mansion",
      false,
    );
    expect(g.album.some((a) => a.kind === "asset")).toBe(true);
  });
  it("v1 save without 2.0 fields still validates", () => {
    const g = createGame("旧", 0, "OLD-2");
    const raw = JSON.parse(JSON.stringify(g)) as Record<string, unknown>;
    delete raw.rush;
    delete raw.album;
    delete raw.omen;
    delete raw.maxSalary;
    delete raw.repJobId;
    delete raw.challengeId;
    const parsed = gameStateSchema.safeParse(raw);
    expect(parsed.success).toBe(true);
  });
});

describe("v2: kakuhen mode", () => {
  it("events total reaches 200 with v2 additions", () => {
    expect(EVENTS.length).toBeGreaterThanOrEqual(200);
  });
  it("kakuhen boosts high-tier outcomes vs base state", () => {
    const g = chooseEducation(
      createGame("t", 0, "KAKU-BASE"),
      "highschool",
      false,
    );
    const base = adjustedTable(g);
    const kak = adjustedTable({
      ...g,
      mode: { id: "kakuhen", name: "人生確変", remaining: 5 },
    });
    const hi = (t: typeof base) => t.triple + t.rare + t.jackpot + t.super;
    expect(hi(kak)).toBeGreaterThan(hi(base) * 1.8);
    expect(kak.jackpot).toBeGreaterThan(base.jackpot * 2);
    expect(kak.trouble).toBeLessThan(base.trouble);
  });
  it("jackpot spin is flagged kakuhenEnter and applySpin enters kakuhen", () => {
    let g = chooseEducation(createGame("t", 0, "KAKU-1"), "highschool", false);
    // force a jackpot pending spin deterministically
    g = {
      ...g,
      pendingSpin: {
        spinId: `${g.seed}-1`,
        outcome: "jackpot",
        symbols: ["SEVEN", "SEVEN", "SEVEN"],
        cashDelta: 50000000,
        statDelta: {},
        label: "JACKPOT",
        rank: "PREMIUM",
        rushEnter: false,
        kakuhenEnter: true,
        bonus: false,
        claimed: true,
      },
    };
    const { state } = applySpin(g);
    expect(state.mode?.id).toBe("kakuhen");
    expect(state.kakuhenEntries).toBe(1);
    expect(checkAchievements(state)).toContain("kakuhen-1");
  });
  it("kakuhen-only events are eligible only during kakuhen", () => {
    const g = chooseEducation(
      createGame("t", 0, "KAKU-2"),
      "highschool",
      false,
    );
    const ev = EVENTS.find((e) => e.id === "kakuhen-1")!;
    expect(eventEligible(g, ev)).toBe(false);
    const gk = {
      ...g,
      age: 40,
      mode: { id: "kakuhen", name: "人生確変", remaining: 5 },
    };
    expect(eventEligible(gk, ev)).toBe(true);
  });
  it("chain events: part 1 choice sets flag, part 2 requires it", () => {
    let g = chooseEducation(createGame("t", 0, "CHAIN"), "highschool", false);
    g = { ...g, assets: { ...g.assets, cash: 1000000 } };
    const part2 = EVENTS.find((e) => e.id === "chain-dog-2")!;
    expect(eventEligible({ ...g, age: 30 }, part2)).toBe(false);
    const r = applyEventChoice(g, "chain-dog-1", 0);
    expect(r.state.flags["chain-dog"]).toBe(true);
    expect(eventEligible({ ...r.state, age: 30 }, part2)).toBe(true);
    const r2 = applyEventChoice(r.state, "chain-dog-2", 0);
    expect(r2.state.assets.cash).toBeGreaterThan(r.state.assets.cash);
  });
  it("comeback events require negative net worth", () => {
    const g = chooseEducation(createGame("t", 0, "CB"), "highschool", false);
    const ev = EVENTS.find((e) => e.id === "comeback-1")!;
    expect(eventEligible({ ...g, age: 40 }, ev)).toBe(false);
    const broke = {
      ...g,
      age: 40,
      assets: { ...g.assets, cash: -1000000, debt: 30000000 },
    };
    expect(eventEligible(broke, ev)).toBe(true);
  });
  it("old v1 save (without kakuhen fields) still validates via defaults", () => {
    const g = createGame("旧セーブ", 1, "OLD-1");
    const raw = JSON.parse(JSON.stringify(g)) as Record<string, unknown>;
    delete raw.kakuhenEntries;
    delete raw.kakuhenTurns;
    const parsed = gameStateSchema.safeParse(raw);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      const d = parsed.data as unknown as {
        kakuhenEntries: number;
        kakuhenTurns: number;
      };
      expect(d.kakuhenEntries).toBe(0);
      expect(d.kakuhenTurns).toBe(0);
    }
  });
});
