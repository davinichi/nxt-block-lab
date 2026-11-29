# 旋回後の直進：停止待機の修正（0.3.29）

利用者から、30cm前進→右90度スピンターン→60cm前進で、2つ目の直進中に左へ曲がっていくとの報告がありました。左右B・C、タイヤ56mm、トレッド84mm、速さ50%の構成です。

公開NXTファームウェアのdOutputMotorIdleControlでは、停止時の内部ActualSpeed・TargetSpeed・SetSpeedが段階的にゼロへ戻ります。停止命令だけでは即座にすべてがゼロにならず、次の動作への移行が早い場合、以前の回転状態が残る可能性があります。dOutputSetSpeedの制御状態初期化も前のTargetSpeedに依存します。

NBLの「動き」のスピンターン・ピボットターン終了後に0.12秒の待機を追加しました。次の動作で新しいエンコーダー基準を取る前に、内部状態が落ち着く時間を設けます。累積エンコーダー値、指定速度、旋回中の同期補正・減速は変更していません。旋回のたびに0.12秒加わります。

前進→左右スピン／左右ピボット→前進の回帰テストに、ファームウェアの停止時速度減衰を模した状態検査を追加しました。修正前には内部速度が残ることを検出し、修正後は解消。全372件の自動テスト通過。実機の左ずれの原因を完全に確定したものではなく、修正版の再試行が必要です。

## 再確認

アプリを再読み込みして0.3.29を確認し、元の作品を再転送してください。以前転送した.rxeには修正は反映されません。最初に車輪を浮かせて動作を確認し、同じ床・車体・速度で2つ目の直進を比較してください。改善しない場合は、曲がり始める位置、左右の回転量、最初の直進でも曲がるかを記録してください。

## プログラム容量

画像の構成を再生成したサイズは20,834 bytesです（従来の表示20,802 bytesから32 bytes増）。直進・旋回ごとに停止判定や減速などを展開するため、見た目のブロック数より大きくなります。今回の変更は動作切替の修正であり、共通処理化による容量最適化は含みません。上限は64,000 bytesのままです。

## English

Version 0.3.29 adds a 120 ms settling delay after movement spin and pivot turns, before the next block runs. Stock NXT firmware decays internal motor speed state while idle; an immediate transition can retain prior state. Encoder totals, nominal speeds and turn deceleration/correction are unchanged. Each turn takes an additional 120 ms.

A regression test checks forward-turn-forward sequences against the firmware-style idle-speed decay model and fails before the change. All 372 automated tests pass. This is a mitigation for a plausible transition defect, not a confirmed hardware resolution. Reload the app and retransfer the program before comparing the second straight segment. The pictured program compiles to 20,834 bytes; this change does not optimize program size.

Firmware source: https://github.com/dlech/nxt-firmware/blob/master/AT91SAM7S256/Source/d_output.c
