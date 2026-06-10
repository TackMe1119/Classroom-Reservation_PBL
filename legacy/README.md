# 旧バージョン（2025年度 PBL 制作）

このディレクトリには、PBL の授業で制作した初代の教室予約システムを当時のまま保存しています。
リポジトリルートにあるのは、これをベースに作り直した新バージョンです。

## 起動方法

```bash
cd legacy
npm install
npm start
```

## 構成

- `server.js` — Express + SQLite3 によるバックエンド（申請を5分ごとのバッチで処理する方式）
- `public/` — バニラ JS / HTML / CSS のフロントエンド
