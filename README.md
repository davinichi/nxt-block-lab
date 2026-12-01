# NXT Block Lab（NBL）0.3.48

LEGO Mindstorms NXT向けの日本語・英語対応ブロックプログラミングWebアプリです。

- [公開サイト](https://nxt-block-lab.davinichi-9576.chatgpt.site/)
- [別サーバーへの設置・更新手順](docs/SELF_HOSTING.md)
- [ここまでのリリースノート](CHANGELOG.md)
- [開発記事：LEGO Mindstorms NXT復活作戦](docs/articles/LEGO-Mindstorms-NXT-revival.md)
- [設置用ZIP](releases/nbl-web-0.3.48.zip) / [開発用ソースZIP](releases/nbl-source-0.3.48.zip)

設置用ZIPを展開し、中身をHTTPSの公開フォルダーに置くだけで運用できます。サーバー側のデータベース・APIキー・ChatGPTログインは不要です。

| フォルダー | 内容 |
| --- | --- |
| source/dist | コンパイラー、NXT通信、ブロック定義などの編集用ソース |
| source/out | 配信する画面・使い方・翻訳・Blocklyを含む全ファイル |
| source/tests | 452件の自動テストと実行モデル |
| docs | 別サーバー運用・更新・移行手順 |
| releases | 配布ZIP、ファイル一覧、SHA-256 |
| scripts | 配布ZIPを再生成するスクリプト |
| archive/0.3.16 | 以前のバックアップと説明（履歴として保存） |

## 開発・確認

Node.js 24とPython 3を使用します。サイト運用だけならどちらも不要です。

```sh
cd source
npm ci
npm test
npm run build
npm start
```

ブラウザーで http://127.0.0.1:8768/ を開きます。配布ZIPの再生成はリポジトリ直下で `python scripts/package.py` を実行します。

自動更新は初期状態でオフです。ポートの値は「今すぐ更新」で読み取り、必要な場合だけ自動更新をチェックします。PIDの説明は「教員・指導者用 → 使い方・テスト手順」から開けます。

通信・機械的精度は設置先と実機で確認してください。USB接続と最新の旋回の実機確認状況は同梱ガイドを参照してください。元のEBLは変更していません。

第三者の権利表示は source/out/THIRD_PARTY.txt と source/out/vendor/LICENSE を保持してください。この登録によって独自コードに新たな利用許諾は付与していません。


## 利用ライセンス・免責（2026-11-29）

教育目的（有料授業・研修を含む）の利用条件を定め、機器損傷・データ消失等の免責を追加しました。故意・重大な過失、消費者契約法上の消費者契約に該当する場合、その他法令上免責できない場合は免責対象外です。第三者ライセンス・過去の許諾は変更しません。実行処理の変更はありません。

[全文（日本語・English）](LICENSE.txt)

## PIDライントレース

「サンプル」から「PIDでライントレース（光・3番）」を選びます。左B・右C、光センサー3番の例で、20秒後に停止します。初期係数は実機調整が必要です。[調整手順](docs/PID-LINE-TRACE.md) / [編集用サンプル](docs/PIDLineTrace.nxtlab)

## 実行ファイルの上限

NBLの上限は64KB（64,000 bytes）です。NXTの実行用RAM・命令数・分岐距離・本体空き容量の制限は別に適用されます。[容量の説明と検証範囲](docs/PROGRAM-SIZE.md)

[メモリー状況別の対処・バックアップ・Defrag手順](docs/MEMORY-MAINTENANCE.md)

加速・減速（台形／S字）の使い方：[RAMP-CONTROL.md](docs/RAMP-CONTROL.md)。

## はじめて使う方へ

[Chromebookの画面例つきガイド](https://nxt-block-lab.davinichi-9576.chatgpt.site/start-guide.html) / [手順の要約](docs/GETTING-STARTED.md)

- [NXT本体名の変更（教員・指導者用）](docs/BRICK-NAME.md)
