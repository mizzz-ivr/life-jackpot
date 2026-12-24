import { describe, it, expect } from "vitest";
import { MemoryDb, newPublicId, sha256Hex } from "@/server/db";
import {
  issueSession,
  resolveSession,
  encodeCookieValue,
  decodeCookieValue,
} from "@/server/session";
import {
  generatePlayerName,
  validatePlayerName,
  nameTag,
} from "@/server/players";
import {
  buildBoard,
  myStanding,
  claimPlausible,
  valuesFromResult,
} from "@/server/leaderboard";
import { verifyRunByReplay } from "@/server/verify";
import type { PlayerRow, ResultRow } from "@/server/db";

const SECRET = "test-secret-value";

describe("anonymous session (no login)", () => {
  it("issues a session automatically and restores the same player", async () => {
    const db = new MemoryDb();
    const player = await db.createPlayer({
      publicId: newPublicId(),
      displayName: generatePlayerName(42),
      avatar: 0,
      rankingPublic: true,
      isDebug: false,
    });
    const issued = await issueSession(db, SECRET, player);
    const resolved = await resolveSession(db, issued.cookieValue, SECRET);
    expect(resolved?.playerId).toBe(player.id);
  });
  it("rejects tampered cookies and client-claimed ids", async () => {
    const v = encodeCookieValue("sess-1", "secret-1", SECRET);
    expect(decodeCookieValue(v, SECRET)?.sessionId).toBe("sess-1");
    expect(decodeCookieValue(v, "other-secret")).toBeNull();
    expect(decodeCookieValue("sess-1.secret-1.forged", SECRET)).toBeNull();
    const db = new MemoryDb();
    expect(await resolveSession(db, v, SECRET)).toBeNull();
    expect(await resolveSession(db, "player-id-only", SECRET)).toBeNull();
  });
  it("session secret is stored only as a hash", async () => {
    const db = new MemoryDb();
    const player = await db.createPlayer({
      publicId: newPublicId(),
      displayName: "検証用",
      avatar: 0,
      rankingPublic: true,
      isDebug: false,
    });
    await issueSession(db, SECRET, player);
    const rows = [...db.sessions.values()];
    expect(rows.length).toBe(1);
    expect(rows[0].secretHash).toMatch(/^[0-9a-f]{64}$/);
    expect(rows[0].secretHash).not.toContain("secret");
    expect(sha256Hex("x")).toHaveLength(64);
  });
});

describe("player names", () => {
  it("auto-generates names from the pool with a number", () => {
    const n = generatePlayerName(7);
    expect(n.length).toBeGreaterThan(2);
    expect(/\d{4}$/.test(n)).toBe(true);
  });
  it("validates rename rules (1-16 chars, no URLs/markup/promo)", () => {
    expect(validatePlayerName("新しい名前").ok).toBe(true);
    expect(validatePlayerName("").ok).toBe(false);
    expect(validatePlayerName("あ".repeat(17)).ok).toBe(false);
    expect(validatePlayerName("http://example.com").ok).toBe(false);
    expect(validatePlayerName("<script>").ok).toBe(false);
    expect(validatePlayerName("公式アカウント").ok).toBe(false);
    expect(nameTag("abcdef123456")).toMatch(/^#\d{4}$/);
  });
});

describe("runs: idempotency, actions, daily uniqueness", () => {
  it("idempotency key returns the same run; duplicate seq rejected", async () => {
    const db = new MemoryDb();
    const p = await db.createPlayer({
      publicId: newPublicId(),
      displayName: "ラン検証",
      avatar: 0,
      rankingPublic: true,
      isDebug: false,
    });
    const key = "11111111-1111-4111-8111-111111111111";
    const run = await db.createRun({
      playerId: p.id,
      seed: "SRV-TEST",
      engineVersion: "2.0.0",
      idempotencyKey: key,
      dailyChallengeId: null,
      status: "started",
      isDebug: false,
    });
    expect((await db.getRunByIdempotency(key))?.id).toBe(run.id);
    await db.addActions(run.id, [{ seq: 0, actionType: "create" }]);
    await expect(
      db.addActions(run.id, [{ seq: 0, actionType: "spin" }]),
    ).rejects.toThrow();
  });
  it("daily attempt is unique per anonymous id (DB constraint equivalent)", async () => {
    const db = new MemoryDb();
    expect(await db.createDailyAttempt("p1", "daily-2026-01-01")).toBe(true);
    expect(await db.createDailyAttempt("p1", "daily-2026-01-01")).toBe(false);
    expect(await db.createDailyAttempt("p2", "daily-2026-01-01")).toBe(true);
  });
  it("replay verdict rejects gapped action sequences", async () => {
    const v = await verifyRunByReplay({
      seed: "S",
      engineVersion: "2.0.0",
      actions: [
        { seq: 0, actionType: "create" },
        { seq: 2, actionType: "spin" },
      ],
      claimed: {
        score: 50,
        rank: "C",
        titleName: "x",
        repJobName: null,
        netWorth: 0,
        lifetimeIncome: 0,
        maxSalary: 0,
        happiness: 50,
        jackpots: 0,
        maxRush: 0,
        spins: 10,
      },
    });
    expect(v.status).toBe("rejected");
  });
  it("implausible claims are rejected by caps", () => {
    expect(
      claimPlausible({ score: 101, netWorth: 0, spins: 10, jackpots: 0 }),
    ).toBe(false);
    expect(
      claimPlausible({ score: 90, netWorth: 1000, spins: 62, jackpots: 3 }),
    ).toBe(true);
  });
});

describe("leaderboard aggregation", () => {
  const mkPlayer = (id: string, over: Partial<PlayerRow> = {}): PlayerRow => ({
    id,
    publicId: `pub-${id}`,
    displayName: `P${id}`,
    avatar: 0,
    rankingPublic: true,
    isDebug: false,
    createdAt: 0,
    ...over,
  });
  it("keeps only the best record per player and excludes debug/hidden", () => {
    const players = new Map([
      ["a", mkPlayer("a")],
      ["b", mkPlayer("b")],
      ["c", mkPlayer("c", { isDebug: true })],
      ["d", mkPlayer("d", { rankingPublic: false })],
    ]);
    const rows = [
      {
        period: "alltime",
        category: "score",
        playerId: "a",
        resultId: "r1",
        value: 70,
        achievedAt: 1,
      },
      {
        period: "alltime",
        category: "score",
        playerId: "a",
        resultId: "r2",
        value: 85,
        achievedAt: 2,
      },
      {
        period: "alltime",
        category: "score",
        playerId: "b",
        resultId: "r3",
        value: 80,
        achievedAt: 3,
      },
      {
        period: "alltime",
        category: "score",
        playerId: "c",
        resultId: "r4",
        value: 99,
        achievedAt: 4,
      },
      {
        period: "alltime",
        category: "score",
        playerId: "d",
        resultId: "r5",
        value: 98,
        achievedAt: 5,
      },
    ];
    const board = buildBoard(rows, players, (pub) => `#${pub}`, "score");
    expect(board.map((e) => e.playerId)).toEqual(["a", "b"]);
    expect(board[0].value).toBe(85);
    const mine = myStanding(board, "b");
    expect(mine?.position).toBe(2);
    expect(myStanding(board, "zzz")).toBeNull();
  });
  it("upsert keeps the better value only (double-post safe)", async () => {
    const db = new MemoryDb();
    const row = {
      period: "alltime",
      category: "score",
      playerId: "a",
      resultId: "r1",
      value: 70,
      achievedAt: 1,
    };
    await db.upsertLeaderboard(row, (a, b) => a > b);
    await db.upsertLeaderboard(
      { ...row, resultId: "r2", value: 60 },
      (a, b) => a > b,
    );
    await db.upsertLeaderboard(
      { ...row, resultId: "r3", value: 90 },
      (a, b) => a > b,
    );
    const list = await db.listLeaderboard("alltime", "score");
    expect(list).toHaveLength(1);
    expect(list[0].value).toBe(90);
  });
  it("valuesFromResult maps categories", () => {
    const r: ResultRow = {
      id: "x",
      runId: "run",
      playerId: "a",
      score: 88,
      rank: "S",
      titleName: "t",
      repJobName: null,
      netWorth: 500,
      lifetimeIncome: 900,
      maxSalary: 300,
      happiness: 77,
      jackpots: 2,
      maxRush: 9,
      verifiedAt: 0,
    };
    const v = valuesFromResult(r);
    expect(v.score).toBe(88);
    expect(v.max_rush).toBe(9);
  });
});
