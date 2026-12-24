// Server-side online layer (2.0, no-login design).
// The DB is Supabase PostgreSQL in production, but all access goes through
// this interface so the logic is unit-testable with MemoryDb and the game
// keeps working when the DB is unavailable (UnavailableDb).
import { createHash, randomBytes, randomUUID } from "node:crypto";

export interface PlayerRow {
  id: string;
  publicId: string;
  displayName: string;
  avatar: number;
  rankingPublic: boolean;
  isDebug: boolean;
  createdAt: number;
}
export interface SessionRow {
  id: string;
  playerId: string;
  secretHash: string;
  expiresAt: number;
  revoked: boolean;
}
export interface RunRow {
  id: string;
  playerId: string;
  seed: string;
  engineVersion: string;
  idempotencyKey: string;
  dailyChallengeId: string | null;
  status: "started" | "submitted" | "verified" | "rejected";
  isDebug: boolean;
  startedAt: number;
  finishedAt: number | null;
}
export interface RunActionRow {
  seq: number;
  actionType: string;
  age?: number;
  choiceIndex?: number;
  targetId?: string;
  amount?: number;
}
export interface ResultRow {
  id: string;
  runId: string;
  playerId: string;
  score: number;
  rank: string;
  titleName: string;
  repJobName: string | null;
  netWorth: number;
  lifetimeIncome: number;
  maxSalary: number;
  happiness: number;
  jackpots: number;
  maxRush: number;
  verifiedAt: number;
}
export interface LeaderboardRow {
  period: string;
  category: string;
  playerId: string;
  resultId: string;
  value: number;
  achievedAt: number;
}

export interface OnlineDb {
  readonly available: boolean;
  createPlayer(p: Omit<PlayerRow, "id" | "createdAt">): Promise<PlayerRow>;
  getPlayer(id: string): Promise<PlayerRow | null>;
  getPlayerByPublicId(publicId: string): Promise<PlayerRow | null>;
  updatePlayer(
    id: string,
    patch: Partial<Pick<PlayerRow, "displayName" | "avatar" | "rankingPublic">>,
  ): Promise<PlayerRow | null>;
  deletePlayer(id: string): Promise<void>;
  createSession(s: Omit<SessionRow, "id">): Promise<SessionRow>;
  getSessionByHash(hash: string): Promise<SessionRow | null>;
  revokeSession(id: string): Promise<void>;
  createRun(
    r: Omit<RunRow, "id" | "startedAt" | "finishedAt">,
  ): Promise<RunRow>;
  getRun(id: string): Promise<RunRow | null>;
  getRunByIdempotency(key: string): Promise<RunRow | null>;
  addActions(runId: string, actions: RunActionRow[]): Promise<void>;
  getActions(runId: string): Promise<RunActionRow[]>;
  finishRun(id: string, status: RunRow["status"]): Promise<RunRow | null>;
  saveResult(r: Omit<ResultRow, "id">): Promise<ResultRow>;
  getResultByRun(runId: string): Promise<ResultRow | null>;
  upsertLeaderboard(
    row: LeaderboardRow,
    better: (a: number, b: number) => boolean,
  ): Promise<void>;
  listLeaderboard(period: string, category: string): Promise<LeaderboardRow[]>;
  getDailyAttempt(playerId: string, challengeId: string): Promise<boolean>;
  createDailyAttempt(
    playerId: string,
    challengeId: string,
    runId: string,
  ): Promise<boolean>;
}

export function sha256Hex(v: string): string {
  return createHash("sha256").update(v).digest("hex");
}
export function newSecret(): string {
  return randomBytes(32).toString("base64url");
}
export function newPublicId(): string {
  return randomBytes(6).toString("hex");
}
export function newId(): string {
  return randomUUID();
}

class UnavailableDb implements OnlineDb {
  readonly available = false;
  private fail(): never {
    throw new Error("online_db_unavailable");
  }
  async createPlayer(): Promise<PlayerRow> {
    return this.fail();
  }
  async getPlayer(): Promise<PlayerRow | null> {
    return this.fail();
  }
  async getPlayerByPublicId(): Promise<PlayerRow | null> {
    return this.fail();
  }
  async updatePlayer(): Promise<PlayerRow | null> {
    return this.fail();
  }
  async deletePlayer(): Promise<void> {
    return this.fail();
  }
  async createSession(): Promise<SessionRow> {
    return this.fail();
  }
  async getSessionByHash(): Promise<SessionRow | null> {
    return this.fail();
  }
  async revokeSession(): Promise<void> {
    return this.fail();
  }
  async createRun(): Promise<RunRow> {
    return this.fail();
  }
  async getRun(): Promise<RunRow | null> {
    return this.fail();
  }
  async getRunByIdempotency(): Promise<RunRow | null> {
    return this.fail();
  }
  async addActions(): Promise<void> {
    return this.fail();
  }
  async getActions(): Promise<RunActionRow[]> {
    return this.fail();
  }
  async finishRun(): Promise<RunRow | null> {
    return this.fail();
  }
  async saveResult(): Promise<ResultRow> {
    return this.fail();
  }
  async getResultByRun(): Promise<ResultRow | null> {
    return this.fail();
  }
  async upsertLeaderboard(): Promise<void> {
    return this.fail();
  }
  async listLeaderboard(): Promise<LeaderboardRow[]> {
    return this.fail();
  }
  async getDailyAttempt(): Promise<boolean> {
    return this.fail();
  }
  async createDailyAttempt(): Promise<boolean> {
    return this.fail();
  }
}

/** In-memory implementation used by unit tests (and local mock checks). */
export class MemoryDb implements OnlineDb {
  readonly available = true;
  players = new Map<string, PlayerRow>();
  sessions = new Map<string, SessionRow>();
  runs = new Map<string, RunRow>();
  actions = new Map<string, RunActionRow[]>();
  results = new Map<string, ResultRow>();
  board = new Map<string, LeaderboardRow>();
  attempts = new Set<string>();

  async createPlayer(
    p: Omit<PlayerRow, "id" | "createdAt">,
  ): Promise<PlayerRow> {
    const row: PlayerRow = { ...p, id: newId(), createdAt: Date.now() };
    this.players.set(row.id, row);
    return row;
  }
  async getPlayer(id: string): Promise<PlayerRow | null> {
    return this.players.get(id) ?? null;
  }
  async getPlayerByPublicId(publicId: string): Promise<PlayerRow | null> {
    for (const p of this.players.values())
      if (p.publicId === publicId) return p;
    return null;
  }
  async updatePlayer(
    id: string,
    patch: Partial<Pick<PlayerRow, "displayName" | "avatar" | "rankingPublic">>,
  ): Promise<PlayerRow | null> {
    const p = this.players.get(id);
    if (!p) return null;
    Object.assign(p, patch);
    return p;
  }
  async deletePlayer(id: string): Promise<void> {
    this.players.delete(id);
    for (const [k, s] of this.sessions)
      if (s.playerId === id) this.sessions.delete(k);
    for (const [k, r] of this.runs) if (r.playerId === id) this.runs.delete(k);
    for (const [k, r] of this.results)
      if (r.playerId === id) this.results.delete(k);
    for (const [k, b] of this.board)
      if (b.playerId === id) this.board.delete(k);
  }
  async createSession(s: Omit<SessionRow, "id">): Promise<SessionRow> {
    const row: SessionRow = { ...s, id: newId() };
    this.sessions.set(row.id, row);
    return row;
  }
  async getSessionByHash(hash: string): Promise<SessionRow | null> {
    for (const s of this.sessions.values()) if (s.secretHash === hash) return s;
    return null;
  }
  async revokeSession(id: string): Promise<void> {
    const s = this.sessions.get(id);
    if (s) s.revoked = true;
  }
  async createRun(
    r: Omit<RunRow, "id" | "startedAt" | "finishedAt">,
  ): Promise<RunRow> {
    const row: RunRow = {
      ...r,
      id: newId(),
      startedAt: Date.now(),
      finishedAt: null,
    };
    this.runs.set(row.id, row);
    return row;
  }
  async getRun(id: string): Promise<RunRow | null> {
    return this.runs.get(id) ?? null;
  }
  async getRunByIdempotency(key: string): Promise<RunRow | null> {
    for (const r of this.runs.values()) if (r.idempotencyKey === key) return r;
    return null;
  }
  async addActions(runId: string, actions: RunActionRow[]): Promise<void> {
    const cur = this.actions.get(runId) ?? [];
    const seen = new Set(cur.map((a) => a.seq));
    for (const a of actions) {
      if (seen.has(a.seq)) throw new Error("duplicate_seq");
      seen.add(a.seq);
      cur.push(a);
    }
    cur.sort((a, b) => a.seq - b.seq);
    this.actions.set(runId, cur);
  }
  async getActions(runId: string): Promise<RunActionRow[]> {
    return this.actions.get(runId) ?? [];
  }
  async finishRun(
    id: string,
    status: RunRow["status"],
  ): Promise<RunRow | null> {
    const r = this.runs.get(id);
    if (!r) return null;
    r.status = status;
    r.finishedAt = Date.now();
    return r;
  }
  async saveResult(r: Omit<ResultRow, "id">): Promise<ResultRow> {
    const row: ResultRow = { ...r, id: newId() };
    this.results.set(row.id, row);
    return row;
  }
  async getResultByRun(runId: string): Promise<ResultRow | null> {
    for (const r of this.results.values()) if (r.runId === runId) return r;
    return null;
  }
  async upsertLeaderboard(
    row: LeaderboardRow,
    better: (a: number, b: number) => boolean,
  ): Promise<void> {
    const key = `${row.period}:${row.category}:${row.playerId}`;
    const cur = this.board.get(key);
    if (!cur || better(row.value, cur.value)) this.board.set(key, row);
  }
  async listLeaderboard(
    period: string,
    category: string,
  ): Promise<LeaderboardRow[]> {
    return [...this.board.values()].filter(
      (b) => b.period === period && b.category === category,
    );
  }
  async getDailyAttempt(
    playerId: string,
    challengeId: string,
  ): Promise<boolean> {
    return this.attempts.has(`${playerId}:${challengeId}`);
  }
  async createDailyAttempt(
    playerId: string,
    challengeId: string,
  ): Promise<boolean> {
    const key = `${playerId}:${challengeId}`;
    if (this.attempts.has(key)) return false;
    this.attempts.add(key);
    return true;
  }
}

let cached: OnlineDb | null = null;
/**
 * Production DB accessor. The Supabase client is intentionally not wired in
 * this phase: without a real project + credentials this returns
 * UnavailableDb, and every API answers 503 "online features unavailable"
 * while the offline game keeps working. Never fake a connection.
 */
export function getDb(): OnlineDb {
  if (cached) return cached;
  const configured =
    !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
    !!process.env.SUPABASE_SERVICE_ROLE_KEY;
  cached = new UnavailableDb();
  void configured; // becomes the Supabase-backed implementation once connected
  return cached;
}
export function isOnlineConfigured(): boolean {
  return (
    !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
    !!process.env.SUPABASE_SERVICE_ROLE_KEY &&
    !!process.env.SESSION_SECRET
  );
}
