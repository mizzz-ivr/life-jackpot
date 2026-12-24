# タスク管理（GitHub Issue 相当）

仕様 §31 の Issue 構成を本ファイルで管理する。全 Epic ともローカルで実装・検証済み（状態：完了）。

## GitHub 連携状況（2026-12-24 完了）

- リポジトリ：https://github.com/mizzz-ivr/life-jackpot（個人アカウント `mizzz-ivr`、public）— Kanata がブラウザで空リポジトリを作成
- 初版 push 済み：GitHub MCP `push_files` で 46 ファイルを main へ（commit `b033414e6dd0c773d8d8208007cc952889110050`）。読み戻し検証済み（package.json / src/game/engine.ts 一致）
- **未配置：`.github/workflows/ci.yml`** — workflow を含む push は GitHub App の制限で 403（Resource not accessible by integration）となり全体が失敗するため除外した。追加はブラウザの Web エディタ等、Owner 本人の操作が必要（ファイル自体はローカルに存在）。そのため GitHub Actions CI はまだ起動していない
- Epic Issue 15 件を登録済み（下表の番号）。重複チェック（search_issues）で既存 0 件を確認してから作成

| Epic                                                                                 | 内容                                                                | 状態                                         |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------- | -------------------------------------------- |
| Epic｜Project Foundation（[#1](https://github.com/mizzz-ivr/life-jackpot/issues/1)） | Next.js/TS/Tailwind/Zustand 基盤、CI、Vercel 対応                   | 完了                                         |
| Epic｜Game Engine（[#2](https://github.com/mizzz-ivr/life-jackpot/issues/2)）        | フェーズ管理、年次精算、シード RNG、セーブ(Zod)                     | 完了                                         |
| Epic｜Slot System（[#3](https://github.com/mizzz-ivr/life-jackpot/issues/3)）        | outcome-first 抽選、WILD、役判定、確率テーブル                      | 完了                                         |
| Epic｜Player Status（[#4](https://github.com/mizzz-ivr/life-jackpot/issues/4)）      | 能力値10種、資産、家族                                              | 完了                                         |
| Epic｜Career System（[#5](https://github.com/mizzz-ivr/life-jackpot/issues/5)）      | 職業62種、教育、昇進・転職・失業・引退                              | 完了                                         |
| Epic｜Life Events（[#6](https://github.com/mizzz-ivr/life-jackpot/issues/6)）        | イベント158種、条件・クールダウン・選択肢                           | 完了                                         |
| Epic｜Economy（[#7](https://github.com/mizzz-ivr/life-jackpot/issues/7)）            | 景気6状態、投資、住宅ローン、破産                                   | 完了                                         |
| Epic｜Bonus and Rush（[#8](https://github.com/mizzz-ivr/life-jackpot/issues/8)）     | RUSH＋特殊モード11種、優先順位・期限管理                            | 完了                                         |
| Epic｜Visual Effects（[#9](https://github.com/mizzz-ivr/life-jackpot/issues/9)）     | リーチ/フリーズ/虹/紙吹雪、スキップ・倍速・簡易演出、reduced-motion | 完了                                         |
| Epic｜Sound Design（[#10](https://github.com/mizzz-ivr/life-jackpot/issues/10)）     | Web Audio 合成 BGM/SE、音量・ミュート保存                           | 完了                                         |
| Epic｜UI and UX（[#11](https://github.com/mizzz-ivr/life-jackpot/issues/11)）        | タイトル/作成/メイン/イベント/リザルト、ボトムシート、レスポンシブ  | 完了                                         |
| Epic｜Achievements（[#12](https://github.com/mizzz-ivr/life-jackpot/issues/12)）     | 実績54種、称号54種、図鑑、プレイ履歴                                | 完了                                         |
| Epic｜Result and Share（[#13](https://github.com/mizzz-ivr/life-jackpot/issues/13)） | スコアリング、X共有、PNG出力、シード再挑戦                          | 完了                                         |
| Epic｜Testing（[#14](https://github.com/mizzz-ivr/life-jackpot/issues/14)）          | Vitest 27件、Playwright smoke、10,000×7 シミュレーション            | 完了（E2E 実行は CI/ローカルでブラウザDL要） |
| Epic｜Deployment（[#15](https://github.com/mizzz-ivr/life-jackpot/issues/15)）       | Vercel 手順・ロールバック文書化                                     | 完了（実デプロイは権限待ち）                 |

GitHub Issue 登録状況：15 Epic 全件を Issue #1〜#15 として登録済み（各行にリンク）。

残（意図的に未実装・将来拡張）:

- 結果の個別保存 URL / 公式ランキング（クライアント改変可能なため仕様上も将来拡張）
- 実機（iOS Safari 等）での最終確認
- Playwright の WebKit/Firefox プロジェクト追加

## v2 豪華化アップデート（Issue #16〜#21）

| Issue    | 内容                       | 状態                                 |
| -------- | -------------------------- | ------------------------------------ |
| Epic #16 | v2 豪華化アップデート      | 2.0 へ統合                           |
| S1 #17   | 共有画像の豪華化           | 完了（2.0 で3形式化）                |
| S2 #18   | 人生確変モード             | 完了（2.0 で階層化）                 |
| S3 #19   | イベント拡充               | 完了（305種）                        |
| S4 #20   | ライブイベント演出の豪華化 | 完了（EffectDirector＋専用演出21種） |
| S5 #21   | オートスピン               | 完了（2.0 で詳細化）                 |

## 2.0「人生覚醒アップデート」（Issue #22〜#28）

| Issue       | 内容                                                    | 状態                                                       |
| ----------- | ------------------------------------------------------- | ---------------------------------------------------------- |
| Epic #22    | 2.0 人生覚醒アップデート                                | 実装完了（恒久公開はブロック解除待ち）                     |
| Phase 1 #23 | デザイン刷新・SVGキャラ・メイン画面                     | 完了                                                       |
| Phase 2 #24 | リザルト刷新・共有画像3形式・新聞・アルバム             | 完了                                                       |
| Phase 3 #25 | 確変階層・演出エンジン・専用演出・AUTO詳細              | 完了                                                       |
| Phase 4 #26 | 完全ログイン不要のオンライン基盤                        | 足場完了（実接続は承認ゲート待ち、未接続時は利用不可明示） |
| Phase 5 #27 | イベント305種・職業86種・実績108種・称号106種・デイリー | 完了                                                       |
| Phase 6 #28 | バランス検証（balance-v2）・テスト・一時デプロイ確認    | 完了                                                       |

確定仕様の変更（2026-12-24）: 認証は完全ログイン不要化。Supabase Auth・ログイン画面は実装しない。旧 Phase 4 足場（auth 前提）は匿名設計へ作り替えた（docs/backend.md）。
