# NXT Block Lab（NBL）別サーバー運用セット

2026-11-29 / アプリ 0.3.32（PIDの使い方説明・手動更新を含む）

## 最短の設置手順

1. `nbl-web-0.3.32.zip` を展開します。
2. 展開した **index.html と、同じ階層の全ファイル・vendorフォルダー** を、HTTPS対応のWebサーバーの公開フォルダーへコピーします。
3. `https://あなたのドメイン/nbl/` のようなURLをChromeまたはEdgeの通常タブで開きます。
4. 編集画面・日本語/英語・使い方を確認してから、NXTに接続し、音だけのサンプルで転送・照合を確認します。

ZIPの中身が公開ファイルです。ZIP自体を置くだけでは動きません。既存の別アプリとは別フォルダーに配置してください。

## サーバーの条件

- 静的ファイルを配信できれば運用できます。PHP、データベース、Node.jsの常駐、APIキー、ChatGPTログインは不要です。
- 公開運用では有効な証明書のHTTPSを使います。校内LANのHTTPアドレスでは機器接続が使えない場合があります。
- `.js` は `text/javascript` または `application/javascript`、`.css` は `text/css` で配信します。HTMLはUTF-8です。
- ファイルが見つからない場合は404を返し、JavaScriptのURLにindex.htmlを返す設定は使わないでください。
- HTML・JavaScript・CSSは更新を再確認するキャッシュ設定（例：Cache-Control: no-cache）が適しています。古いファイルと新しいファイルを混在させないでください。
- iframe埋め込みではなく通常のページとして開きます。サーバー側で `serial=()` や `usb=()` のPermissions-Policyを設定すると機器接続が禁止されます。必要なら管理者が同一サイトの利用だけを許可します。
- Blocklyと言語ファイル・画像はvendorに同梱しています。公開サイトやCDNからのライブラリ取得は不要です。外部の参考資料へのリンクはあります。

## Bluetooth / USB

BluetoothはWeb Serialを使用します。先にパソコンでNXTとペアリングし、アプリからNXTへの送信側シリアルポートを選びます。二重接続になるため、他のNXTソフト・別タブでは接続しないでください。

USBはWebUSBを使用します。アプリの接続方法でUSBケーブルを選びます。Windowsではドライバー対応が必要になる場合があります。配布内のusb-guide.htmlを参照してください。学校管理のChromebook等では管理者による機器利用の制限があります。

移設で接続APIの対応範囲が広がるわけではありません。Bluetooth・音・モーター・光/超音波センサーは利用者の実機確認済みです。USBや最新の旋回制御は引き続き実機確認が必要です。

## 作品の移行と更新

作品はブラウザー内に自動保存され、サーバーには保存されません。URLのドメイン・通信方式・ポートを変えると保存領域や機器の許可は引き継がれません。同一オリジンの別パスでは保存領域を共有する場合があります。

移設前に旧サイトの「保存」で `.nxtlab` を保存し、新サイトの「開く」で読み込んでください。`.rxe` は編集用作品ではありません。新サイトでは機器接続を改めて許可します。

更新は旧公開フォルダーをバックアップし、新しい配布ファイル一式に入れ替えて再読み込みします。不具合時は旧一式へ戻します。コンパイラーを更新した場合、NXTにある実行ファイルは自動で更新されません。作品を開いて再転送してください。

## 開発用ソースからの再生成

`nbl-source-0.3.32.zip` のsourceにはout、dist、tests、package.json、package-lock.json、stage.mjs、server.mjsを同梱しています。Node.js 24を使い、ZIPのsourceフォルダーで実行します。

```sh
npm ci
npm test
npm run build
npm start
```

`http://127.0.0.1:8768/` を開きます。これは手元の確認用サーバーです。外部公開用ではありません。HTMLのダブルクリック（file://）は使いません。

公開対象は **outの中身だけ** です。distの共通モジュールはbuildでoutへコピーします。画面とガイドはout内を編集します。ソースZIPにはSites固有の設定・認証情報・Git履歴・node_modules・利用者の作品を含めません。

## 動作確認

- 編集、作品の保存と再読み込み、言語切替、PID説明リンクを確認。
- 新URLで接続し、音だけのサンプルを転送・照合。
- 切断してNXT本体だけで実行。
- 車輪を浮かせてモーターの停止・逆回転を確認してから走行。
- センサー・電圧は「今すぐ更新」で読み取ります。自動更新は初期状態でオフです。必要な場合だけチェックしてください。超音波モニターは本体のプログラム停止中に読み取ります。

このフォルダー構成で依存関係を入れ直し、全372件の自動テストと公開ファイルの再生成が通っています。移設先での通信・実機動作は設置後に確認してください。

## ファイルと権利表示

- `nbl-web-0.3.32.zip`：そのまま配置する公開ファイル一式。
- `nbl-source-0.3.32.zip`：修正・再生成用のソースとテスト。
- `SHA256SUMS.txt`：ZIPの照合用ハッシュ。
- `MANIFEST.json`：公開ファイルごとのハッシュと元ソースのコミット。

THIRD_PARTY.txt と vendor/LICENSE を保持してください。BlocklyはApache License 2.0です。NBLはLEGO非公式です。独自コードは教育目的（有料授業を含む）で利用・改変・無償再配布できます。LICENSE.txtとlicense.htmlも保持してください。免責と例外を含む全文はルートのLICENSE.txtを参照してください。

## 参考

- 公開版：https://nxt-block-lab.davinichi-9576.chatgpt.site/
- Web Serial：https://developer.chrome.com/docs/capabilities/serial/
- WebUSB：https://developer.chrome.com/docs/capabilities/usb/

[メモリー状況別の対処・バックアップ・Defrag手順](MEMORY-MAINTENANCE.md)
