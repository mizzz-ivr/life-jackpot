# デプロイ

## 前提

- 環境変数不要。外部 API 通信なし。Serverless Functions なし（全て静的/クライアント）

## Vercel（GitHub 連携）

1. GitHub にリポジトリを作成し push
2. Vercel → New Project → Import Git Repository
3. Framework Preset: Next.js（自動検出）、Build Command: `pnpm build`、Install: `pnpm install`
4. Deploy。main = Production、PR = Preview が自動

## CLI デプロイ（任意）

```bash
pnpm dlx vercel        # プレビュー
pnpm dlx vercel --prod # 本番
```

## ロールバック

- Vercel ダッシュボード → Deployments → 正常なデプロイを Promote to Production
- もしくは `git revert <commit>` → push

## CI

GitHub Actions（`.github/workflows/ci.yml`）：install → format check → lint → typecheck → unit test → build、別ジョブで Playwright (Chromium)。

## 現状

デプロイ権限の明示がないため実デプロイは未実施。ローカル Production Build 成功済み（`pnpm build`）。
