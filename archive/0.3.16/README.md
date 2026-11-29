# NXT Block Lab 0.3.16

LEGO Mindstorms NXT向けの、日本語・英語対応ブロックプログラミングWebアプリです。

- 公開サイト: https://nxt-block-lab.davinichi-9576.chatgpt.site/
- English: https://nxt-block-lab.davinichi-9576.chatgpt.site/?lang=en
- このリポジトリは復元用バックアップです。ソースは下記ZIP内にフォルダ構成を維持して保存しています。

## 保存内容

`nxt-block-lab-0.3.16-source.zip` を展開すると、編集用ソース、公開用ファイル、Blockly本体・ライセンス、日英ガイド、サンプルを含むブロック定義、テスト、依存関係固定ファイル、公開設定が揃います。

`SHA256SUMS.txt` はZIPの検証用です。認証情報、node_modules、一時ファイル、ユーザーのブラウザ内作品は含みません。元のSites開発履歴全体ではなく、公開版0.3.16のソース一式のスナップショットです。

## 復元・開発

1. ZIPを空のフォルダに展開します。
2. Node.js 24環境で以下を実行します。

```sh
npm ci
npm run build
npm test
npm start
```

ブラウザで http://127.0.0.1:8768 を開きます。確認済みテストは212件です。`out/` が静的サイトの公開対象です。別のSitesサイトを作る場合は `.openai/hosting.json` の既存プロジェクトIDをそのまま使わないでください。

## 構成

- `dist/nxt-*.js`: RXE生成、コンパイラ、接続、ブロック定義などの編集用ソース
- `out/`: 配信可能なWebアプリ、日英翻訳、ガイド、Blocklyとライセンス
- `tests/`: ブロック、通信、実行モデル、同期、旋回、CSV容量、言語切替の検証
- `stage.mjs`: distのNXTモジュールをoutへコピー
- `server.mjs`: ローカル確認用サーバー
- `package.json` / `package-lock.json`: 実行手順と開発依存関係

画面は `out/nxt-app.js`, `out/index.html`, `out/nxt.css` を直接編集します。`dist/nxt-*.js` の変更後は `npm run build` で公開用コピーへ反映します。

## 対応と制限

NXT標準ファームウェア1.28以降。PC版Chrome/EdgeのBluetoothシリアル接続でRXEを転送・読み戻し照合し、本体だけで実行できます。モーターA–C、同期制御、スピン・ピボットターン、タッチ・光・超音波などのセンサー、エンコーダー、PID、電圧、並行イベント、マイブロック、CSV記録に対応します。

CSV容量上限では記録のみ終了し、走行は継続します。USB転送、EV3作品の直接読込、マイブロック戻り値・再帰、一部の数値関数は未対応です。詳細は同梱ガイドを参照してください。

基本的な音・モーター・Bluetooth動作は利用者の実機で確認されています。テストは実機の機械的精度を保証するものではなく、新機能は引き続き実機確認が必要です。

## 由来・ライセンス

EBLを基にNXT向けに作成。元のEBLサイトを変更するものではありません。Blockly等のライセンスは `out/THIRD_PARTY.txt` と `out/vendor/LICENSE` を参照してください。このバックアップの作成時に独自コードへ新たなライセンス許諾は追加していません。

Source snapshot: `7f89f88a6551bca4bd850478235fcaed87b2e6b7` (Sites)
