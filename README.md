# かわはる · 星巡り

Astro 6 と React 19 を使った kawaharu.dev のトップページです。Node.js 24 推奨。

```sh
npm ci
npm run dev
```

本番用の静的ファイルは `npm run build` で dist に出力します。`npm run preview` で確認できます。公開時は既存の /works/ と /posts/ 以下を維持してください。このプロジェクトに一覧・詳細ページは含まれません。

## 更新する場所

- src/entries.json の works と posts を表示したい順に並べます。title、description、href、icon が必須です。subtitle はスマホで改行する後半部分、version は任意のバージョン表記です。説明はモックの文面です。
- src/Listing.astro で各欄を出力します。空の欄は非表示です。JavaScript 有効時は3件ずつ、それ以外では全件を表示します。
- src/pages/index.astro にプロフィールと外部リンク、src/layout.css にレイアウトがあります。
- src/Controls.jsx は背景表示・再生制御と画像ダイアログを担当します。星の座標計算と Canvas 2D の描画は src/sky.js に分離しています。星の毎フレームの座標は React の状態には保存しません。
- public に配信用画像、アイコン、フォントとライセンスを置きます。プロフィール画像は元の大きさで配信されます。

CMS、AI対話、配信先の設定は含みません。
