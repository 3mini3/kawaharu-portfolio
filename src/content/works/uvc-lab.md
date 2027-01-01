---
title: UVC Lab
description: Windowsで接続したカメラのパラメータをフルに使用できる研究・実験用カメラアプリ。YOLOE26を使用して、テキスト指定した物体へ自動フォーカスする機能も搭載。
year: 2026
medium: Rust / Windows / UVC
cover: /works/uvc-lab.png
icon: /paw.png
draft: false
---

露出やフォーカスなどの調整値を `.uvcpreset` ファイルとして保存・復元できます。

録画は Media Foundation から届く MJPEG・NV12・YUY2 を再エンコードせずネイティブ形式のまま記録し、YAML で複数カメラの反復撮影ルーチンも組めます。

カメラからのデータがどのように変換されているかを図で確認でき、撮影条件を論文に書くときの記録として使えます。

YOLOE26というOpen Vocablary Modelを使用して、テキストで指定した物体に対してフォーカスを追従する機能もついています。例えば「hand」と入力すれば、カメラに写った人の手に対して自動でフォーカスし続けます。

[GitHub リポジトリを見る ↗](https://github.com/3mini3/uvc-lab)
