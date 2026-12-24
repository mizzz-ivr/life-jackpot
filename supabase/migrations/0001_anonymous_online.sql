-- LIFE JACKPOT 2.0: 完全ログイン不要のオンライン基盤（0001）
--
-- 前提: Supabase (PostgreSQL 15+)。ただし Supabase Auth は使わない。
-- Supabase は PostgreSQL としてのみ使い、auth.users への依存はない。
-- 適用は Supabase CLI 経由のみ（手順は docs/backend.md）。未適用でも
-- アプリの通常動作（オフライン完結）には影響しない。
--
-- 設計原則:
-- - プレイヤーは「匿名プレイヤー」。登録・ログイン・メール・パスワードは存在しない。
-- - 公開用 player id とセッション秘密は分離する。セッション秘密は
--   ハッシュ化して保存し、平文は Cookie（HttpOnly）でのみ運ぶ。
-- - 書き込みは Next.js サーバー側 API 経由のみ。RLS は全テーブルで有効化し、
--   クライアント（anon/authenticated）向けポリシーは作らない
--   （= ブラウザから直接テーブルを読み書きできない）。
-- - スコアはサーバー再計算で確定した game_results のみを正とする。

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- anonymous_players: 匿名プレイヤー（ログイン情報は一切持たない）
-- ---------------------------------------------------------------------------
create table public.anonymous_players (
  id uuid primary key default gen_random_uuid(),
  -- 公開用 ID（ランキング表示などに出してよい識別子。秘密ではない）
  public_id text not null unique,
  display_name text not null check (char_length(display_name) between 1 and 16),
  avatar integer not null default 0 check (avatar between 0 and 5),
  -- ランキングへの公開可否（プレイヤー設定）
  ranking_public boolean not null default true,
  is_debug boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

comment on table public.anonymous_players is '匿名プレイヤー。メール/パスワード/SNS 情報は収集しない';

-- ---------------------------------------------------------------------------
-- anonymous_sessions: サーバー発行セッション（秘密はハッシュのみ保存）
-- ---------------------------------------------------------------------------
create table public.anonymous_sessions (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.anonymous_players (id) on delete cascade,
  -- セッション秘密の SHA-256 ハッシュ。平文は保存しない
  secret_hash text not null check (secret_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  revoked_at timestamptz
);

create index anonymous_sessions_player_idx on public.anonymous_sessions (player_id);
create index anonymous_sessions_active_idx
  on public.anonymous_sessions (secret_hash)
  where revoked_at is null;

-- ---------------------------------------------------------------------------
-- seasons: ランキング集計期間（active は最大1件）
-- ---------------------------------------------------------------------------
create table public.seasons (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  engine_version text not null,
  status text not null default 'scheduled'
    check (status in ('scheduled', 'active', 'ended', 'archived')),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create unique index seasons_single_active_idx
  on public.seasons ((1))
  where status = 'active';
create index seasons_period_idx on public.seasons (starts_at, ends_at);

-- ---------------------------------------------------------------------------
-- daily_challenges: JST 日替わり共通条件
-- ---------------------------------------------------------------------------
create table public.daily_challenges (
  id uuid primary key default gen_random_uuid(),
  challenge_date date not null unique,
  seed text not null,
  rule_id text not null,
  engine_version text not null,
  title text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- game_runs: 公式ラン台帳（サーバー発行 ID・サーバー管理シード）
-- ---------------------------------------------------------------------------
create table public.game_runs (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.anonymous_players (id) on delete cascade,
  season_id uuid references public.seasons (id) on delete set null,
  daily_challenge_id uuid references public.daily_challenges (id) on delete set null,
  -- サーバーが発行するシード（公式ラン用）。通常プレイのローカルシードとは別
  seed text not null check (char_length(seed) between 1 and 32),
  engine_version text not null,
  idempotency_key uuid not null unique,
  status text not null default 'started'
    check (status in ('started', 'submitted', 'verified', 'rejected')),
  is_debug boolean not null default false,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  check (finished_at is null or finished_at >= started_at)
);

create index game_runs_player_idx on public.game_runs (player_id, started_at desc);
create index game_runs_verify_queue_idx on public.game_runs (started_at)
  where status = 'submitted';

-- ---------------------------------------------------------------------------
-- game_run_actions: 検証用操作履歴（入力だけを記録する）
-- ---------------------------------------------------------------------------
create table public.game_run_actions (
  id bigint generated always as identity primary key,
  run_id uuid not null references public.game_runs (id) on delete cascade,
  seq integer not null check (seq >= 0),
  action_type text not null check (action_type in (
    'create', 'education', 'job', 'spin', 'bonus_spin', 'event_choice',
    'policy', 'buy_property', 'sell_property', 'invest', 'sell_stocks', 'other'
  )),
  age integer check (age between 18 and 80),
  choice_index integer check (choice_index between 0 and 20),
  target_id text,
  amount bigint check (amount >= 0),
  unique (run_id, seq)
);

create index game_run_actions_run_idx on public.game_run_actions (run_id, seq);

-- ---------------------------------------------------------------------------
-- game_results: 検証済み結果（ランキングの正）
-- ---------------------------------------------------------------------------
create table public.game_results (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null unique references public.game_runs (id) on delete cascade,
  player_id uuid not null references public.anonymous_players (id) on delete cascade,
  score integer not null check (score between 0 and 100),
  rank text not null check (rank in ('SSS', 'SS', 'S', 'A', 'B', 'C', 'D', 'E', 'F')),
  title_name text not null,
  rep_job_name text,
  net_worth bigint not null,
  lifetime_income bigint not null default 0,
  max_salary bigint not null default 0,
  happiness integer not null default 0,
  jackpots integer not null default 0,
  max_rush integer not null default 0,
  billionaire_age integer,
  pm_age integer,
  verified_at timestamptz not null default now()
);

create index game_results_player_idx on public.game_results (player_id, verified_at desc);

-- ---------------------------------------------------------------------------
-- daily_attempts: 公式デイリー挑戦（匿名 ID 単位で1日1回）
-- ---------------------------------------------------------------------------
create table public.daily_attempts (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.anonymous_players (id) on delete cascade,
  challenge_id uuid not null references public.daily_challenges (id) on delete cascade,
  run_id uuid references public.game_runs (id) on delete set null,
  status text not null default 'started'
    check (status in ('started', 'finished')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  -- 匿名 ID 単位の一意制約。別端末では別 ID になる限界は仕様として明示する
  unique (player_id, challenge_id)
);

-- ---------------------------------------------------------------------------
-- leaderboard_entries: 期間×カテゴリ×プレイヤーの最高記録のみ
-- ---------------------------------------------------------------------------
create table public.leaderboard_entries (
  id uuid primary key default gen_random_uuid(),
  period text not null check (period in ('daily', 'weekly', 'monthly', 'alltime', 'daily_challenge')),
  category text not null check (category in (
    'score', 'net_worth', 'lifetime_income', 'max_salary', 'comeback',
    'happiness', 'jackpots', 'max_rush', 'billionaire_age', 'pm_age'
  )),
  player_id uuid not null references public.anonymous_players (id) on delete cascade,
  result_id uuid not null references public.game_results (id) on delete cascade,
  value numeric not null,
  achieved_at timestamptz not null default now(),
  -- 同一期間・カテゴリ・プレイヤーは最高記録のみ掲載（大量占有防止）
  unique (period, category, player_id)
);

create index leaderboard_board_idx
  on public.leaderboard_entries (period, category, value desc, achieved_at asc);

-- ---------------------------------------------------------------------------
-- RLS: 全テーブル有効化。クライアント向けポリシーは作らない
-- （ブラウザから直接の読み書きは不可。アクセスはサーバー API 経由のみ）
-- ---------------------------------------------------------------------------
alter table public.anonymous_players enable row level security;
alter table public.anonymous_sessions enable row level security;
alter table public.seasons enable row level security;
alter table public.daily_challenges enable row level security;
alter table public.game_runs enable row level security;
alter table public.game_run_actions enable row level security;
alter table public.game_results enable row level security;
alter table public.daily_attempts enable row level security;
alter table public.leaderboard_entries enable row level security;
