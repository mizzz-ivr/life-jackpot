// Client for the no-login online features.
// Every call is failure-tolerant: when the API answers 503 (not connected),
// callers get { available: false } and the offline game keeps working.
// Nothing here blocks game start.
export interface OnlinePlayer {
  publicId: string;
  tag?: string;
  displayName: string;
  avatar: number;
  rankingPublic?: boolean;
}
export type OnlineResult<T> =
  ({ available: true } & T) | { available: false; message?: string };

async function call<T>(
  path: string,
  init?: RequestInit,
): Promise<OnlineResult<T>> {
  try {
    const res = await fetch(path, {
      ...init,
      headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
    });
    const body = (await res.json().catch(() => null)) as
      ({ available: boolean; message?: string } & T) | null;
    if (!body || body.available !== true)
      return { available: false, message: body?.message };
    return body as OnlineResult<T>;
  } catch {
    return { available: false };
  }
}

export function ensureSession(): Promise<
  OnlineResult<{ player: OnlinePlayer; restored: boolean }>
> {
  return call("/api/session", { method: "POST" });
}
export function fetchPlayer(): Promise<OnlineResult<{ player: OnlinePlayer }>> {
  return call("/api/player");
}
export function updatePlayer(patch: {
  displayName?: string;
  avatar?: number;
  rankingPublic?: boolean;
}): Promise<OnlineResult<{ player: OnlinePlayer }>> {
  return call("/api/player", {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}
export function deleteOnlinePlayer(): Promise<
  OnlineResult<{ deleted: boolean }>
> {
  return call("/api/player", { method: "DELETE" });
}
export interface BoardEntryDto {
  position: number;
  displayName: string;
  tag: string;
  value: number;
  achievedAt: number;
}
export function fetchLeaderboard(
  period: string,
  category: string,
): Promise<OnlineResult<{ entries: BoardEntryDto[] }>> {
  return call(
    `/api/leaderboard?period=${encodeURIComponent(period)}&category=${encodeURIComponent(category)}`,
  );
}
export function fetchMyStanding(
  period: string,
  category: string,
): Promise<
  OnlineResult<{ standing: { position: number; entry: BoardEntryDto } | null }>
> {
  return call(
    `/api/leaderboard/me?period=${encodeURIComponent(period)}&category=${encodeURIComponent(category)}`,
  );
}
export function fetchDaily(): Promise<
  OnlineResult<{
    date: string;
    rule: { id: string; name: string; desc: string };
    officialRemaining: boolean | null;
  }>
> {
  return call("/api/daily");
}
