# アーキテクチャ

```
src/
  app/            # Next.js App Router（layout / page / globals.css）
  components/     # TitleCreation / GameScreen / ResultEtc / SlotMachine / SymbolIcon / Avatar / Sheets
  game/           # 純粋TSエンジン（React非依存）: types / rng / slot / engine
  data/           # データ駆動: jobs(62) / basics(才能・家庭・物件) / events(158) / meta(実績・称号)
  stores/         # Zustand ストア（フェーズ遷移・永続化・二重取得防止の窓口）
  lib/            # audio(Web Audio合成) / storage(Zod検証つきlocalStorage) / share(X・Canvas画像)
scripts/simulate.ts  # Node で直接エンジンを回すバランス検証
tests/               # Vitest
e2e/                 # Playwright smoke
docs/
```

## 設計原則

- エンジンは React 非依存。状態は `GameState` のイミュータブルな変換（structuredClone + 純関数）で進める
- 乱数は2系統：ゲーム用（シード＋保存される rngState）と演出用（Math.random / fxSeed）。演出スキップで結果は変わらない
- 抽選は `commitSpin` で一度だけ確定し `spinId = seed + spin回数` で冪等化。`applySpin` は確定済み pendingSpin のみを適用する
- セーブは localStorage + Zod スキーマ検証。破損データは null にフォールバックしタイトルから再開可能
- 金額は全て円単位の整数。能力値は 0〜100 クランプを一元化（applyStats）
- フェーズは TITLE→CREATION→IDLE→SPINNING→REVEAL→EVENT→…→RESULT を型で管理し、画面遷移はストア経由のみ
