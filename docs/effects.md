# 演出一覧（2.0）

## EffectDirector パターン（41種）

演出は抽選結果の提示専用であり、結果を変えない。虹演出は大当たり保証としてのみ使う。

| ID                | 名称                   | 効果音    | 紙吹雪 | 備考                |
| ----------------- | ---------------------- | --------- | ------ | ------------------- |
| omen-glow         | 前兆のざわつき         | heartbeat | —      | フラッシュ          |
| chance-enter      | 人生CHANCE突入         | rush      | 90枚   |                     |
| rush-enter        | RUSH突入               | rush      | 120枚  |                     |
| rush-continue     | RUSH継続               | levelup   | 50枚   |                     |
| rush-promote      | RUSH昇格               | bigWin    | 150枚  | フラッシュ          |
| super-rush-enter  | 超RUSH突入（金基調）   | bigWin    | 170枚  | フラッシュ          |
| god-rush-enter    | 神域RUSH突入（虹基調） | kakuhen   | 220枚  | フラッシュ          |
| awakening-enter   | 人生完全覚醒           | kakuhen   | 260枚  | シェイク フラッシュ |
| rush-end          | RUSH終了・報酬集計     | modeEnd   | —      |                     |
| pullback          | 引き戻し復活           | rush      | 110枚  | フラッシュ          |
| kakuhen-enter     | 人生確変突入           | kakuhen   | 220枚  | フラッシュ          |
| kakuhen-end       | 確変終了               | modeEnd   | —      |                     |
| mode-enter        | 特殊モード突入         | rush      | 110枚  |                     |
| mode-end          | 特殊モード終了         | modeEnd   | —      |                     |
| jackpot           | JACKPOT                | jackpot   | 180枚  | フラッシュ          |
| super-jackpot     | SUPER JACKPOT          | jackpot   | 240枚  | シェイク フラッシュ |
| long-freeze       | ロングフリーズ         | heartbeat | —      | スロー フラッシュ   |
| rainbow-guarantee | 虹演出（大当たり保証） | kakuhen   | 200枚  |                     |
| cutin-gold        | 金カットイン           | bigWin    | —      | フラッシュ          |
| warning           | 警告演出               | trouble   | —      | シェイク フラッシュ |
| shutter           | シャッター演出         | none      | —      | フラッシュ          |
| lightning         | 稲妻                   | bigWin    | —      | フラッシュ          |
| flame             | 炎演出                 | rush      | 60枚   | フラッシュ          |
| crack             | 画面割れ               | trouble   | —      | シェイク フラッシュ |
| blackout          | ブラックアウト＋無音   | none      | —      | フラッシュ          |
| puchun            | プチュン（静止）       | none      | —      | スロー フラッシュ   |
| revival           | 復活演出               | levelup   | 100枚  | フラッシュ          |
| redraw            | 再抽選演出             | rush      | —      | フラッシュ          |
| limit-break       | 限界突破               | bigWin    | 160枚  | シェイク            |
| god-descend       | 神降臨                 | kakuhen   | 200枚  | スロー フラッシュ   |
| time-leap         | タイムリープ           | rush      | —      | フラッシュ          |
| marriage          | 結婚セレモニー         | levelup   | 150枚  |                     |
| birth             | 誕生                   | levelup   | 90枚   |                     |
| bankruptcy        | 破産・資産崩壊         | trouble   | —      | シェイク フラッシュ |
| promotion         | 昇進・辞令             | levelup   | 70枚   |                     |
| graduation        | 合格発表               | levelup   | 90枚   |                     |
| premium-ending    | プレミアムエンディング | kakuhen   | 260枚  | フラッシュ          |
| reach             | リーチ                 | rareEvent | —      |                     |
| trouble           | トラブル               | trouble   | —      | シェイク            |
| big-win           | 大勝利                 | bigWin    | 120枚  |                     |
| win               | 勝利                   | win       | —      |                     |

## ライフイベント専用演出（21種）

| ID             | 名称                        | 使用 EffectDirector パターン |
| -------------- | --------------------------- | ---------------------------- |
| exam-pass      | 合格発表                    | graduation                   |
| qualification  | 結果の封筒                  | graduation                   |
| job-offer      | 採用通知                    | promotion                    |
| promotion-doc  | 辞令交付                    | promotion                    |
| doctor         | 医師免許                    | graduation                   |
| politician     | 開票速報                    | cutin-gold                   |
| prime-minister | 首相就任式                  | god-descend                  |
| startup        | 会社設立                    | big-win                      |
| ipo            | 上場の鐘                    | cutin-gold                   |
| marriage       | 結婚式                      | marriage                     |
| birth          | 家族アルバムに新しい1ページ | birth                        |
| myhome         | 鍵の引き渡し                | big-win                      |
| car            | 愛車のベールアップ          | cutin-gold                   |
| lottery        | 当選番号の発表              | rainbow-guarantee            |
| invest-success | チャート急上昇              | big-win                      |
| layoff         | 突然の知らせ                | warning                      |
| company-fail   | ニュース速報                | warning                      |
| bankruptcy     | 資産崩壊――そして再起へ      | bankruptcy                   |
| billionaire    | 長者番付ランクイン          | god-descend                  |
| retirement     | 現役生活スライドショー      | mode-end                     |
| ending         | 人生アルバム                | premium-ending               |
