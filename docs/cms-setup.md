# Sveltia CMS セットアップガイド（kawaharu.dev）

このリポジトリでは、ブラウザ上の `/admin/` から **POSTS（ブログ記事）** と **WORKS（作品）** を作成・編集・削除できる Git ベース CMS（**Sveltia CMS**）を導入しています。

GitHub OAuth 認証は Cloudflare Pages Functions（`functions/api/auth.js` / `functions/api/callback.js`）経由で動作します。シークレットはコードに含めず、Cloudflare Pages の環境変数に設定します。

---

## 構成ファイル

- `public/admin/index.html` — `/admin/` の管理画面エントリーポイント（`noindex, nofollow` 指定）
- `public/admin/config.yml` — Sveltia CMS の設定（POSTS / WORKS コレクション定義、画像保存先、GitHub バックエンド設定）
- `functions/api/auth.js` — GitHub OAuth 認可開始エンドポイント（`GET /api/auth`、CSRF 対策の `state` Cookie を発行）
- `functions/api/callback.js` — GitHub OAuth コールバック・アクセストークン交換エンドポイント（`GET /api/callback`）

---

## 1. GitHub OAuth App を作成する

1. GitHub にログインし、**Settings → Developer settings → OAuth Apps → New OAuth App** を開きます。
2. 以下を入力して **Register application** をクリックします。

| 項目 | プレビュー環境（現在） |
| --- | --- |
| **Application name** | `kawaharu.dev CMS (Preview)` など任意 |
| **Homepage URL** | `https://portfolio-preview.kawaharu-dev.pages.dev` |
| **Authorization callback URL** | `https://portfolio-preview.kawaharu-dev.pages.dev/api/callback` |

3. 作成後の画面で **Client ID** を控えます。
4. **Generate a new client secret** をクリックし、表示された **Client secret** を控えます（再表示できないため注意）。

---

## 2. Cloudflare Pages に環境変数を設定する

1. Cloudflare ダッシュボードで **Workers & Pages → `kawaharu-dev`** を開きます。
2. **Settings → Variables and Secrets**（または Environment variables）を開きます。
3. **Preview** 環境（本番でも使う場合は **Production** 環境にも）に以下の 2 つを登録します。

| 変数名 | 値 | 種別 |
| --- | --- | --- |
| `GITHUB_CLIENT_ID` | 手順 1 の Client ID | Text / Secret |
| `GITHUB_CLIENT_SECRET` | 手順 1 の Client secret | **Secret（暗号化）** |

4. 環境変数を保存した後、Cloudflare Pages を再デプロイします（Pages Functions はデプロイ時に環境変数が反映されます）。

```powershell
bun run build
bunx wrangler pages deploy dist --project-name kawaharu-dev --branch portfolio-preview
```

> `wrangler pages deploy dist` をリポジトリ直下で実行すると、`functions/` ディレクトリも自動的にビルド・デプロイされます。

---

## 3. `/admin/` からログインして使う

1. ブラウザで `https://portfolio-preview.kawaharu-dev.pages.dev/admin/` を開きます。
2. **GitHub でログイン**（Sign in with GitHub）をクリックします。
3. ポップアップで GitHub の認可画面が開くので許可すると、自動的に管理画面へログインします。
4. 左メニューの **ブログ記事（POSTS）** / **作品（WORKS）** から記事や作品を作成・編集・削除できます。
5. 保存すると `3mini3/kawaharu-portfolio` の `portfolio-preview` ブランチへ直接コミットされます。

### 記事・作品の反映と注意点

- **単一ソース構成**: POSTS は `src/content/posts/*.md`、WORKS は `src/content/works/*.md` が単一ソースとなっており、ホーム・記事一覧・個別記事・RSS・作品回廊（美術館ギャラリー）・個別作品ページのすべてに自動反映されます。
- **画像アップロード**:
  - ブログ記事の画像は `public/posts/`（URL: `/posts/...`）
  - 作品の展示画像（`cover`）は `public/works/`（URL: `/works/...`、推奨 480×300px）
- **下書き（`draft: true`）の注意**: リポジトリが公開設定のため、`draft: true` でも GitHub 上の原稿や履歴は閲覧可能です。非公開情報はコミットしないでください。
- **カスタム URL（`permalink`）**: 既存記事の URL を維持するための項目です。新規記事では空欄のままにしてください（ファイル名が `/posts/<ファイル名>/` になります）。

---

## 4. 本番ドメイン（`https://kawaharu.dev`）へ切り替えるとき

本番へ移行する際は、以下の 3 箇所を更新します。

1. `public/admin/config.yml`:
   - `backend.branch`: 本番用ブランチ名（例: `main`）
   - `backend.base_url`: `https://kawaharu.dev`
   - `site_url` / `display_url`: `https://kawaharu.dev`
2. GitHub OAuth App（または本番用の新しい OAuth App を作成）:
   - **Homepage URL**: `https://kawaharu.dev`
   - **Authorization callback URL**: `https://kawaharu.dev/api/callback`
3. Cloudflare Pages の **Production** 環境変数に `GITHUB_CLIENT_ID` と `GITHUB_CLIENT_SECRET` を設定してデプロイ。

---

## 5. ローカルでの動作確認手順

### 静的サイト + `/admin/` の確認

```powershell
bun run build
bun run preview
```

ブラウザで `http://localhost:4321/admin/` を開くと、Sveltia CMS のログイン画面と `config.yml` の読み込みを確認できます。

### Cloudflare Pages Functions（`/api/auth`, `/api/callback`）を含めたローカル確認

リポジトリ直下に `.dev.vars`（Git にはコミットしないこと）を作成します。

```ini
GITHUB_CLIENT_ID=your_local_oauth_client_id
GITHUB_CLIENT_SECRET=your_local_oauth_client_secret
```

ビルド後に `wrangler pages dev` を起動します。

```powershell
bun run build
bunx wrangler pages dev dist
```

`http://localhost:8788/api/auth` にアクセスすると、GitHub OAuth の認可 URL へのリダイレクト（`302`）と `sveltia_oauth_state` Cookie の発行を確認できます。
（ローカルで実際に GitHub ログインまで通す場合は、Callback URL を `http://localhost:8788/api/callback` にした開発用 GitHub OAuth App を別途作成してください。）
