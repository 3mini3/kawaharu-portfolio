---
title: UVC Lab
description: 露出やフォーカスをファイルで再現できる、Windows 向け UVC カメラ実験ワークベンチ。
year: 2026
medium: Rust / Windows / UVC
cover: /works/uvc-lab.png
---

## カメラ設定の保存と復元

画像処理の実験で同じカメラ設定を何度でも再現したくて作った、Windows x64 向けの UVC カメラワークベンチです。

プレビューと DirectShow によるドライバ制御を一画面にまとめ、露出やフォーカスなどの調整値を `.uvcpreset` ファイルとして保存・復元できます。

## 録画と反復撮影

録画は Media Foundation から届く MJPEG・NV12・YUY2 を再エンコードせずネイティブ形式のまま記録し、YAML で複数カメラの反復撮影ルーチンも組めます。

古いフレームを溜め込まない低遅延設計に加え、USB 帯域や変換経路の確認、カラーバーのデモモードやオフライン物体フォーカスも備えています。

[GitHub リポジトリを見る ↗](https://github.com/3mini3/uvc-lab)
