# LIFE JACKPOT ― 人生大逆転

**たった一回のスピンが、人生を変える。**

18歳から80歳までの62年間を、3リールスロットと人生の選択で駆け抜ける
ブラウザ向け人生シミュレーション×スロット×ローグライトゲームです。
ログイン不要・完全クライアント動作・リアルマネー要素なし。

## ゲーム内容

- 1スピン = 1年、最大62スピンで1プレイ5〜10分
- 職業 **86種**（首相・医者・宇宙飛行士・神・世界的映画監督・火星開拓者などの特殊職チェーンを含む）
- ライフイベント **305種**（条件管理つき。連鎖イベント30系列はフラグで数年〜数十年後に後続が発生）
- 才能22種 × 家庭環境10種の初期抽選、進路選択（医学部・大学院・海外留学ほか）
- 特殊モード11種（人生絶頂RUSH、どん底モード、人生大逆転、神の気まぐれ…）
- 景気サイクル（大恐慌〜バブル）、投資・住宅ローン・破産と復活
- 人生評価100点制（SSS〜F）・称号106種・実績108種・図鑑・プレイ履歴
- 確変階層（人生CHANCE→絶頂RUSH→超→神域→完全覚醒＋特殊RUSH7種、ボーナススピンは年齢不進行）
- AUTO詳細（回数/速度/停止条件）、デイリーチャレンジ、人生新聞、人生アルバム
- 完全ログイン不要（世界ランキングはオンライン基盤の接続後に有効。未接続時は利用不可表示）
- シード付き再現性：同じシード＋同じ選択で同じ人生を再現可能
- リザルトのX共有・テキストコピー・PNG画像保存（1200×630 / 1080×1350）
- Web Audio APIによるシンセサイズBGM/SE（外部音源なし）

## 必要環境

- Node.js 22 LTS（20でも動作可）
- pnpm 9（`corepack enable && corepack prepare pnpm@9.15.4 --activate`、または `npm i -g pnpm@9.15.4`）

## ローカル起動

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

## ビルド / テスト / シミュレーション

```bash
pnpm build      # Production Build
pnpm start      # ビルド済みアプリの起動
pnpm lint       # ESLint
pnpm typecheck  # tsc --noEmit (strict)
pnpm test       # Vitest ユニットテスト
pnpm simulate   # 10,000プレイ × 7戦略のバランスシミュレーション（docs/balance.md 参照）
pnpm exec playwright install chromium && pnpm exec playwright test  # E2E
```

## ゲームデータの追加方法

- 職業：`src/data/jobs.ts` の行配列に1行追加（ID、年収、必要能力、必要学歴、前提職業、固有スキル等）
- イベント：`src/data/events.ts` のカテゴリに topic を追加（タイトル・本文・選択肢ラベル・成否テキスト）
- 才能・家庭・物件：`src/data/basics.ts`
- 実績・称号：`src/data/meta.ts`
- 演出：`src/components/SlotMachine.tsx` の演出タイムライン（fx ステート）に分岐を追加
- 確率テーブル：`src/game/slot.ts` の `BASE_TABLE` / `adjustedTable`

## Vercel デプロイ手順

1. このリポジトリを GitHub に push する
2. Vercel で「New Project」→ リポジトリを Import（Framework: Next.js が自動検出される）
3. 環境変数は不要。そのまま Deploy
4. main ブランチへの push が Production、PR ごとに Preview Deployment が自動生成される

> リポジトリは個人アカウント [`mizzz-ivr/life-jackpot`](https://github.com/mizzz-ivr/life-jackpot)（public）で作成・push 済みです（初版 commit `b033414e`）。Epic Issue 15 件（#1〜#15）も登録済みです。ただし `.github/workflows/ci.yml` は GitHub App の権限（403）で push できておらず、Owner 本人による Web エディタ等での追加が必要です（そのため Actions CI は未起動）。Vercel 本番デプロイは Kanata の次指示待ちです。

## ロールバック方法

- Vercel：Deployments 一覧から直前の正常なデプロイを「Promote to Production」
- コード：`git revert` で対象コミットを戻し、main へ push（自動で再デプロイ）

## アセットのライセンス

- シンボル・アバター・背景は全て本プロジェクト独自の SVG/CSS 実装（外部素材不使用）
- BGM/SE は Web Audio API でリアルタイム合成（外部音源不使用）
- フォントは Google Fonts（Noto Sans JP 系として M PLUS 1p / Orbitron、SIL Open Font License）
- アイコンは Lucide（ISC License）

## 技術構成

Next.js 15 (App Router) / React 19 / TypeScript strict / Tailwind CSS v4 /
Zustand / Zod / canvas-confetti / lucide-react / motion（依存に含む）/
Vitest / Playwright。ゲームエンジン（`src/game`）は React 非依存の純粋 TypeScript で、
Node 上でそのままシミュレーション可能です。

詳細は `docs/` を参照してください。
