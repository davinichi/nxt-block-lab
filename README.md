## JavaScript型チェックの段階導入（2026年12月12日）

作品保存・履歴・接続管理にJSDocとTypeScriptによる開発時の検査を追加しました。JavaScript、作品形式、保存キー、動作と版番号は維持しています。[検査手順](docs/JAVASCRIPT-TYPECHECK.md) ／ [検証記録](docs/JS-TYPECHECK-VALIDATION.md) ／ [利用者向け説明](docs/typecheck-guide.html)。本体への再転送は不要です。


## SBL・EBL・NBL 機能比較（2026年12月11日）

SBL 1.6.4／EBL 0.27.0／NBL 0.4.0。共通改善、機種固有の違い、アプリの実装差を区別した比較表です。[PDF](docs/blocklab-feature-comparison-2026-12-11.pdf) ／ [HTML](docs/blocklab-feature-comparison-2026-12-11.html) ／ [編集用Markdown](docs/blocklab-feature-comparison-2026-12-11.md)。

## NBL 0.4.0 共通改善（2026-12-11）

作品の履歴・復元・削除、退避失敗時の保存確認、折りたたみ定義の削除防止、スタート中央表示、サンプル管理、作品集約を反映しました。既存作品を維持しています。Python見比べ・英語名編集は追加していません。

[マニュアル](docs/CLASSROOM-GUIDE.md) ／ [PDF](docs/CLASSROOM-GUIDE.pdf) ／ [検証記録](docs/CLASSROOM-VERIFICATION.md)。自動試験は547件成功。学校のChromebookの再起動・実機動作は追加確認が必要です。

# NXT Block Lab（NBL）0.4.5

[超音波センサーの連続測定とNXT本体のエラー表示](docs/SONAR.md)　既存の作品は再転送してください。

同じグループのブロックを続けて取り出せます。作業スペースの余白を押すと一覧が閉じます。

[クリック音が続くときの復旧方法とNBLの書き込み試験版](docs/BOSSA.md)

[教員・指導者用の更新モードUSB確認手順](docs/USB-CHECK.md)

LEGO Mindstorms NXT向けの日本語・英語対応ブロックプログラミングWebアプリです。

- [公開サイト](https://nxt-block-lab.davinichi-9576.chatgpt.site/)
- [別サーバーへの設置・更新手順](docs/SELF_HOSTING.md)
- [ここまでのリリースノート](CHANGELOG.md)
- [開発記事：LEGO Mindstorms NXT復活作戦](docs/articles/LEGO-Mindstorms-NXT-revival.md)
- [設置用ZIP](releases/nbl-web-0.4.5.zip) / [開発用ソースZIP](releases/nbl-source-0.4.5.zip)

設置用ZIPを展開し、中身をHTTPSの公開フォルダーに置くだけで運用できます。サーバー側のデータベース・APIキー・ChatGPTログインは不要です。

| フォルダー | 内容 |
| --- | --- |
| source/dist | コンパイラー、NXT通信、ブロック定義などの編集用ソース |
| source/out | 配信する画面・使い方・翻訳・Blocklyを含む全ファイル |
| source/tests | 547件の自動テストと実行モデル |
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


## 2026-12-04：起動・自動保存と復元

最新版の確認は起動後に行い、確認が遅い・失敗した場合も起動と編集を止めません。編集エリア上部に準備状況と失敗した段階を表示し、15秒で遅延、60秒で再読み込みを案内します。元の自動保存は上書きせず、復旧用作品ファイルを取り出せます。確定した数値・ブロックの変更は最後の変更から約200ms後に保存し、保存待ちを表示します。突然の電源断で最後の入力まで保証するものではありません。Ctrl＋Shift＋Rはキャッシュを使わず読み直す操作で、自動保存作品は削除しません。

設置時は `out` 一式の `release.json` と `assets` も配信してください。[起動・復元の手引き](https://nxt-block-lab.davinichi-9576.chatgpt.site/startup-guide.html)。自動試験512件成功。学校端末・実機での再発防止効果は未確認です。

GitHubに残っていた未対応の直進補正試験は `source/tests/pending` に保持しています。通常の試験とは別に `npm run test:pending` で実行でき、現状12件すべてが失敗します。今回の公開ソースには含まれない機能で、削除や合格条件の緩和は行っていません。
