# kawaharu.dev

Astro 6 と React 19 でホームとブログを静的生成します。記事の編集は GitHub だけで行えます。

[記事を編集する](https://github.com/3mini3/kawaharu-portfolio/tree/portfolio-preview/src/content/posts) ・ [記事を追加する](https://github.com/3mini3/kawaharu-portfolio/new/portfolio-preview/src/content/posts) ・ [プレビューの記事一覧](https://portfolio-preview.kawaharu-dev.pages.dev/posts/)

## GitHub で記事を書く

1. 上の「記事を追加する」を開き、ファイル名を `my-first-post.md` のように英小文字・数字・ハイフンで付けます。
2. 下の例を貼り付け、日付・タイトル・説明・本文を変更します。日付は引用符で囲みます。
3. **Preview** で Markdown を確認し、**Commit changes** で `portfolio-preview` に保存します。既存記事はファイルを開いて鉛筆ボタンで編集します。
4. **Actions → Astro build** でビルド結果を確認できます。GitHub への保存と Cloudflare への反映は別の操作です。

```md
---
title: "窓辺で読んだ本"
date: "2026-01-15"
description: "冬の午後に読み返した一冊のこと。"
category: "読書記録"
draft: false
---

## はじめに

ここから本文です。

## 読み終えて

段落の間は一行空けます。
```

- 必須項目は `title`、`date`、`description` です。記事タイトルは自動表示されるため、本文は `##`、小見出しは `###` を使います。
- ホーム、[記事一覧](https://portfolio-preview.kawaharu-dev.pages.dev/posts/)、RSS に日付の新しい順で反映されます。将来の日付でも掲載されます。
- `draft: true` の記事は生成しません。**このリポジトリは公開されています。下書きも GitHub の原稿と履歴から読めるため、非公開の内容はコミットしないでください。**
- URL は通常 `/posts/my-first-post/` です。旧記事の `permalink` は従来の URL を保つための値です。タイトル変更時も残してください。
- `icon` は省略時に `/book.svg`、`category` は「ブログ」です。`cardTitle` と `subtitle` はホーム専用の短い表示名です。既存記事の改題時にはこちらも見直してください。
- 画像は `public/posts/my-first-post/photo.jpg` に置き、本文に `![写真の説明](/posts/my-first-post/photo.jpg)` と書きます。`public/` 以下のファイルは下書きでも配信されます。

## ビルドと配信

Bun（`package.json` の `packageManager` で指定した 1.3.5 以降）と Node.js 24（Astro 6 の実行ランタイム）を推奨します。初回は `bun install --frozen-lockfile`、開発中は `bun run dev`、静的生成は `bun run build`、生成結果の確認は `bun run preview` です。出力先の `dist/` は直接編集しません。

GitHub で原稿を更新した場合は、作業ツリーがクリーンなことを確認してから次を実行します。各段階が成功したときだけ次に進みます。

```powershell
git switch portfolio-preview
git pull --ff-only origin portfolio-preview
bun install --frozen-lockfile
bun run build
bunx wrangler pages deploy dist --project-name kawaharu-dev --branch portfolio-preview
```

このコマンドはプレビュー専用です。既存の Hugo 本番サイトは別管理です。作品一覧・詳細やリンク集などが未移行のため、このビルドだけで本番を置き換えないでください。

## 編集箇所

- `src/content/posts/` に Markdown、`src/content.config.ts` に入力規則、`src/posts.ts` に公開判定と並び順があります。
- `src/layouts/Cafe.astro` は記事・一覧・見本で共通です。`/reading/` は noindex のデザイン見本です。
- `src/pages/index.astro` はホーム、`src/content/works/*.md` は作品用です。記事用の JSON 更新は不要です。
- `public/scene.js` は空と昼夜の切り替え、`src/sky.js` と `public/reading/cafe.js` は各画面の再生を制御します。


## 作品を展示する

`src/content/works/kawaharu-dev.md` を参考に、新しい Markdown ファイルを追加します。
ファイル名が個別ページの URL、本文が制作ノートになります。年は整数、cover は
`public/` 以下の画像の URL（推奨 480×300）です。icon は省略可能です。
`draft: true` で非公開にできます。ホームの風景を使う kawaharu-dev を先頭に、以降は年の降順、
同年は ID 順で、壁面ごとに4作品、縦画面では1作品ずつ表示します。

額・銘板・壁面の再生成はリポジトリ直下で
`aseprite -b --script-param dir=. --script artwork/museum.lua` を実行します。
