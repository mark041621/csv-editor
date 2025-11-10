# CSV Editor (React frontend, TypeScript backend)

このリポジトリは、CSV をアップロードしてブラウザ上で編集し、編集後の CSV をダウンロードできるシンプルな Web アプリの雛形です。

- フロントエンド: React + Vite + TypeScript
- バックエンド: Express + TypeScript

## 準備と起動（PowerShell）
# ルートで一度だけ（必要なら）
# 1) server と client それぞれで依存をインストール
cd .\server; npm install; cd ..\client; npm install; cd ..\

# 2) サーバー起動（開発）
cd .\server; npm run dev

# 3) クライアント起動（開発）
cd .\client; npm run dev

サーバーはデフォルトで http://localhost:4000、クライアントは http://localhost:5173 で待ち受けます。

## 機能
- CSV ファイルのアップロード（サーバー経由で解析）
- テーブルとして表示、セルを直接編集
- 列と行の削除
- 編集後 CSV をダウンロード

---

必要なら Dockerfile や同様のデプロイ設定の追加、あるいはサーバー側でアップロードを永続化する機能も追加できます。どれを優先しますか？
