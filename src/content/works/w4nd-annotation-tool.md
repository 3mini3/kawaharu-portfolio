---
title: W4ND
description: SAM3・Molmo3 と Nano Banana 3 を組み合わせてマスクを整える画像アノテーションツール。
year: 2026
medium: Python / Gradio / SAM3 · Molmo3
cover: /works/w4nd-annotation-tool.png
---

## マスクの切り出し

プロンプトやクリックからマスクを切り出し、YOLO データセットを作れる画像アノテーションツールです。

ローカルの SAM3 や Molmo3 で検出し、クリックの包含・除外で輪郭を細かく整えられます。

## 境界の調整とラベル編集

難しい境界や重なりは Nano Banana 3 で再切り出しや個体分離ができ、操作単位の Undo で仕上げられます。

タイル推論や省メモリ切替、キーボードでのラベル修正・統合、パーツ階層編集も備えています。

[GitHub リポジトリ（3mini3/W4ND-annotation-tool） ↗](https://github.com/3mini3/W4ND-annotation-tool)
