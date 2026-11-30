# はじめてのNBL：ChromebookでNXTを動かそう

[画面の例つきガイドを開く](https://nxt-block-lab.davinichi-9576.chatgpt.site/start-guide.html)

児童が自分で接続し、最初に「音だけ」のサンプルを動かすためのガイドです。アプリ右上の「はじめてガイド」、接続パネル、使い方から開けます。

1. 電池の入ったNXTと、Bluetooth対応のChromebookを用意します。
2. NXTのBluetoothをOn、VisibilityをVisibleにします。
3. Chromebook右下の時計からBluetoothを開き、新しいデバイスとペア設定でNXT本体のディスプレイ上部中央の名前（例：N-01）を選んで登録します。
4. PINを求められたら、両方で同じ番号を使います。NXTの初期設定は1234。変更してある場合はその番号です。NXTに1234があらかじめ表示されていれば、入力し直さずオレンジ色のボタンを押して決定します。
5. NBLの「接続・転送」でBluetoothを選び、赤色の「接続する」から、本体と同じ名前（例：N-01）を選びます。「NXT 接続中」を確認します。
6. 作りかけの作品を保存し、サンプル「音だけ（最初の確認）」を選び、「転送して実行」を押します。
7. NXTから音が鳴ったら成功。音の高さや長さを変えて再転送してみましょう。

画面は操作場所を示す説明図で、実機のスクリーンショットではありません。機種やChromeOSの更新で表示は異なります。新たな実機接続テストは行っていません。

二重接続、PIN、NXTが見つからない場合、学校管理端末の制限、無音、容量不足についてはHTMLガイドの「困ったとき」を参照してください。学校の制限は管理者に相談し、回避しないでください。

## 参考

- [Google Chromebook Bluetoothヘルプ](https://support.google.com/chromebook/answer/2587653?hl=ja)
- [LEGO NXT公式ガイド](https://www.lego.com/cdn/product-assets/product.bi.core.pdf/4589647.pdf#page=43)
- [Chrome Bluetoothシリアル対応](https://developer.chrome.com/blog/serial-over-bluetooth)

更新：0.3.45 / 2026-12-01

## 電源の切り方

転送完了後、プログラムを停止します。オレンジ色のボタンの下にある濃い灰色の戻るボタンを「Turn off?」が出るまで押し、チェックマーク（✓）を選んでオレンジ色のボタンで決定します。画面が消えれば電源オフです。確認画面で灰色の戻るボタンを押すと取り消せます。

[LEGO公式ガイド](https://www.lego.com/cdn/product-assets/product.bi.core.pdf/4589647.pdf#page=21)

## 2回目からは

同じロボットを、ペア設定した同じChromebookで使う場合は、NXTの電源を入れ、NBLで「接続する」を押します。通常はペア設定をやり直す必要はありません。別のNXTを使う場合は、そのNXTとのペア設定を確認し、本体画面上部中央と同じ名前を選んで接続してください。

## USBケーブルでつなぐ場合

[画面例つきUSB手順](https://nxt-block-lab.davinichi-9576.chatgpt.site/start-guide.html#usb)

1. 電池でNXTの電源を入れ、NXT側がMini-Bのデータ通信用USBケーブルをつなぎます。
2. ChromeのNBLで「接続・転送」を開きます。接続中なら先に切断し、接続方法を「USBケーブル」にします。
3. 赤い「接続する」を押し、USB機器一覧でNXTを選び「接続」を押します。製品名はBluetoothの本体名と異なる場合があります。
4. 作品を保存してから「音だけ（最初の確認）」を選び、「転送して実行」を押します。完了までケーブルを抜かず、電源を切らずに待ちます。
5. NXTから音が鳴れば成功です。USBではペア設定やパスキーは不要です。
6. 終わったら動作を停止し、切断してからケーブルを抜きます。切断だけでは本体のプログラムは止まりません。

USBの実機確認は未実施です。画面は説明図です。学校管理端末の制限やWindowsのドライバーは大人・管理者に相談してください。

小学6年生向けに、ペア設定、パスキー、転送、照合、USBなどの[用語の解説](https://nxt-block-lab.davinichi-9576.chatgpt.site/start-guide.html#words)も追加しています。

## 接続できた後の体験

[モーター・光・超音波の画面例つきガイド](https://nxt-block-lab.davinichi-9576.chatgpt.site/activity-guide.html)を追加しました。左B・右C、光3番、超音波2番で説明しています。「20cm手前で停止」のサンプルは初期設定が4番なので、ブロックを2番へ変える必要があります。小学6年生向けの用語解説と、値の確認からサンプル実行までの手順を含みます。
