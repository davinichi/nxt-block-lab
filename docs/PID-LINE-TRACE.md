# PIDライントレースのサンプル

「サンプル」から「PIDでライントレース（光・3番）」を選びます。実機未検証の調整用サンプルです。

## 接続と準備

- 左モーター：B、右モーター：C。両方の正回転で前進する車体を使用します。
- NXT光センサー：入力3。カラーセンサーではなく、反射光モードの光センサーを使います。
- センサーを左右の車輪より前に付け、白地に黒い線の境界へ置きます。
- この例は黒い線の左端を追います（進行方向に向かって左が白、右が黒）。反対側の端を追う場合は、左右速度の「−」と「＋」を入れ替えてください。
- 「ポートの接続機器と値」で光（反射）を選び、「今すぐ更新」で白と黒を測定します。TargetLightを（白＋黒）÷2に変更します。初期値45は仮の値です。

## 初期値

| 変数 | 初期値 | 意味 |
| --- | ---: | --- |
| BaseSpeed | 25 | 基本速度（％） |
| TargetLight | 45 | 白黒の境界の目標値（％） |
| Kp | 0.6 | 今のずれに対する補正 |
| Ki | 0.02 | ずれの時間積分に対する補正 |
| Kd | 0.01 | ずれの変化速度に対する補正 |
| Correction | 計算結果 | −20〜20に制限した補正量 |

PIDの偏差は「目標値−測定値」です。1周につきPIDを1回計算してCorrectionに保存し、左＝BaseSpeed−Correction、右＝BaseSpeed＋Correctionで走ります。初期設定の指令速度は5〜45％です。

20ミリ秒待って繰り返します。計算・センサー読み取りの時間も加わるため、厳密な20ミリ秒周期ではありません。PIDブロックは実際の経過時間（秒）を使います。20秒経過後のループ判定で停止します。必要に応じて「20」の値を変更してください。

## 調整方法

1. まずKiとKdを0にして、低い基本速度でKpを調整します。曲がりが弱い場合は少し上げ、左右に振れる場合は下げます。
2. Kdを少しずつ加え、振れを抑える効果を確認します。大きすぎるとセンサーの細かな変動に反応してぎくしゃくします。
3. 一方向へのずれが残る場合だけ、Kiを少しずつ加えます。
4. 目標値は、照明・床・センサーの高さが変わったら測り直します。速度を上げた場合も係数を調整し直してください。

このサンプルは出力を制限していますが、PID内部の積分値には制限がありません。線から外れて補正が上限に張り付く場合、積分がたまって復帰しにくくなります。停止して境界へ戻し、再実行してPIDをリセットしてください。まずKi＝0で試すのも有効です。線の消失・障害物の検出は含みません。

## モーターPIDとの違い

「モーターのPIDを設定」は、モーターの回転速度を保つための設定です。このサンプルは「演算」のPIDブロックで光のずれから左右速度を計算します。モーター自体は標準速度制御を使用し、モーターPIDの試験値は設定しません。

## 保存と実行

編集用ファイルは同じフォルダーのPIDLineTrace.nxtlabです。アプリの「開く」から読み込めます。転送後はNXT本体だけで実行できます。止める場合はNXT本体の停止操作、または接続中の「実行を停止」を使用します。

検証：サンプルの生成・保存・再読み込みと、実行モデルでの補正方向・速度範囲・20秒後の停止を確認。実機での追従性能や初期係数の適合は未確認です。

## English guide

Select “PID line following (light, port 3)”. Connect left motor B, right motor C, and an NXT light sensor on port 3 in reflected-light mode. Both positive motor speeds must drive the robot forward. Place the sensor ahead of the wheels on the left edge of a black line: white on the left, black on the right when facing forward. Swap subtraction/addition in the left/right speed expressions to follow the other edge.

Measure black and white using “Update now” and set TargetLight to their midpoint. Defaults are BaseSpeed=25, TargetLight=45, Kp=0.6, Ki=0.02, Kd=0.01. These are trial values, not hardware-validated gains.

The PID calculates target minus measured light using actual elapsed seconds. Its output is evaluated once per iteration, stored in Correction and clamped to −20…20. Left speed is BaseSpeed−Correction and right speed is BaseSpeed+Correction. Each loop waits 0.02 seconds in addition to processing time. The sample stops after the next loop check at 20 seconds.

Tune P first with Ki=Kd=0, then add a little D, and only add I if a persistent bias remains. Output limiting does not limit the internal integrator: if correction remains saturated after losing the line, stop, reposition and restart to reset PID. There is no line-loss or obstacle detector. The motor's own controller remains in standard speed mode; this light-based PID is separate from motor PID gain settings.

The editable PIDLineTrace.nxtlab file can be opened in the app. Compilation, round-trip serialization, correction direction and timed stopping were checked with a software execution model. Physical line-following still needs testing on your robot.
