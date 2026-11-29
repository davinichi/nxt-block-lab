# メモリーの確認・整理とDefrag

NXT Block Lab 0.3.28 — 2026年11月29日更新

## 最初に確認すること

NXTに接続し、「接続・転送」→「ポートの接続機器と値」→「今すぐ更新」を押してください。「本体の空き容量」は、保存用フラッシュの空き領域の合計です。最も大きい連続空き領域のサイズは表示していません。

NBLのプログラム上限は64KB（64,000 bytes）です。本体にそれ以上の空き容量があっても、この上限は変わりません。一方、64KB以内でも本体の空き状況によっては保存できません。

## 状況別の対処

### 「64KB・64,000 bytesを超えています」と表示される

アプリの生成上限です。ブロックを減らす、同じ命令の並びを繰り返しやマイブロックにまとめるなどして、生成サイズを小さくします。本体のファイル削除やDefragでは、この上限は変わりません。編集可能な.nxtlab作品は「保存」で残してください。

### 0x82：本体の空き容量が不足

必要なファイルをパソコンへ退避し、本体の不要なプログラム、CSVログ、音声、画像などを削除します。プログラムだけを削除しても、他の種類のファイルが残っていることがあります。削除後は「今すぐ更新」で再確認してください。ファイル管理にも領域を使うため、プログラムサイズと同じ空きbytesがあれば必ず保存できる、という意味ではありません。

### 0x89：連続した空き領域が不足

合計の空き容量が足りていても、削除と保存を繰り返すと空き領域が分断されます。実行ファイル（.rxe）には連続領域が必要なので、バックアップ後にDefragを行います。

実例：プログラム15,520 bytes、本体の空き容量48,480 bytes、書き込み済み0 bytes、段階「ファイル作成」、エラー0x89。この場合は書き込み開始前に連続領域の確保が拒否されています。

### 実行用メモリー（32KB）や命令・分岐の上限

保存用フラッシュとは別の制限です。変数・リスト・文字列や大きな条件分岐など、エラーに示された部分を減らしてください。Defragをしても実行用RAMは増えません。詳しくは「プログラム容量の制限」を参照してください。

### 書き込み途中・読み戻し照合・実行開始で失敗

容量不足と決めつけず、段階、NXTエラー番号、必要bytes、書き込み済みbytesを確認してください。照合が成功していないファイルは実行せず、接続と電源を確認して再転送します。改善しない場合は、エラーメッセージ全文とアプリの版番号を記録してください。

## Defragとは

分断された保存領域を整理し、連続した空き領域を確保する処理です。合計容量を増やす操作ではありません。「本体の空き容量」の数値がほとんど変わらなくても、以前は保存できなかったファイルを保存できる場合があります。

NBLにはDefrag機能を内蔵していません。WindowsではNeXTExplorer（またはBricxCCに含まれるNXT Explorer）のデフラグ機能を使用できます。開発元はファイルのコピー・削除・デフラグ機能とFantomドライバーの必要性を案内しています。

## WindowsでのDefrag手順

1. 本体のプログラムを停止し、NBLで「切断」します。他のNXTアプリからも切断し、二重接続を避けます。
2. NBLの「保存」で編集可能な.nxtlab作品をパソコンに保存します。本体の.rxeだけではブロック編集用のバックアップにはなりません。
3. 開発元の配布ページからNeXTExplorerを入手し、NXTに接続します。古いツールのため、現在のWindowsでの動作は環境によって確認が必要です。
4. 本体内の必要な.rxe、CSV、音声、画像などをパソコンへコピーします。ファイルが保存され、内容やサイズが確認できることを確かめてください。NBLのCSV取得でも必要なログを退避できます。
5. ツール内のDefrag／Defragment（版によって表記が異なります）を実行します。これはErase All Filesなどの全削除とは別の操作です。十分な電池残量で行い、完了まで電源やケーブル接続を切らないでください。
6. 完了後、ファイル一覧を更新して必要なファイルが残っていることを確認し、NeXTExplorerを切断・終了します。
7. NBLに再接続し、「今すぐ更新」を押します。失敗していたプログラムを再転送し、読み戻し照合が成功することを確認してください。走行プログラムは、まず車輪を浮かせて実行を確認します。

NeXTExplorerの開発元配布ページ：
https://bricxcc.sourceforge.net/utilities.html

## ドライバーとChromebookについて

NeXTExplorerはLEGO Fantomドライバーを利用します。一方、WindowsでNBLのWebUSB接続を使用する場合はWinUSB互換ドライバーが必要で、従来のNXTツールと同じ設定で使えないことがあります。ドライバーを不用意に切り替えず、復元方法を確認してから作業してください。学校の管理端末では管理者に相談してください。NBLとの再接続にBluetoothを使う方法もあります。

このDefrag手順はWindows用です。Chromebook上でNeXTExplorerがそのまま動くという案内ではありません。必要に応じてWindowsパソコンで整理し、その後ChromebookのNBLで再接続してください。

## Defrag後も転送できない場合

合計の空き容量も不足している場合は、バックアップ済みの不要ファイルを削除してから再試行します。必要なファイルが退避できていない状態で全削除や初期化を行わないでください。ファームウェアの入れ直しを通常の整理手順にはしません。

利用者の実機テストでは、Defrag後に最大64,840 bytesを転送できたと報告されています。この結果を基にNBLは64,000 bytesを上限にしていますが、どの本体でも同じ容量を保存できる保証ではありません。

## English: memory troubleshooting and defragmentation

Refresh now under Port devices and values shows total free flash, not the largest contiguous area. NBL limits executable files to 64 KB (64,000 bytes). Defragmentation does not change this limit or increase runtime RAM.

For status 0x82, back up required files, delete unneeded programs/logs/sounds/images, and refresh the free-space reading. File-system overhead also needs room. For status 0x89, total space may be adequate but fragmented; back up before defragmenting. An example is a 15,520-byte file rejected at creation with 48,480 free bytes and zero bytes written.

On Windows, use NeXTExplorer or the NXT Explorer tool in BricxCC. Stop the program and disconnect NBL and other applications. Save your editable .nxtlab project separately, then copy required files from the brick to the PC and verify the backup. Select Defrag / Defragment in the tool (wording varies by version), not Erase All Files. Keep power and the connection stable until completion. Refresh the file list, check the files, disconnect the tool, then reconnect NBL and retry the transfer and full readback verification.

The developer's download page is https://bricxcc.sourceforge.net/utilities.html . These legacy tools require LEGO Fantom drivers; NBL WebUSB on Windows uses WinUSB-compatible drivers, which can conflict with the traditional tools. Check how to restore the driver before changing it; managed school computers may require administrator help. This is a Windows procedure, not a Chromebook application. A Windows PC may be used for maintenance before returning to NBL on Chromebook.

If transfer still fails, record the exact stage, NXT status, requested/written byte counts and app version. Do not run a file that failed verification. Runtime memory and branch-size errors require program changes, not defragmentation. Do not erase all files without a verified backup or reinstall firmware as routine maintenance.
