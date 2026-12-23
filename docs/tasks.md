# タスク管理（GitHub Issue 相当）

仕様 §31 の Issue 構成を本ファイルで管理する。全 Epic ともローカルで実装・検証済み（状態：完了）。

## GitHub 連携状況（2026-12-24 Kanata 許可済み）

- リポジトリ作成先として個人アカウント `mizzz-ivr/life-jackpot`（public）が指定された
- GitHub MCP の `create_repository` は **403 Resource not accessible by integration** で失敗（GitHub App 統合にはリポジトリ作成権限がない）
- `gh` CLI は未ログイン、カスタムコネクタのトークンは ivRooom 組織専用スコープのため流用不可
- ローカル側は準備完了：`git init` 済み、初期コミット `bcf4557`、remote `https://github.com/mizzz-ivr/life-jackpot.git` 設定済み
- **残り1ステップ（Kanata 本人の操作）**：https://github.com/new で Owner=mizzz-ivr、Repository name=`life-jackpot`、Public、README/.gitignore/license は追加せず空リポジトリを作成
- 作成後にエージェント側で実施する作業：`git push -u origin main`（または MCP push_files）→ 下記15件の Epic Issue 登録 → GitHub Actions CI の結果確認 → Issue 番号を本ファイルと README に反映

| Epic                     | 内容                                                                | 状態                                         |
| ------------------------ | ------------------------------------------------------------------- | -------------------------------------------- |
| Epic｜Project Foundation | Next.js/TS/Tailwind/Zustand 基盤、CI、Vercel 対応                   | 完了                                         |
| Epic｜Game Engine        | フェーズ管理、年次精算、シード RNG、セーブ(Zod)                     | 完了                                         |
| Epic｜Slot System        | outcome-first 抽選、WILD、役判定、確率テーブル                      | 完了                                         |
| Epic｜Player Status      | 能力値10種、資産、家族                                              | 完了                                         |
| Epic｜Career System      | 職業62種、教育、昇進・転職・失業・引退                              | 完了                                         |
| Epic｜Life Events        | イベント158種、条件・クールダウン・選択肢                           | 完了                                         |
| Epic｜Economy            | 景気6状態、投資、住宅ローン、破産                                   | 完了                                         |
| Epic｜Bonus and Rush     | RUSH＋特殊モード11種、優先順位・期限管理                            | 完了                                         |
| Epic｜Visual Effects     | リーチ/フリーズ/虹/紙吹雪、スキップ・倍速・簡易演出、reduced-motion | 完了                                         |
| Epic｜Sound Design       | Web Audio 合成 BGM/SE、音量・ミュート保存                           | 完了                                         |
| Epic｜UI and UX          | タイトル/作成/メイン/イベント/リザルト、ボトムシート、レスポンシブ  | 完了                                         |
| Epic｜Achievements       | 実績54種、称号54種、図鑑、プレイ履歴                                | 完了                                         |
| Epic｜Result and Share   | スコアリング、X共有、PNG出力、シード再挑戦                          | 完了                                         |
| Epic｜Testing            | Vitest 27件、Playwright smoke、10,000×7 シミュレーション            | 完了（E2E 実行は CI/ローカルでブラウザDL要） |
| Epic｜Deployment         | Vercel 手順・ロールバック文書化                                     | 完了（実デプロイは権限待ち）                 |

GitHub Issue 登録状況：上記15 Epic はリポジトリ作成後に Issue として登録予定（番号は登録後にここへ反映する）。

残（意図的に未実装・将来拡張）:

- 結果の個別保存 URL / 公式ランキング（クライアント改変可能なため仕様上も将来拡張）
- 実機（iOS Safari 等）での最終確認
- Playwright の WebKit/Firefox プロジェクト追加
