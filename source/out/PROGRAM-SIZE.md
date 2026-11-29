# NXTのプログラム容量とNBLの上限

NBL 0.3.27の実行ファイル（.rxe）の上限は64KB（64,000 bytes）です。ここでは1KB＝1,000 bytesとします。64KiB（65,536 bytes）ではありません。

利用者の実機テストで、デフラグ後に最大64,840 bytesのファイルを転送できたとの報告を受け、NBLの運用上の上限を64,000 bytesに設定しました。すべてのNXT本体の絶対的な最大容量を示すものではありません。また、この報告は転送の確認であり、大容量プログラムの全機能の実行保証ではありません。

## 表示と上限超過

画面には「使用bytes / 64,000 bytes (64KB)」を表示します。上限を超えると生成・転送を止めます。編集データの保存はできます。旧版で作った大きな作品は、ブロックを減らしてから転送してください。

詳しい状況別の対処とDefrag手順：[メモリー整理マニュアル](MEMORY-MAINTENANCE.md)

## 本体の空き容量を確認する

NXTに接続し、「接続・転送」→「ポートの接続機器と値」→「今すぐ更新」を押すと、本体の保存用メモリーの空き容量をbytesで表示します。自動更新は初期状態ではオフです。

合計の空き容量と、連続した空き領域は異なります。実行ファイルの保存には連続領域が必要です。64KB以下でも、本体の空き状況によって転送できないことがあります。0x82は容量不足、0x89は連続領域不足の応答です。

転送エラーには失敗段階・要求サイズ・書き込み済みサイズ・NXTステータスを表示します。容量不足時は本体の空き容量も取得します。ファイル作成で0 bytesのまま失敗した場合、書き込みはまだ始まっていません。ファイルの一括削除や初期化は自動で行いません。

## ファイルと実行用メモリーは別です

NXT標準ファームウェアでは命令をフラッシュ上から実行し、実行時データに別の32KB（32,768 bytes）のプールを使います。初期データと並行処理管理領域の検査を維持します。実行中の文字列・リスト等による追加メモリー使用は別途必要です。

データ項目16,383件、命令数65,535ワード、分岐の相対距離−32,768〜32,767ワード、データ定義領域の16ビット読取位置も検査します。ファイル上限に達する前に、これらの制限で生成できない場合があります。

## 大容量・実機テスト

サンプル一覧の最下段「大容量・実機テスト（B・C／光3／超音波2）」を選びます。0.3.27の生成サイズは62,700 bytesです。旧版のサンプルが残っている場合は、一覧から選び直してください。

モーターはB・C、光センサーは3、超音波センサーは2です。本体の「1 SIZE TEST」で停止命令600回と進捗表示を実行します。「2 SENSORS」で光と距離を表示し、3秒待ちます。「3 DRIVE / SKIP」で距離が20cm以上255cm未満なら20%で約2秒走行し、条件を外れれば停止・走行省略します。「4 DONE」と音で完了を知らせ、5秒後に終了します。CSV記録は行いません。

まず車輪を浮かせて転送・実行を確認し、次に走行スペースで確認してください。超音波センサーは安全装置ではありません。62,700 bytes版サンプルの実機確認はこれからです。

## 検証

64,000 bytes直前のプログラムの生成・実行モデル、上限超過の拒否、サンプルの保存・再読込と実行モデルを確認しました。転送処理のサイズは32ビットのままで、65,535 bytes超の模擬転送検証も維持しています。全371件の自動テストが通過しています。

## English

NBL 0.3.27 limits RXE files to 64 KB (64,000 bytes, decimal), not 64 KiB (65,536 bytes). This application policy follows a user report of successful transfer up to 64,840 bytes after defragmentation. It is not a universal hardware maximum or a guarantee of execution.

Connect the brick and click Refresh now under Port devices and values to see total free storage. Executables require contiguous space: total free bytes alone do not guarantee a successful transfer. Status 0x82 means insufficient space; 0x89 means insufficient contiguous space. Errors show the stage, requested/written bytes, and device status, with a free-storage query for capacity errors. Runtime RAM and RXE structural guards remain active.

The final sample uses motors B/C, light port 3 and ultrasonic port 2. Reselect it to load the new 62,700-byte version. It executes 600 stop commands with progress, shows sensor values, then drives at 20% for about two seconds only while the range is at least 20 and below 255 cm. It ends with 4 DONE and a tone. First test with wheels raised. Hardware execution of this revised sample is pending. All 371 automated tests pass.

## 参考資料 / References

LEGO MINDSTORMS NXT Executable File Specification Version 2.0:
https://www2.ozeki.hu/attachments/4358/LEGOmindstormsExecutableFileSpecification.pdf

公開ファームウェアのOPENWRITELINEAR・DEVICEINFOとファイル領域確保処理:
https://github.com/dlech/nxt-firmware/blob/master/AT91SAM7S256/Source/c_comm.c
https://github.com/dlech/nxt-firmware/blob/master/AT91SAM7S256/Source/d_loader.c
