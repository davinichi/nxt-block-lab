NXT Block Lab 0.3.50 / 2026-12-04 startup2
起動・自動保存と復元の案内は out/startup-guide.html と out/STARTUP-GUIDE.md を参照してください。
版確認では起動を止めず、既存作品は維持します。以前の記述は以下の履歴です。

NXT Block Lab 0.3.0
EBL 0.25.9を基にした、標準NXT用Webアプリ。

Web版: https://nxt-block-lab.davinichi-9576.chatgpt.site
標準ファームウェア1.28以降、Bluetoothシリアル通信、PCのChrome/Edgeが対象。
NXT専用RXEをブラウザ内で生成し、全量読み戻し照合後に本体のみで実行できます。
実機接続・単独実行は未確認です。最初は音だけのサンプルを転送してください。
詳しい手順: out/guide.html

ローカル起動 (Node.js): npm start
http://127.0.0.1:8768 をChrome/Edgeで開く。
ファイルを直接ダブルクリックする方式ではJSモジュールやBluetooth転送は使えません。
検証: npm ci、npm test（開発用jsdomのみ必要。Webアプリ本体に外部依存の取得は不要）
変更反映: npm run build（dist/nxt-*.jsを公開用out/へコピー）

構成:
out/ : Webアプリ、Blockly、接続ガイド
dist/nxt-rxe.js : 仕様に基づくRXE出力
dist/nxt-compiler.js : EBL型中間命令からNXT実行命令へ変換
dist/nxt-connection.js : Bluetoothファイル転送と読み戻し照合
dist/nxt-blocks.js : EBL由来のBlocklyブロックとサンプル
tests/ : 30件の形式・実行モデル・通信・サンプル検証

対応: モーター、時間・角度、タッチ/光/音/超音波/カラー、変数・演算・制御、音。
初版未対応: USB、EV3作品の直接読込、マイブロック、並行処理、PID専用ブロック。
元のEBL公開サイトや元の開発ファイルは変更していません。

0.2.0: 標準・PID調整・パワー指定の切替、比較サンプル3種、EBL相当モーターブロックを追加。out/motor-guide.html に操作手順と対比表。新機能の実機調整は未確認。

0.3.0: EBLと同じコンパクトな編集配置と14グループ。新機能・制限はout/groups-guide.html参照。npm testで67件の自動検証。実機での新機能の確認は未完了。


利用ライセンス（2026-11-29）
独自コードは Block Lab Educational Use License 1.0 により教育目的（有料の授業・研修を含む）で利用できます。アプリ自体の販売・教育以外の商用利用は別途許可が必要です。機器損傷・データ消失等の免責と、故意・重大な過失、消費者契約法が適用される場合等の例外を明記しています。全文は LICENSE.txt を参照してください。第三者ライセンスは維持します。
