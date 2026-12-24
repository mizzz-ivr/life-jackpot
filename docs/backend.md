# バックエンド設計書（2.0: 完全ログイン不要のオンライン基盤）

## 0. 現在の状態（先に読むこと）

- 本書は **Supabase（PostgreSQL としてのみ使用）前提の設計と実装済み足場**。現時点で Supabase への **実接続はしていない**。
- **認証は存在しない**: ユーザー登録・ログイン・OAuth・Supabase Auth は使わない。`auth.users` への依存はない。
- 未接続の間、オンライン機能は **利用不可** と明示される:
  - API（`/api/session` ほか全 Route Handlers）は **503** `{ available: false, message: "オンライン機能は現在利用できません" }` を返す。
  - ランキング画面は「オンライン機能は現在利用できません」と表示し、ローカル記録（自己ベスト等）を代わりに見せる。
  - 通常ゲーム（タイトル〜リザルト、AUTO、確変、イベント、ローカルセーブ、画像共有、実績、図鑑）はバックエンドに一切依存せず正常動作する。これが足場の合格条件。
- サーバー側ロジック（匿名セッション発行・検証、名前バリデーション、ランキング集計、二重投稿防止、デイリー一意制約）は `src/server/` に実装し、インメモリ DB（`MemoryDb`）で単体テスト済み。**接続していないランキングを実装済み・動作済みと報告しない。**

## 1. 方針

| 項目           | 内容                                                                                                                 |
| -------------- | -------------------------------------------------------------------------------------------------------------------- |
| 識別           | 初回アクセス時にサーバーが匿名 playerId を自動発行（ユーザー操作なし）                                               |
| セッション     | サーバー発行のランダム秘密 + HttpOnly Cookie（Secure / SameSite=Lax / 90日）。DB には秘密の SHA-256 ハッシュのみ保存 |
| 公開 ID と秘密 | 分離する。公開用 `public_id` はランキング表示用。クライアント申告の playerId だけでは本人判定しない                  |
| プレイヤー名   | 初回は自動生成（プール＋番号）。1〜16文字で自由変更可。URL・宣伝・不適切文字列・HTML 風文字列を検証で拒否            |
| ランキング登録 | ゲーム終了時にボタン1つ。同一期間・カテゴリ・匿名IDでは最高記録のみ掲載                                              |
| デイリー       | 公式挑戦は匿名ID単位で1日1回（DB一意制約）。別端末では別IDになる限界を UI と本書に明示                               |
| 収集しない情報 | メール、電話番号、パスワード、SNS アカウント情報、フィンガープリント                                                 |

## 2. アーキテクチャ

```mermaid
flowchart LR
  subgraph Client["ブラウザ"]
    UI["ゲーム UI（オフライン完結）"]
    ON["src/lib/online.ts（失敗時は available:false）"]
  end
  subgraph Next["Next.js サーバー"]
    API["Route Handlers /api/*"]
    SRV["src/server/*（セッション/検証/集計）"]
  end
  subgraph Supa["Supabase（PostgreSQL のみ）"]
    DB[("PostgreSQL + RLS")]
  end
  UI --> ON --> API --> SRV --> DB
```

- 書き込みは原則 Next.js サーバー側 API 経由のみ。特権キー（service_role）はサーバーだけが持ち、ブラウザへ送られるコードには含めない。
- `src/server/db.ts` の `OnlineDb` インターフェースが DB 境界。実接続時は Supabase 実装を差し込む。現状は `UnavailableDb`（全 API が 503 になる）＋テスト用 `MemoryDb`。

## 3. ER 図 / テーブル

正本は `supabase/migrations/0001_anonymous_online.sql`。

```mermaid
erDiagram
  anonymous_players ||--o{ anonymous_sessions : "所有"
  anonymous_players ||--o{ game_runs : "開始"
  anonymous_players ||--o{ game_results : "確定"
  anonymous_players ||--o{ daily_attempts : "挑戦"
  anonymous_players ||--o{ leaderboard_entries : "掲載"
  game_runs ||--o{ game_run_actions : "操作履歴"
  game_runs ||--o| game_results : "検証済み"
  daily_challenges ||--o{ daily_attempts : "対象"
  seasons ||--o{ game_runs : "期間"
```

| テーブル              | 要点                                                               |
| --------------------- | ------------------------------------------------------------------ |
| `anonymous_players`   | `public_id` UNIQUE、表示名 1〜16文字、`ranking_public`、`is_debug` |
| `anonymous_sessions`  | `secret_hash`（SHA-256）のみ保存、期限・失効管理                   |
| `seasons`             | active 最大1件（部分一意インデックス）、エンジン版固定             |
| `daily_challenges`    | `challenge_date` UNIQUE（JST）                                     |
| `game_runs`           | サーバー発行 ID・シード、`idempotency_key` UNIQUE、状態遷移        |
| `game_run_actions`    | `UNIQUE(run_id, seq)`、記録はプレイヤー入力のみ                    |
| `game_results`        | 検証済み結果のみ。`run_id` UNIQUE                                  |
| `daily_attempts`      | `UNIQUE(player_id, challenge_id)` で公式1日1回を物理的に防止       |
| `leaderboard_entries` | `UNIQUE(period, category, player_id)` で最高記録のみ掲載           |

## 4. RLS 方針

全テーブルで RLS を有効化し、**クライアント向けポリシーは作らない**（ブラウザから直接テーブルを読み書きできない）。アクセスはサーバー API 経由のみで、API 側がセッション検証・Zod 検証・レート制限・Origin 検証を行う。

## 5. API 仕様

| API                          | 内容                                                                       |
| ---------------------------- | -------------------------------------------------------------------------- |
| `POST /api/session`          | 匿名セッション発行/復元。初回はプレイヤーを自動作成し Cookie を返す        |
| `GET /api/player`            | 自分の公開プロフィール（名前・タグ・アバター・公開設定）                   |
| `PATCH /api/player`          | 名前・アバター・ランキング公開設定の変更（Origin 検証あり）                |
| `DELETE /api/player`         | 自分の匿名データをサーバーから削除し Cookie を破棄                         |
| `GET /api/daily`             | 当日チャレンジ（JST）と公式挑戦の残り可否                                  |
| `POST /api/runs`             | 公式ラン開始。サーバーが ID とシードを発行。冪等キーで再送に同一ランを返す |
| `POST /api/runs/:id/actions` | 操作履歴の追記（seq 重複は拒否）                                           |
| `POST /api/runs/:id/finish`  | 終了・検証。申告値は信用せず、再計算結果のみ保存（§6）                     |
| `GET /api/leaderboard`       | 期間×カテゴリの TOP100（公開、ログイン不要）                               |
| `GET /api/leaderboard/me`    | 自分の順位と前後                                                           |
| `POST /api/leaderboard`      | 互換用エンドポイントは設けない（登録は finish 経由のみ）                   |

変更系 API は Origin 検証 + セッション単位レート制限を行う。全 API は未接続時に 503 を返す。

## 6. サーバー再計算による検証

- クライアント申告の最終スコア・資産は直接保存しない。`game_runs`（サーバー発行シード）+ `game_run_actions`（入力履歴）を正とし、検証でエンジン（純粋 TS + シード RNG）を再生して再計算する。
- 現フェーズの検証器（`src/server/verify.ts`）は構造検証（seq の欠番・重複検出）まで実装し、再計算ワーカー未接続の間は verdict を `pending` として **未検証の記録をランキングへ載せない**。
- 不正対策: スコア上限の事前検証（`claimPlausible`）、二重投稿防止（冪等キー UNIQUE + 結果 UNIQUE）、デバッグ除外（`is_debug` をランへ複写）、異常頻度のレート制限。
- **限界の明記**: フルリプレイ検証でもシード解析・最適手順探索を完全には防げない。防げるのは結果の捏造・改竄であり、探索による最適化ではない。UI 文言でも「不正完全防止」とは謳わない。

## 7. データ引き継ぎ（ローカル）

- エクスポート/インポートはブラウザ側（設定画面）で JSON 形式。含まれるのはセーブ・実績・図鑑・設定・履歴・進行中ゲーム。
- **セッション秘密・Cookie・API キーは含めない**。インポートした結果は公式ランキングへ直接登録できない（ローカル記録として扱う）。

## 8. バックアップ / ロールバック

| 対象       | 方針                                                                            |
| ---------- | ------------------------------------------------------------------------------- |
| DB         | Supabase の自動バックアップ前提。Migration は前進のみ、打ち消しは新規番号で追加 |
| アプリ     | Vercel の前デプロイへ切替。API は後方互換を保つ                                 |
| 検証不具合 | `game_runs` / `game_run_actions` が全件残るため再検証可能                       |

## 9. ローカル起動手順（定義のみ・本フェーズでは実接続しない）

```bash
pnpm install
supabase start          # ローカル PostgreSQL（Docker）
supabase migration up   # 0001_anonymous_online.sql を適用
cp .env.example .env.local  # ローカル値のみ記入（コミット禁止）
pnpm dev
```

本番プロジェクトへの接続・Migration 適用は Kanata の個別承認ゲート。

## 10. env 一覧

| 変数                            | 公開             | 用途                                        |
| ------------------------------- | ---------------- | ------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | 公開可           | Supabase プロジェクト URL                   |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 公開可           | anon キー（直接書き込みは RLS で不可）      |
| `SUPABASE_SERVICE_ROLE_KEY`     | **サーバー専用** | サーバー API からの DB アクセス             |
| `SESSION_SECRET`                | **サーバー専用** | セッション Cookie の署名                    |
| `NEXT_PUBLIC_GAME_URL`          | 公開可           | 共有画像への URL 記載（未設定なら付けない） |

## 11. 実接続フェーズの残作業

1. Supabase プロジェクト作成（承認ゲート）と env 設定
2. `OnlineDb` の Supabase 実装（`@supabase/supabase-js` 導入）
3. Migration のローカル検証 → 本番適用（承認ゲート）
4. 再計算ワーカー（エンジン再生ジョブ）の実装
5. 公式ラン開始時のクライアント側ラン取得・操作履歴送信の配線
