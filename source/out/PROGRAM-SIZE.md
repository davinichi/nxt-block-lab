# NXTのプログラム容量とNBLの上限

NBL 0.3.25では、生成する実行ファイル（.rxe）の上限を50,000 bytesから100,000 bytesに引き上げました。これはNBLの運用上の上限であり、NXTがすべての100,000 bytesのプログラムを実行できるという意味ではありません。

## ファイルと実行用メモリーは別です

NXT標準ファームウェアでは、命令はフラッシュ上のRXEファイルから実行されます。変数やリスト等の実行時データには、別の32 KB（32,768 bytes）のプールが使われます。このため「実行ファイルは32 KB以下」という制限ではありません。

## 引き続き確認する制限

- 実行用RAM：初期データと並行処理の管理領域を合計し、4バイト境界への整列も含めて32,768 bytes以内か検査します。実行中に増えるリストや文字列の追加領域まで保証するものではありません。
- データ項目：16,383件以内。
- 命令領域：65,535ワード以内。1ワードは2 bytesです。これはファイル全体のサイズとは異なります。
- 分岐：相対移動量が−32,768〜32,767ワードに収まる必要があります。大きな繰り返し・条件分岐では、100,000 bytes未満でも制限に達することがあります。
- データ定義領域：ファームウェアの16ビットの読取位置が桁あふれしないか確認します。
- 本体保存領域：転送には十分な連続空き領域が必要です。本体に残っているプログラム・音・ログの量によって変わり、100,000 bytesの空きを保証するものではありません。空き容量や連続領域が不足した場合は、NXTの応答をエラーとして表示します。

表示の「使用bytes / 100,000 bytes」はファイルサイズの目安です。RAM・命令数・分岐距離などが先に上限へ達した場合は、それぞれの理由を表示して生成を止めます。

## 検証した範囲

60,240 bytesのプログラムと99,470 bytesの並行プログラムを生成し、独立した実行モデルで全処理の実行を確認しました。65,535 bytesを超えるファイルのサイズ指定・分割転送・全バイト照合も模擬接続で検証しました。100,000 bytes超過、RAM不足、分岐距離超過などは拒否します。

大容量プログラムのNXT実機での転送・実行は未検証です。利用する本体とプログラムで確認してください。

## 確認した資料

- LEGO MINDSTORMS NXT Executable File Specification Version 2.0（2009）：4–5ページ（フラッシュとRAM）、14–15ページ（ヘッダー）、24ページ（並行処理管理）、ファイル操作の説明。
  https://www2.ozeki.hu/attachments/4358/LEGOmindstormsExecutableFileSpecification.pdf
- LEGO由来の公開ファームウェアのc_cmd.c：cCmdReadFileHeaderの読取位置・命令領域検査・プール配置を確認。ミラー：
  https://github.com/dlech/nxt-firmware

## English

NBL 0.3.25 raises the application RXE file ceiling from 50,000 to 100,000 bytes. This is an application policy, not a universal NXT hardware maximum. Standard NXT firmware reads instructions from flash and uses a separate 32 KB runtime data pool.

Runtime RAM (including aligned clump bookkeeping), 16,383 data items, 65,535 code words, signed 16-bit branch distances, and the 16-bit metadata cursor are checked separately. A file below 100,000 bytes can still exceed one of those limits. Dynamic allocations during execution need additional RAM. Transfer also requires sufficient contiguous free flash; device errors are reported.

60,240-byte and 99,470-byte programs were compiled and executed in an independent software model. Mock transfer/readback tests cover files above 65,535 bytes. Physical NXT transfer and execution of these large programs have not yet been verified.

## 大容量・実機テストの使い方

サンプル一覧の最下段「大容量・実機テスト（B・C／光3／超音波2）」を選びます。生成サイズは67,638 bytesです。

- モーター：B・C、光センサー：3、超音波センサー：2。
- 本体画面の「1 SIZE TEST」では停止命令650回と進捗表示で大容量の命令領域を実行します。この区間では走行しません。
- 「2 SENSORS」で光と距離を表示し、3秒待ちます。
- 「3 DRIVE / SKIP」で距離が20cm以上255cm未満なら20%で約2秒走行します。20cm未満・範囲外なら走行を省略し、走行中もこの条件を外れれば停止します。
- 「4 DONE」が表示され、音が鳴れば最後まで到達しています。5秒後に終了します。

最初は車輪を浮かせて転送・実行・完了表示を確認し、次に走行スペースで確認してください。超音波センサーは安全装置ではありません。転送後にPCから切り離した状態でも確認できます。CSV記録は行いません。大容量化のため停止命令を多数並べた検証専用プログラムです。

実機での結果として、転送の成否、最後に表示された段階、センサー値、モーターの動作をお知らせください。このサンプルの実機検証はこれからです。

### Large hardware sample

Select the last sample: Large hardware test (B/C, light 3, ultrasonic 2). The RXE is 67,638 bytes. It executes 650 stop commands with progress display, shows sensor values, then runs motors B/C at 20% for about two seconds only while the ultrasonic reading is at least 20 and below 255 cm. It ends with 4 DONE and a tone. No CSV is recorded. First test with wheels raised, then in a clear driving area. Physical verification is pending.

## 空き容量と転送エラーの確認（0.3.26）

NXTへ接続して「接続・転送」→「ポートの接続機器と値」→「今すぐ更新」を押すと、「本体の空き容量」に保存用フラッシュの空きbytesを表示します。連続した空き領域の最大サイズとは異なります。自動更新は初期状態ではオフです。

転送に失敗した場合は段階（ファイル作成・書き込み・書き込み終了・読み戻し照合）、プログラムのbytes、書き込み済みbytes、NXTエラー番号を表示します。容量不足（0x82）または連続領域不足（0x89）の場合は、本体の空き容量も取得して表示します。取得できなかった場合は元のエラーを残します。実行開始の失敗と転送失敗も区別します。

67,638 bytesのサイズ指定が `36 08 01 00`（32ビット・下位バイト先）であること、65,535 bytes超の分割転送と全バイト照合を模擬接続で確認しています。現時点で転送サイズの切り詰めは確認されていません。実機の今回の失敗原因は未確定で、空き容量と失敗段階で切り分けます。不要ファイルの自動一括削除や本体の初期化は行いません。

実装根拠：公開NXTファームウェアのc_comm.cのOPENWRITELINEARとDEVICEINFO、およびd_loader.cのdLoaderCreateFileHeader。
https://github.com/dlech/nxt-firmware/blob/master/AT91SAM7S256/Source/c_comm.c
https://github.com/dlech/nxt-firmware/blob/master/AT91SAM7S256/Source/d_loader.c

### Free storage and transfer diagnostics (0.3.26)

Connect the brick, open Connect / Transfer, and click Refresh now under Port devices and values. Free storage is shown in bytes; this does not measure the largest contiguous area. Transfer failures include the stage, requested/written byte counts and NXT status. Capacity errors also attempt a read-only DEVICEINFO query for free storage. A failed diagnostic query never replaces the original error. Program-start errors are distinguished from transfer errors. The reported physical failure is not yet diagnosed.
