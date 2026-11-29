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
