import {catalog as base} from './nxt-locale-base-en.js';
export const catalog={blocks:{...base.blocks},tips:{},text:{...base.text}};
const B=catalog.blocks,T=catalog.text;
delete B.controls_whileUntil;
const blocks={
 ev3_tone:'play tone %1 Hz for %2 ms',ev3_motor:'NXT motor %1 speed %2 % for %3 degrees',ev3_motor_l_run:'run NXT motor %1 at %2 %',ev3_motor_m_time:'run NXT motor %1 at %2 % for %3 seconds',ev3_tank:'run left B at %1 % right C at %2 %',
 nxt_battery_voltage:'NXT battery voltage (V)',nxt_touch:'touch sensor port %1 is pressed',nxt_touch_value:'touch sensor port %1 value (0 / 1)',nxt_light:'light sensor port %1 %2 (%)',nxt_light_compare:'light sensor port %1 %2 %3 %4 %',nxt_distance:'ultrasonic sensor port %1 distance (cm)',nxt_distance_compare:'ultrasonic sensor port %1 distance %2 %3 cm',nxt_encoder_compare:'motor %1 rotation angle %2 %3 degrees',nxt_sensor:'NXT %1 port %2',
 nxt_motor_control:'set motor %1 control to %2',nxt_motor_pid:'set motor %1 PID to P %2 I %3 D %4',
 nxt_movement_setup:'set movement motors: left %1 right %2',nxt_wheel:'set wheel diameter to %1 mm',nxt_tread:'set track width (wheel center to center) to %1 mm',nxt_movement_tank:'run left at %1 % right at %2 %',nxt_drive_forward:'move forward %2 cm at %1 %',nxt_drive_backward:'move backward %2 cm at %1 %',nxt_movement_stop:'stop',nxt_argument:'%1',
 nxt_event_condition:'wait until %1 then do %2 once',nxt_event_changed:'wait for %1 to change then do %2 once',nxt_display_clear:'clear brick screen',nxt_display_text:'display text %2 on brick row %1',nxt_display_number:'display number %2 on brick row %1',nxt_list_clear:'clear list %1',nxt_list_add:'add %2 to list %1',nxt_list_set:'set item %2 of list %1 to %3',nxt_list_item:'item %2 of list %1',nxt_list_length:'length of list %1',nxt_log_start:'start CSV recording %1',nxt_log_value:'record number %1 to CSV',nxt_log_end:'end CSV recording',nxt_timer:'timer (seconds)',nxt_timer_reset:'reset timer to 0'
};
for(const kind of ['single','pair','sync'])for(const action of ['run','angle','rotation','time'])blocks['nxt_motor_'+kind+'_'+action]=(kind==='sync'?'synchronized motors':kind==='pair'?'2 NXT motors':'NXT motor')+' %1 '+({run:'run at %2 %',angle:'speed %2 % for %3 degrees',rotation:'speed %2 % for %3 rotations',time:'speed %2 % for %3 seconds'}[action]);
for(const kind of ['spin','pivot'])for(const dir of ['right','left'])blocks['nxt_'+kind+'_'+dir]=kind+' turn '+dir+' %2 degrees at %1 %';
for(const [type,text]of Object.entries(blocks))B[type]=[text];
Object.assign(T,{
'言語':'Language','NXT 接続中':'NXT connected','NXT 未接続':'NXT disconnected','NXTの接続・転送':'NXT connection & transfer','接続・転送を閉じる':'Close connection & transfer','接続・転送':'Connect & transfer','閉じる ×':'Close ×','Bluetooth / 標準NXT':'Bluetooth / standard NXT',
'このブラウザに自動保存済み':'Saved automatically in this browser','この端末に自動保存':'Saved on this device','編集を開始できます':'Ready to edit','NXT用プログラムを生成できます。':'NXT program ready.','準備しています…':'Preparing…',
'NXTに転送・照合':'Transfer & verify on NXT','転送して実行':'Transfer & run','実行ファイル（.rxe）を保存':'Save executable (.rxe)','転送の進行状況':'Transfer progress','転送だけでは動きません。「転送して実行」は照合後すぐに動き始めます。':'Transfer alone does not run the program. Transfer & run starts it immediately after verification.',
'パソコンで先にNXTとBluetoothペアリングし、NXTのシリアルポートを選びます。':'Pair NXT with your computer via Bluetooth first, then select its serial port.',
'NXTではプログラム名で保存します。同名ファイルは上書きします。転送前に本体のプログラムを停止してください。':'Programs are saved by name on NXT. Existing files with the same name are overwritten. Stop the brick program before transferring.',
'現在の設定で読み取ります。NXTはセンサーの自動判別ができないため、未設定の場合は種類を選んで設定を適用してください。':'Read using the current settings. NXT cannot automatically identify sensors. If unconfigured, select the sensor type and apply the settings.',
'選んだセンサー設定を適用':'Apply selected sensor settings','現在の設定':'Current setting','光（反射）':'Light (reflected)','光（周囲）':'Light (ambient)','超音波':'Ultrasonic','範囲外':'Out of range','未取得':'Not read','未設定：種類を選んで設定を適用':'Not configured: select a type and apply settings','設定を適用後に読み取ってください':'Apply settings before reading','NXTに接続して「値を読む」を押してください。':'Connect to NXT and press Read values.',
'自動更新は読取完了から約1秒ごと。転送・CSV取得中やパネルを閉じている間は休止します。種類の設定変更と超音波測定は、本体のプログラム停止中のみ行います。設定の表示は接続機器の検出結果ではありません。':'Auto-refresh runs about one second after each read. It pauses during transfers, CSV downloads, or while this panel is closed. Sensor configuration and ultrasonic readings require the brick program to be stopped. Settings do not indicate automatic device detection.',
'NXTからCSVを保存':'Download CSV from NXT','本体のプログラムを停止してから取得します。記録ブロックと同じ名前を指定してください。':'Stop the brick program before downloading. Use the same name as the recording block.',
'標準ファームウェア1.28以降。Bluetooth転送後、本体だけで実行できます。既存作品の音・モーター基本動作は実機確認済み。新しいブロックの実機確認は引き続き必要です。':'Requires standard firmware 1.28 or later. Programs run on the brick alone after Bluetooth transfer. Basic sound and motor operations have been tested on hardware; newer blocks still need hardware testing.',
'追加機能とNXTの制約':'Additional features and NXT limits','追加グループの使い方':'Block group guide','モーター調整・EBL対比表':'Motor tuning & EBL comparison','使い方・テスト手順':'Help & test steps','この版について':'About this version','資料・使い方':'Resources & help',
'NXT Block Lab · 非公式の実験用ツール':'NXT Block Lab · Unofficial experimental tool','EBLの操作を引き継ぐNXT版 · 作品はこのブラウザに保存':'NXT edition with EBL controls · Projects saved in this browser',
'NXTに保存して、単独で動かす':'Save to NXT and run independently','NXTのBluetoothをオンにし、パソコンとペアリングします。':'Enable Bluetooth on NXT and pair it with your computer.','Chrome / Edgeでこのページを直接開き、「接続する」でNXTのBluetoothシリアルポートを選びます。':'Open this page directly in Chrome or Edge. Click Connect and choose the NXT Bluetooth serial port.','最初はサンプルの「音だけ」を開き、「NXTに転送・照合」を押します。':'First select the Sound only sample and click Transfer & verify on NXT.','照合完了後に切断し、本体の「My Files → Software files」で保存した名前を選んで実行します。':'After verification, disconnect. On the brick, open My Files → Software files and run the saved program.','再起動後も同じファイルを実行できることを確認してください。':'Check that the same file runs after restarting the brick.',
'光センサーとNXT 2.0カラーセンサーは別機器です。ブロックの種類を実物に合わせてください。色番号は黒1・青2・緑3・黄4・赤5・白6です。':'The NXT light sensor and NXT 2.0 color sensor are different devices. Match the block to your sensor. Color codes: black 1, blue 2, green 3, yellow 4, red 5, white 6.',
'本体の灰色の戻るボタンでも停止できます。初回のモーター確認はタイヤを浮かせて行ってください。':'You can also stop using the gray Back button on the brick. Lift the wheels for the first motor test.',
'USB転送、EV3作品の直接読み込み、マイブロックの戻り値、一部の数値関数は未対応です。イベントの並行実行・メッセージ・PID演算・バッテリー電圧読取に対応しています。詳しい違いは「追加グループの使い方」で確認できます。接続パネルは右上の「接続・転送」で開閉できます。':'USB transfer, direct EV3 project import, My Block return values, and some math functions are not supported. Parallel events, messages, PID calculations, and battery voltage readings are supported. See the Block group guide for details. Open or close the connection panel with Connect & transfer.',
'定義の中に命令をつなぎ、「引数」グループから数値を取り出します。':'Connect commands inside the definition and use numeric inputs from the Arguments group.','引数（任意・カンマ区切り）':'Arguments (optional, comma-separated)','例：合図する':'Example: Signal','例：周波数, 長さ':'Example: Frequency, Duration','作る':'Create',
'本体のバッテリー電圧':'Brick battery voltage','メッセージで音（並行イベント）':'Sound on message (parallel events)','2モーター同期（B・C）':'Synchronized motors (B + C)','低速比較① 標準':'Low speed 1: standard','低速比較② PID調整':'Low speed 2: PID tuning','低速比較③ パワー指定':'Low speed 3: power','引数付きマイブロック':'My Block with arguments','同期制御で直進・旋回':'Synchronized movement & turns','共通設定で前進・旋回':'Movement & turns with shared settings','本体画面の表示':'Brick screen display','数値リスト':'Numeric list','タイマーをCSVに記録':'Record timer to CSV','タッチで音（順次イベント）':'Sound on touch (sequential event)','音だけ（最初の確認）':'Sound only (first test)','B・Cで1秒前進':'Move B + C for 1 second','タッチで停止':'Stop on touch','20cm手前で停止':'Stop within 20 cm','光センサーでライントレース':'Line following with light sensor',
'標準（速度制御）':'Standard (speed control)','PID調整（速度制御）':'PID tuning (speed control)','パワー指定（補正なし）':'Power (unregulated)','反射光':'reflected light','周囲の明るさ':'ambient light','なら':'then','でなければ':'else','まで繰り返す':'repeat until','の間繰り返す':'repeat while','停止':'stop',
'センサ・比較を条件の欄に入れます':'Use a sensor or comparison as the condition','名前が同じメッセージで連携します':'Use matching message names to coordinate events','NXT本体：100×64ドット・8行':'NXT screen: 100 × 64 pixels, 8 rows','英数字・記号のみ。表示後に「待つ」を使用':'ASCII text only. Add a wait after displaying.','数値リスト（1から32項目）':'Numeric lists (up to 32 items)','本体にCSV保存（同名ファイルは上書きしません）':'Save CSV on brick (existing files are not overwritten)','旋回前にタイヤ直径・トレッドを設定':'Set wheel diameter and track width before turning','数値の引数を渡せます。戻り値・再帰は未対応。':'Numeric arguments supported; return values and recursion are not.','定義内で使う数値の引数':'Numeric arguments for use inside the definition','マイブロックの作成時に引数を追加します':'Add arguments when creating a My Block',
'タッチ（0 / 1）':'Touch (0 / 1)','光・反射光（％）':'Light: reflected (%)','光・周囲の明るさ（％）':'Light: ambient (%)','音（dB・％）':'Sound (dB, %)','超音波（cm）':'Ultrasonic (cm)','カラー・色番号（1〜6）':'Color: code (1–6)','カラー・反射光（％）':'Color: reflected light (%)',
'パソコンのChrome / EdgeでBluetooth転送できます。学校の端末では接続許可が必要な場合があります。':'Bluetooth transfer works in desktop Chrome and Edge. School devices may require connection permission.','このブラウザはBluetooth転送に対応していません。編集・作品保存はできます。パソコンのChrome / Edgeで開いてください。':'This browser does not support Bluetooth transfer. You can still edit and save projects. Use Chrome or Edge on a computer to transfer.',
'ペアリング済みのNXTのBluetoothシリアルポートを選んでください。':'Select the Bluetooth serial port of your paired NXT.','NXTを確認しました。転送・照合で本体に保存できます。':'NXT detected. Use Transfer & verify to save to the brick.','接続先の選択をキャンセルしました。':'Connection selection cancelled.','切断しました。NXTの My Files → Software files から保存した名前を選んで実行してください。':'Disconnected. Run the saved program from My Files → Software files on NXT.','本体に保存しています…':'Saving to the brick…','本体から読み戻して照合しています…':'Reading back from the brick to verify…','照合が完了しました。':'Verification complete.',' を転送・照合し、実行を開始しました。':' transferred and verified. Program started.',' の保存・照合が完了しました。切断後、本体だけで選んで実行できます。':' saved and verified. Disconnect and run it on the brick alone.','転送／実行に失敗しました：':'Transfer/run failed: ','プログラムと全モーターへ停止命令を送りました。':'Sent stop commands to the program and all motors.','停止を確認できません。本体の戻るボタンで停止してください。 ':'Could not confirm stop. Use the brick Back button. ','.rxeを保存しました。本体へは「転送・照合」で保存してください。':'Saved .rxe. Use Transfer & verify to save it to the brick.',' を本体から保存しました。':' downloaded from the brick.','CSVを取得できません：':'Could not download CSV: ',
'設定を適用しました。「値を読む」で確認してください。':'Settings applied. Press Read values to check.','・取得できないポートがあります':' · Some ports could not be read','（プログラム実行中）':' (program running)',' 更新':' Updated','ログを消去しました':'Log cleared','自動保存できません。「保存」で作品を残してください。':'Auto-save unavailable. Click Save to keep your project.','作品を開きました。':'Project opened.','読み込みできません：':'Could not open: ','作品ファイルが大きすぎます。':'Project file is too large.','NXT Block Labの作品（.nxtlab）を選んでください。EV3作品の直接読込は未対応です。':'Select an NXT Block Lab project (.nxtlab). Direct EV3 import is not supported.','編集中の作品を置き換えます。残したい場合はキャンセルし、「保存」してください。':'Replace the current project? To keep it, cancel and click Save first.',
'名前：半角英数字・「-」「_」、1〜15文字':'Name: 1–15 ASCII letters, digits, hyphens or underscores','作品をまとめる名前。NXT本体ではフォルダを作らず、プログラム名で保存します。':'Project label. NXT saves by program name, without creating a folder.','NXTの保存ファイル名：半角英数字・ハイフン・アンダースコアで15文字まで':'NXT filename: up to 15 ASCII letters, digits, hyphens or underscores',
'マイブロックの定義を追加しました。中に命令をつなぎ、マイブロックグループから呼び出します。':'My Block definition added. Connect commands inside and call it from My Blocks.','サンプルを開きました。ポートを実物に合わせて転送してください。':'Sample opened. Match the ports to your robot before transferring.'
});

Object.assign(T,{
 "左右に異なるポートを選びます。設定変更時は以前の左右組を停止します。設定だけでは回りません。初期値は左B・右C。": "Select different left and right ports. Changing settings stops the previous pair. Setup alone does not start motors. Default: left B, right C.",
 "タイヤ直結を想定。初期値56mm。実行した後の距離・旋回に使います。": "Assumes wheels mounted directly on the motor. Default 56 mm. Applies to subsequent moves and turns.",
 "タイヤ中心間の距離。初期値112mm。実行した後の旋回に使います。": "Distance between wheel centers. Default 112 mm. Applies to subsequent turns.",
 "左右モーター・タイヤ直径を設定。両輪の正回転が前進する取り付けを想定。距離は0以上。常に同期制御で左右の回転をそろえます。": "Set the left/right motors and wheel diameter. Both positive rotations must move forward. Distance must be nonnegative. Always synchronizes wheel rotation.",
 "タイヤ直径・トレッドを設定。角度は0以上。スピンは両輪を逆向き、ピボットは片輪だけ回します。スピンはNXT同期制御、ピボットは片輪をブレーキ停止して他方を速度制御します。車体の滑りによる角度誤差は補正しません。": "Set wheel diameter and track width. Angle must be nonnegative. Spin turns rotate both wheels in opposite directions using NXT synchronization. Pivot turns brake one wheel and speed-control the other. Wheel slip is not compensated.",
 "この引数を持つマイブロックの定義内で使います。呼び出しごとに値は独立します。": "Use inside a My Block definition that has this argument. Each call has independent argument values.",
 "約20ミリ秒ごとに条件を確認し、成り立たない状態から成り立つ状態になったときに実行します。開始時に成り立っていても1回実行します。実行中の再起動はしません。": "Checks about every 20 ms and runs when the condition changes from false to true, or once if true at startup. Does not restart while running.",
 "センサ・変数などの数値を約20ミリ秒ごとに確認します。開始時の値を基準に、変化すると実行します。実行中は同じ処理を重ねて起動しません。": "Checks numeric values about every 20 ms. Runs when the value changes from its initial or previous value. Does not overlap the same handler.",
 "同じ名前のメッセージを送ると起動します。実行中の追加受信はまとめて保持し、完了後に最新分をもう1回実行します。": "Runs on a matching message. Additional messages received while running are coalesced into one further run after completion.",
 "同じ名前の受信処理を起動し、すぐ次へ進みます。名前は大文字・小文字も含めて一致させてください。": "Starts matching message handlers and continues immediately. Names are case-sensitive.",
 "同じ名前の受信処理が全部終わるまで待ちます。受信処理がない場合はそのまま進みます。自分や互いの完了を待つ構成は使えません。": "Waits for all matching handlers to finish. Continues immediately if there are none. Self-waiting and mutual waiting are not supported.",
 "スタートにつなぐ順次処理です。他の処理と並行には動きません。待ち始めに成立している場合も実行します。": "Sequential command connected to Start; not parallel. Also runs if the condition is already true when waiting starts.",
 "このブロックに到達した時の値から変化したら実行。繰り返しの中で使えば次の変化を待てます。並行イベントではありません。": "Runs when the value changes after reaching this block. Use in a loop to await further changes. Not a parallel event.",
 "NXTの100×64ドット画面を消去します。": "Clears the NXT 100 × 64 pixel screen.",
 "行は上から1〜8。半角英数字・記号を最大16文字。日本語・画像は未対応。表示後に待つブロックを置きます。": "Rows 1–8 from the top. Up to 16 ASCII characters. Japanese and images are not supported. Add a wait after displaying.",
 "数値はNXT標準の文字変換で通常小数2桁まで。表示後に待つブロックを置きます。": "Uses NXT number formatting, usually up to two decimal places. Add a wait after displaying.",
 "数値用リスト。最大32項目。プログラム終了で消えます。": "Numeric list with up to 32 items. Cleared when the program ends.",
 "数値を末尾に追加します。32項目を超える場合は全停止して終了します。": "Appends a number. Exceeding 32 items stops all motors and ends the program.",
 "番号は1から。存在しない項目・小数の番号は全停止して終了します。": "Indices start at 1. Missing items or fractional indices stop all motors and end the program.",
 "番号は1から。存在しない項目を読む場合は全停止して終了します。": "Indices start at 1. Reading a missing item stops all motors and ends the program.",
 "保存中の数値の個数です。最大32。": "Number of stored values, up to 32.",
 "本体に名前.csvを新規作成。半角英数字・-・_で1〜15文字、容量8192バイト。同名ファイルがあると全停止します。名前を変えるか本体で旧ファイルを削除してください。": "Creates name.csv on the brick, with an 8192-byte capacity. Name: 1–15 ASCII letters, digits, hyphens or underscores. An existing file with the same name stops the program. Rename it or delete the old file on the brick.",
 "数値1個を1行として保存。小数は通常2桁まで。開始ブロックの後に使用し、最後に記録を終了してください。容量上限ではファイルを閉じて記録だけを終了し、走行は継続します。その後の記録ブロックは読み飛ばします。書き込み失敗時は全停止します。": "Records one number per line, usually with two decimal places. Use after Start CSV and finish with End CSV. At capacity, closes the file and stops recording only; motors keep running and later record blocks are skipped. Write failures stop all motors.",
 "ファイルを閉じます。記録後は接続パネルからCSVを取り出せます。": "Closes the file. Download the CSV from the connection panel after recording.",
 "プログラム開始または最後のリセットからの秒数。": "Seconds since program start or the last timer reset.",
 "このプログラム内のタイマーをリセットします。": "Resets this program's timer.",
 "本体が測定した電圧です。残量％ではありません。画面表示・比較・記録に使えます。": "Voltage measured by the brick, not a remaining-charge percentage. Use for display, comparison or logging.",
 "押されているとき真。条件分岐・条件待ちに使えます。": "True while pressed. Use in conditions or waits.",
 "離すと0、押すと1。": "0 when released, 1 when pressed.",
 "NXT光センサー用。反射光は照明を点灯、周囲の明るさは消灯します。同じポートで測定モードを混在させないでください。": "For the NXT light sensor. Reflected light turns illumination on; ambient light turns it off. Do not mix modes on the same port.",
 "実測した明るさとしきい値を比較します。": "Compares measured light level with a threshold.",
 "NXT超音波センサー用。通信に失敗すると全停止して終了します。": "For the NXT ultrasonic sensor. Communication failure stops all motors and ends the program.",
 "距離としきい値を比較します。": "Compares distance with a threshold.",
 "エンコーダの累積角度。逆回転は負の値です。": "Cumulative encoder angle. Reverse rotation is negative.",
 "選択した制御方式で実行します。標準・PID調整は速度％、パワー指定モードでは出力％です。2個は個別制御で、同期制御ではありません。": "Uses the selected control mode. Standard and PID modes use speed percent; power mode uses output percent. Two-motor blocks control each motor independently, without synchronization.",
 "NXT標準の2モーター同期。同じ方向・同じ回転量になるよう補正します。負の速さで逆転。専用の標準PIDを使用し、通常ブロックの設定は保存します。別の同期ペアに切り替えると前のペアは停止します。": "Standard NXT two-motor synchronization corrects direction and rotation differences. Negative speed reverses. Uses its own standard PID while preserving regular block settings. Changing pairs stops the previous pair.",
 "選んだモーターを停止してから方式を変更します。設定だけでは回りません。PID調整の初期値はP3・I1・D1。後続のモーターブロックに適用します。": "Stops selected motors before changing mode. Setup alone does not run them. Initial PID: P3, I1, D1. Applies to subsequent motor blocks.",
 "選んだモーターを停止し、PID調整方式に切り替えます。各0〜7、標準3・1・1。NXT内部値は32倍。ライントレース用PIDとは異なる尺度です。": "Stops selected motors and enables PID tuning. Each gain is 0–7; defaults 3, 1, 1. Internal NXT values are multiplied by 32. This differs from line-following PID gains.",
 "EBLと同様、速度補正を使わず出力率を固定します。負は逆転。後の速度ブロックは選択済みの制御方式に戻ります。": "Fixes output power without speed correction, as in EBL. Negative values reverse. Later speed blocks return to the selected control mode.",
 "停止中のモーターは始動しません。動作中の設定値だけを変更します。パワー動作中は出力％を変更します。": "Does not start stopped motors. Changes only the setting of running motors; in power mode, changes output percent.",
 "後の角度・回転数・時間指定に適用。NXT標準版では位置保持は未対応です。": "Applies to later angle, rotation and timed moves. Position holding is not supported on standard NXT.",
 "NXT本体から起動すると、ここから順番に実行します。スタートは1個です。": "Execution begins here when launched on the brick. Use one Start block.",
 "同じポートには同じセンサー・測定モードを使ってください。光センサーとカラーセンサーは別機器です。超音波が読めない場合は全モーターを停止して終了します。": "Use one sensor type and mode per port. Light and color sensors are different devices. An unreadable ultrasonic sensor stops all motors and ends the program.",
 "エンコーダの累積角度を度で読みます。逆回転は負の値。リセット後は0から数えます。": "Reads cumulative encoder angle in degrees. Reverse is negative. Counts from zero after reset.",
 "すべてのモーターをブレーキ停止し、プログラム全体を終了します。繰り返しやマイブロックの中からでも終了します。": "Brakes all motors and ends the entire program, including from inside loops or My Blocks.",
 "このマイブロックの残りの命令を実行せず、呼び出し元の次の命令へ進みます。モーターは停止しません。マイブロックの定義の中だけで使えます。": "Skips remaining commands in this My Block and returns to the caller. Does not stop motors. Use only inside a My Block definition.",
 "左右に数値・変数・センサや条件を入れられます。": "Accepts numbers, variables, sensors or conditions on each side.",
 "小数も計算できます。0では割れません。": "Supports decimals. Division by zero is not allowed.",
 "数値関数を選びます。NXT標準版は絶対値・切り下げ・切り上げ・平方根に対応。変数・引数と四則演算は常に小数に対応します。": "Choose a numeric function. Standard NXT supports absolute value, floor, ceiling and square root. Variables, arguments and arithmetic support decimals.",
 "0.5を足して切り下げます。1.5→2、−1.5→−1。": "Adds 0.5 then rounds down: 1.5 → 2; −1.5 → −1.",
 "目標値−測定値の偏差と実際の経過秒数でPIDを計算。同じ名前は状態を共有します。初回はP項のみ。同じ1ms内は前回出力。出力制限はないので必要な範囲に収めて使います。": "Computes PID from target minus measured value and actual elapsed seconds. Matching names share state. First calculation uses P only. Calls in the same millisecond return the previous output. Clamp the output as needed.",
 "同じ名前のPIDの積分・前回偏差・時刻を消します。次の計算はP項のみ。モーターを動かしたり停止したりする命令ではありません。": "Clears the integral, previous error and timestamp of the named PID. Next calculation uses P only. Does not start or stop motors.",
 "2モーター同期（NXT標準）": "2-motor synchronization (standard NXT)",
 "個別制御（従来の動作）": "Independent control (original behavior)",
 "標準・PID・パワーの比較": "Compare standard, PID and power",
 "標準はP3・I1・D1。設定時は停止します。": "Standard: P3, I1, D1. Applying settings stops motors.",
 "P・I・Dは各0〜7（NXT専用尺度）": "P, I, D: 0–7 each (NXT scale)",
 "NXT バッテリー": "NXT battery",
 "タッチセンサー": "Touch sensor",
 "光センサー": "Light sensor",
 "接続ガイド": "Connection guide",
 "ヒント・お知らせ": "Hints & notices",
 "ブロックをつないで、動きを作ろう。": "Connect blocks to create movement.",
 "実行を停止": "Stop program",
 "接続・転送の結果を記録します。": "Records connection and transfer results.",
 "詳しい使い方を開く": "Open detailed instructions"
});
B.ev3_forever=['forever %1'];

Object.assign(T,{
 "B・Cを同期して30％で2秒前進、1秒停止後に−30％で1回転します。モーターの取付方向を確認してください。": "Synchronizes B and C at 30% for 2 seconds, pauses 1 second, then reverses one rotation at −30%. Check motor mounting direction.",
 "本体にLog.csvを新規作成します。同名ファイルがある場合は開始できません。記録後は接続・転送パネルからCSVを保存できます。": "Creates Log.csv on the brick. Cannot start if the file already exists. After recording, download CSV from the connection panel.",
 "1番のNXTタッチセンサーが押されるまで待ち、音を1回鳴らします。": "Waits for the NXT touch sensor on port 1, then plays one tone.",
 "左B・右C、タイヤ直径56mm・トレッド112mmの例です。実物に合わせて設定してから実行してください。": "Example uses left B, right C, 56 mm wheels and 112 mm track width. Adjust to your robot before running.",
 "Bポートで15→25→−15％を各3秒、間に1秒停止。PIDサンプルは試験値P2・I1・D0です。詳しくは下の「モーター調整・EBL対比表」をご覧ください。": "Runs port B at 15%, 25%, then −15% for 3 seconds each, with 1-second pauses. The PID sample uses trial gains P2, I1, D0. See Motor tuning & EBL comparison.",
 "光センサーを3番、モーターをB・Cに接続。しきい値45は白・黒の実測に合わせて調整してください。": "Connect the light sensor to port 3 and motors to B and C. Adjust threshold 45 using actual white and black readings.",
 "名前は半角英数字・ハイフン・アンダースコアで1〜15文字にしてください。": "Name must be 1–15 ASCII letters, digits, hyphens or underscores.",
 "NXTのファイル名が正しくありません。": "Invalid NXT filename.",
 "本体の空き容量が不足しています。": "Not enough free space on the brick.",
 "ファイルが見つかりません。": "File not found.",
 "連続した空き領域が足りません。本体の不要なファイルを整理してください。": "Not enough contiguous space. Remove unneeded files on the brick.",
 "ファイルを使用中です。本体でプログラムを停止してください。": "File is in use. Stop the program on the brick.",
 "同じ名前のファイルがあります。": "A file with the same name already exists.",
 "実行中のプログラムはありません。": "No program is running.",
 "NXTの応答形式が正しくありません。接続し直してください。": "Invalid NXT response format. Reconnect.",
 "Bluetooth転送には、HTTPSで開いたパソコンのChrome / EdgeとWeb Serial対応環境が必要です。": "Bluetooth transfer requires HTTPS and desktop Chrome or Edge with Web Serial support.",
 "NXTを確認できません。NXTのBluetoothポートを選んでください。": "Could not identify NXT. Select its Bluetooth port.",
 "この試作版は標準ファームウェア1.28以降が対象です。NXT本体のバージョンを確認してください。": "Requires standard firmware 1.28 or later. Check the brick firmware version.",
 "予期しない応答を受信しました。接続し直してください。": "Unexpected response. Reconnect.",
 "NXTの応答命令が一致しません。": "NXT response command does not match.",
 "NXTとの接続が切れました。": "Connection to NXT lost.",
 "先にNXTへ接続してください。": "Connect to NXT first.",
 "NXTから応答がありません。接続し直してください。": "No response from NXT. Reconnect.",
 "接続を閉じました。": "Connection closed.",
 "センサー設定が正しくありません。": "Invalid sensor settings.",
 "本体のプログラムを停止してからセンサー設定を適用してください。": "Stop the brick program before applying sensor settings.",
 "センサー応答が正しくありません。": "Invalid sensor response.",
 "未設定": "Not configured",
 "音（dB）": "Sound (dB)",
 "音（dBA）": "Sound (dBA)",
 "I2C：超音波の場合は種類を選択": "I2C: select Ultrasonic if appropriate",
 "超音波の測定はプログラム停止中のみ": "Ultrasonic readings require the program to be stopped",
 "I2C応答が正しくありません。": "Invalid I2C response.",
 "距離の応答が正しくありません。": "Invalid distance response.",
 "超音波センサーの応答待ち。接続を確認してください。": "Waiting for ultrasonic sensor. Check its connection.",
 "：測定準備中": ": preparing measurement",
 "離れている (0)": "Released (0)",
 "・生値": " · raw value",
 "・0/1": " · 0/1",
 "・百分率": " · percent",
 "モーター応答が正しくありません。": "Invalid motor response.",
 "ログ名は半角英数字・ハイフン・アンダースコアで1〜15文字にしてください。": "Log name must be 1–15 ASCII letters, digits, hyphens or underscores.",
 "NXTでプログラムが実行中です。本体で停止してから取得してください。": "A program is running on NXT. Stop it before downloading.",
 "ファイル読取応答が正しくありません。": "Invalid file-read response.",
 "CSVが大きすぎます（最大32KB）。": "CSV is too large (maximum 32 KB).",
 "CSVの読取量が一致しません。": "CSV read size does not match.",
 "NXT実行ファイルが正しくありません。": "Invalid NXT executable.",
 "NXTでプログラムが実行中です。本体で停止してから転送してください。": "A program is running on NXT. Stop it before transferring.",
 "ファイル作成応答が正しくありません。": "Invalid file-create response.",
 "書き込み量が一致しません。再転送してください。": "Write size does not match. Transfer again.",
 "読み戻し応答が正しくありません。": "Invalid read-back response.",
 "本体に保存したファイルの大きさが一致しません。": "File size on the brick does not match.",
 "読み戻し量が一致しません。": "Read-back size does not match.",
 "照合に失敗しました。実行せず、もう一度転送してください。": "Verification failed. Do not run; transfer again.",
 "プログラム形式が正しくありません。": "Invalid program format.",
 "イベントは31個までです。": "Up to 31 events are supported.",
 "変数名がありません。": "Variable name is missing.",
 "NXTのモーターはA・B・Cから選んでください。": "Select NXT motor ports A, B or C.",
 "メッセージ名は1〜40文字で指定してください。": "Message name must be 1–40 characters.",
 "イベントの種類が正しくありません。": "Invalid event type.",
 "メッセージを送って待つ処理が循環しています。": "Circular send-and-wait message dependency.",
 "PID名を入力してください。": "Enter a PID name.",
 "リスト名は1〜40文字で指定してください。": "List name must be 1–40 characters.",
 "リスト番号": "List index",
 "画面の行は1〜8で指定してください。": "Screen row must be 1–8.",
 "NXT画面の文字は半角英数字・記号で16文字以内にしてください。": "NXT screen text must be up to 16 ASCII characters.",
 "プログラムが大きすぎます。": "Program is too large.",
 "NXTセンサーの種類・ポートを確認してください。": "Check NXT sensor type and port.",
 "待ち時間（秒）": "Wait time (seconds)",
 "数値は±10億の範囲で指定してください。": "Numbers must be within ±1 billion.",
 "数値・条件が空欄です。": "A number or condition is missing.",
 "この数値関数は標準NXT版では未対応です。": "This numeric function is not supported on standard NXT.",
 "未対応の演算です。": "Unsupported operator.",
 "角度の読取はモーター1個を指定してください。": "Select one motor to read its angle.",
 "この計算はNXT版では未対応です。": "This calculation is not supported on NXT.",
 "対応していない数値・条件です。": "Unsupported number or condition.",
 "パワー": "Power",
 "ブロックの入れ子が深すぎます。": "Blocks are nested too deeply.",
 "命令の並びが正しくありません。": "Invalid command sequence.",
 "マイブロックの定義外では終了できません。": "Cannot return outside a My Block definition.",
 "CSV名は半角英数字・-・_で1〜15文字にしてください。": "CSV name must be 1–15 ASCII letters, digits, hyphens or underscores.",
 "左右に異なるモーター1個ずつを指定してください。": "Select one different motor for each side.",
 "回す角度": "Rotation angle",
 "モーター制御方式が正しくありません。": "Invalid motor control mode.",
 "NXTのP・I・Dは0〜7の整数にしてください。": "NXT P, I and D must be integers from 0 to 7.",
 "NXT版の停止方法はブレーキ・惰性から選んでください。": "For NXT, choose brake or coast.",
 "動かす時間（秒）": "Run time (seconds)",
 "音の長さ（ミリ秒）": "Tone duration (milliseconds)",
 "繰り返す回数": "Repeat count",
 "NXT版で未対応の命令です：": "Unsupported NXT command: ",
 "プログラムが大きすぎます。ブロックを減らしてください。": "Program is too large. Reduce the number of blocks.",
 "マイブロック名は1〜40文字にしてください。": "My Block name must be 1–40 characters.",
 "引数は各1〜40文字、最大8個です。": "Use up to 8 arguments, each 1–40 characters.",
 "引数の名前は重複できません。": "Argument names must be unique.",
 "同じ名前のマイブロックがあります：": "A My Block with this name already exists: ",
 "マイブロックの引数は重複しない名前で最大8個にしてください。": "Use up to 8 arguments with unique names.",
 "このマイブロックを終了するブロックは、マイブロックの定義内で使ってください。": "Use Exit this My Block only inside a My Block definition.",
 "呼び出すマイブロックの定義がありません。": "The called My Block definition is missing.",
 "マイブロックの再帰呼び出しはNXT版では使えません。": "Recursive My Block calls are not supported on NXT.",
 "マイブロックの呼び出しが深すぎます。": "My Block calls are nested too deeply.",
 "動きの左右には異なるモーターポートを指定してください。": "Select different left and right motor ports."
});
Object.assign(T,{
'数値・条件の空欄を埋めてください。':'Fill in the missing number or condition.',
'NXT版ではまだ使えない数値・条件です：':'Number or condition not supported on NXT: ',
'NXT版ではまだ使えないブロックです：':'Block not supported on NXT: ',
'「スタート」を1個置いてください。':'Place exactly one Start block.'
});
Object.assign(T,{
'接続方法':'Connection method','USBケーブル':'USB cable','USB接続の手順・Windowsの注意点':'USB instructions & Windows driver notes',
'USBケーブルでつないだNXTを選んでください。':'Select the NXT connected by USB cable.',
'USBケーブルで接続できます。WindowsではWinUSBドライバーが必要な場合があります。':'Connect using a USB cable. Windows may require a WinUSB driver.',
'このブラウザはUSB接続に対応していません。Chrome / Edgeで開いてください。':'This browser does not support USB access. Open in Chrome or Edge.',
'NXTの電源を入れ、データ通信用USBケーブル（NXT側はMini-B）でつなぎます。ペアリングは不要です。':'Turn NXT on and connect a data USB cable (Mini-B at the brick). No pairing is needed.',
'USBは接続パネルの「接続方法」でUSBケーブルを選びます。詳しくはUSB接続ガイドをご覧ください。':'For USB, choose USB cable under Connection method. See the USB connection guide for details.',
'接続中です。切断してから接続してください。':'Already connecting or connected. Disconnect before reconnecting.',
'USB接続にはHTTPSとWebUSB対応のChrome / Edgeが必要です。':'USB access requires HTTPS and Chrome or Edge with WebUSB support.',
'通常起動したNXTを選んでください。':'Select an NXT in normal operating mode.',
'NXTのUSB通信口が見つかりません。通常起動したNXTを接続してください。':'No suitable NXT USB interface found. Connect NXT in normal operating mode.',
'NXTのUSB応答が正しくありません。':'Invalid NXT USB response.',
'USBの利用が許可されていません。サイトの権限や学校の管理設定を確認してください。':'USB access is not allowed. Check site permissions and school management settings.',
'USB接続を開けません。他のNXT用ソフトを閉じてください。WindowsではWinUSBドライバーが必要な場合があります。接続ガイドを確認してください。':'Cannot open USB. Close other NXT applications. Windows may require a WinUSB driver. See the connection guide.',
'USBの命令サイズが上限を超えています。':'USB command exceeds the packet size limit.',
'USBでNXTから応答がありません。ケーブルと電源を確認して接続し直してください。':'No USB response from NXT. Check the cable and power, then reconnect.',
'USBへの書き込みに失敗しました。接続し直してください。':'USB write failed. Reconnect.',
'USBケーブルが抜かれたか、NXTの電源が切れました。':'USB cable disconnected or NXT powered off.'
});
T['EV3作品の直接読み込み、マイブロックの戻り値、一部の数値関数は未対応です。イベントの並行実行・メッセージ・PID演算・バッテリー電圧読取に対応しています。詳しい違いは「追加グループの使い方」で確認できます。接続パネルは右上の「接続・転送」で開閉できます。']='Direct EV3 project import, My Block return values and some math functions are not supported. Parallel events, messages, PID and battery voltage are supported. See the Block group guide. Open the panel with Connect & transfer.';

T['標準ファームウェア1.28以降。Bluetooth／USBで転送後、本体だけで実行できます。Bluetooth・音・モーター・光／超音波センサーは利用者の実機で確認済み。USB接続は実機確認待ちです。']='Requires standard firmware 1.28 or later. Run independently after Bluetooth or USB transfer. Bluetooth, sound, motors, light and ultrasonic sensors have been tested on user hardware. USB hardware testing is pending.';

for(let i=1;i<=4;i++)T[`入力 ${i} のセンサー`]=`Input ${i} sensor`;

T['左右のエンコーダーで速度比を補正します。60:30と100:50は同じ2:1の比率です。繰り返しても停止・リセットしません。0の側はブレーキ停止します。']='Uses both encoders to correct the speed ratio. 60:30 and 100:50 both target 2:1. Repeating does not stop or reset control. A wheel set to 0 stays braked.';
T['左右の速度制御を使う場合、イベントは30個までです。']='Up to 30 events are supported when left/right ratio control is used.';

T['NXT本体から起動すると、ここから順番に実行します。複数のスタートは並行実行します。']='Runs this stack when the NXT program starts. Multiple Start stacks run in parallel.';
T['「スタート」を1個以上置いてください。']='Place at least one Start block.';
T['スタートとイベントは合計32個までです（左右速度比の補正を使う場合は31個）。']='Up to 32 Start and event stacks in total (31 with left/right ratio control).';

T['本体に名前.csvを作成。半角英数字・-・_で1〜15文字、容量8192バイト。同名のログは削除して新しく記録します。必要な過去の記録は先にパソコンへ保存してください。']='Creates name.csv on the brick, capacity 8192 bytes. Name: 1–15 ASCII letters, digits, hyphens or underscores. Deletes an existing log with the same name and starts fresh. Save any previous recording to your computer first.';
T['本体にCSV保存（同名ログは削除して新規記録）']='Save CSV on brick (replace same-name log)';
T['本体にLog.csvを作成します。同名のログは削除して新しく記録します。記録後は接続・転送パネルからCSVを保存できます。']='Creates Log.csv on the brick. Deletes an existing same-name log and starts fresh. After recording, download CSV from the connection panel.';

T['左右モーター・タイヤ直径を設定。距離は0以上。各輪の標準速度制御とエンコーダー補正で直進します。各輪が指定距離で停止します。負の速さでは進む向きが逆になります。']='Set left/right motors and wheel diameter. Distance must be nonnegative. Uses standard speed regulation on each wheel with encoder synchronization. Each wheel stops at the requested distance. Negative speed reverses the movement direction.';

T["バッテリー電圧"]="Battery voltage";
T["NXT本体のバッテリー電圧"]="NXT brick battery voltage";
T["電圧の応答が正しくありません。"]="Invalid battery voltage response.";
T["今すぐ更新"]="Refresh now";
T["接続すると自動で値を表示します。"]="Values appear automatically after connecting.";
T["接続すると自動で値を表示します。未設定のセンサーは種類を選ぶだけで、設定と読み取りを行います。"]="Values appear automatically after connecting. For an unconfigured sensor, just select its type to configure and read it.";
T["センサー設定はプログラム停止後に適用します。"]="Sensor settings will be applied after the program stops.";
T["未設定：センサーの種類を選んでください"]="Not configured: select the sensor type";
T["読み取り中…"]="Reading\u2026";
T["接続後に設定して表示します"]="Will configure and display after connecting";
T["タイヤ直径・トレッドを設定。角度は0以上。スピンは両輪を逆向き、ピボットは片輪だけ回します。各輪の標準速度制御とエンコーダー補正を使います。ピボットは片輪をブレーキ停止します。車体の滑りによる角度誤差は補正しません。"]="Set wheel diameter and track width. Angle must be nonnegative. Spin turns rotate both wheels in opposite directions; pivot turns brake one wheel. Uses standard speed regulation and encoder correction. Wheel slip is not compensated.";
T["モーターの制御を選ぶ"]="Choosing motor control";
T["標準設定は、指定した速さを保つように自動補正します。通常の授業では、まず標準設定を使ってください。"]="Standard control automatically corrects toward the requested speed. Start with Standard for normal classroom activities.";
T["PID調整は、その補正の強さや反応を変える機能です。パワー指定は速度補正をせず、負荷によって回転速度が変わります。同じ50％でも、速さとパワーは同じ回転速度ではありません。"]="PID tuning changes how control responds. Power mode does not correct speed, so rotation changes with load. The same 50% value does not mean the same rotation speed in Speed and Power modes.";
T["PIDの意味・3つの方式の使い分け"]="PID explained: choosing between the three modes";
T["「今すぐ更新」で値を読み取ります。未設定のセンサーは種類を選んでから押してください。自動更新はチェックした場合だけ行います。"]="Press Refresh now to read values. For an unconfigured sensor, select its type first. Auto refresh runs only when checked.";
T["接続後、「今すぐ更新」で値を読み取ります。"]="After connecting, press Refresh now to read values.";
T["「今すぐ更新」で設定して読み取ります"]="Press Refresh now to configure and read.";
Object.assign(T,{"PIDでライントレース（光・3番）": "PID line following (light, port 3)", "PIDライントレースの使い方": "PID line-following guide", "PIDライントレース：左B・右C、光センサー3番。白黒の中間値をTargetLightに設定。20秒で停止します。係数は試験値です。「教員・指導者用」の使い方をご覧ください。": "PID line following: left B, right C, light sensor port 3. Set TargetLight halfway between measured black and white. Stops after 20 seconds. Gains are trial values; see the guide in Teacher tools."});

Object.assign(T,{"プログラム容量の制限": "Program size limits", "NBLの実行ファイル上限（64KB・64,000 bytes）を超えています。ブロックを減らしてください。": "The RXE exceeds the NBL file limit (64 KB / 64,000 bytes). Reduce the program.", "NXTの分岐距離の上限を超えています。繰り返しや条件分岐の中のブロックを減らしてください。": "NXT branch distance limit exceeded. Reduce blocks inside loops or conditionals.", "NXTのデータ項目数の上限（16,383）を超えています。": "NXT data item limit (16,383) exceeded.", "NXTの命令領域の上限（65,535ワード）を超えています。": "NXT codespace limit (65,535 words) exceeded.", "NXTの実行用メモリー（32 KB）が不足します。変数・リスト・ブロックを減らしてください。": "NXT runtime memory (32 KB) is insufficient. Reduce variables, lists or blocks.", "NXT実行ファイル形式の上限を超えています。": "NXT executable format limit exceeded.", "NXTのデータ定義領域が大きすぎます。変数・リスト・ブロックを減らしてください。": "NXT data definition area is too large. Reduce variables, lists or blocks."});

Object.assign(T,{"大容量・実機テスト（B・C／光3／超音波2）": "Large-program hardware test (B+C / light 3 / ultrasonic 2)", "大容量テスト：左B・右C、光3、超音波2。停止命令600回と進捗表示の後、センサー確認と20％・約2秒走行。距離20cm未満または範囲外では停止・走行省略します。": "Large test: B+C, light 3, ultrasonic 2. Runs 600 stop commands with progress display, then checks sensors and drives at 20% for about 2 seconds. Stops/skips driving below 20 cm or out of range."});

Object.assign(T,{"本体の空き容量": "Free storage on brick", "本体の保存用メモリー空き容量（連続空き領域とは異なります）": "Free storage on brick (not the largest contiguous area)", "空き容量の応答が正しくありません。": "Invalid free storage response.", "転送に失敗しました：": "Transfer failed: ", "実行開始に失敗しました：": "Starting the program failed: ", "段階：": "Stage: ", "ファイル作成": "Create file", "書き込み終了": "Close written file", "読み戻し・照合": "Readback verification", "書き込み済み：": "Bytes written: ", "プログラム：": "Program: ", "NXTエラー：": "NXT error: "});

T["メモリー整理とDefrag"]="Memory maintenance and Defrag";

Object.assign(T,{
 '＋ 引数を追加':'+ Add parameter','引数（任意）':'Parameters (optional)','引数の名前':'Parameter name','例：距離':'e.g. Distance','削除':'Delete','マイブロックを編集':'Edit My Block','名前・引数を編集':'Edit name and parameters','変更を保存':'Save changes','引数は8個までです。':'You can add up to 8 parameters.',
 '編集する定義が見つかりません。':'The definition to edit was not found.','引数の編集情報を確認してください。':'Check the parameter editing information.',
 '使っている引数は削除できません。定義の中の引数ブロックを先に外してください。':'This parameter is in use. Remove its blocks from the definition first.',
 '作成後は定義ブロックを右クリックし「名前・引数を編集」で変更できます。':'After creating a definition, right-click it and choose Edit name and parameters.',
 '定義の中に命令をつなぎ、マイブロックの同じ名前のブロックをスタートにつなげて使います。':'Place commands inside the definition, then connect the matching My Block call to Start.'
});

Object.assign(T,{'Prim_School_2（授業用）':'Prim_School_2 (classroom)','授業用サンプル Prim_School_2 を開きました。左B・右C、タイヤ直径56mm・トレッド105mm。マイブロックを組み合わせて使います。':'Opened Prim_School_2. Left B / right C, 56 mm wheels, 105 mm track. Combine its My Blocks to build your program.'});

Object.assign(T,{
 '加減速を %1 にする 加速 %2 秒 減速 %3 秒':'Set acceleration profile %1 ramp up %2 s ramp down %3 s',
 '加速・減速（モーター・動き共通）':'Acceleration / deceleration (motors and movement)',
 '台形':'Trapezoid','S字':'S-curve','なし':'Off',
 'モーター・動き共通の設定。後続の角度・回転数・時間指定、前後進・旋回に適用。加速・減速は各0〜10秒。回し続ける・即時停止は対象外。S字は滑らかな速度曲線です。短い動作では最高速度を下げ、角度指定では停止位置を優先します。':'Shared motor and movement setting. Applies to subsequent finite angle, rotation, time, distance and turn commands. Ramp up/down: 0–10 s each. Continuous motion and immediate stops are excluded. S-curve uses smoothstep. Short timed moves lower the peak speed; angle commands prioritize the target position.',
 '台形・S字の比較':'Compare trapezoid / S-curve','動きの加減速':'Movement acceleration',
 '加速・減速の使い方':'Using acceleration and deceleration',
 'モーターと動きにある共通設定ブロックで、台形・S字・なしと加速・減速時間を選べます。角度・回転数・時間・距離・旋回に適用し、回し続ける・即時停止には適用しません。':'Choose trapezoid, S-curve or off and ramp times using the shared block in Motors or Movement. Applies to finite angle, rotation, time, distance and turn commands, excluding continuous motion and immediate stop.'
});

Object.assign(T,{'はじめてガイド':'Getting started','ChromebookのBluetooth接続を図で見る':'Illustrated Chromebook Bluetooth guide','：Chromebookの画面の例を見ながら、音を鳴らすまで進めます。':': Follow illustrated Chromebook steps to play your first sound.'});

Object.assign(T,{'モーター・センサーを試すガイド':'Motor and sensor getting-started guide'});

Object.assign(T,{'接続ヘルプ':'Connection help'});

Object.assign(T,{"NXT本体の管理": "NXT brick management", "NXT本体名を変更": "Rename NXT brick", "接続中のNXT本体の名前を変更します。": "Rename the currently connected NXT brick.", "現在の本体名：": "Current brick name:", "新しい本体名": "New brick name", "半角英数字・ハイフン・アンダースコア、1〜8文字。例：N-01": "Use 1–8 ASCII letters, digits, hyphens or underscores. Example: N-01", "本体のプログラムを停止してから変更してください。変更後、パソコンのBluetooth一覧に古い名前が残る場合があります。": "Stop the program on the brick before renaming. Your computer’s Bluetooth list may still show the old name.", "本体名を変更する": "Rename brick", "本体名を読み取っています…": "Reading brick name…", "本体の表示と名前が同じことを確認してください。": "Check that this name matches the brick display.", "本体名を変更しています…": "Renaming brick…", "本体名を変更し、読み戻して確認しました。": "Brick renamed and verified by reading back.", "本体名の応答が正しくありません。": "Invalid brick-name response.", "本体名は半角英数字・ハイフン・アンダースコアで1〜8文字にしてください。": "Use 1–8 ASCII letters, digits, hyphens or underscores for the brick name.", "本体のプログラムを停止してから名前を変更してください。": "Stop the program on the brick before renaming.", "本体名の変更応答が正しくありません。": "Invalid rename response.", "本体名の変更を確認できません。本体の表示を確認してください。": "Could not verify the new name. Check the brick display."});

Object.assign(T,{"未確認": "Not verified", "本体名が変更されている可能性がありますが、読み戻して確認できませんでした。": "The brick may have been renamed, but read-back verification did not complete.", "読み取った本体名が、変更した名前と一致しました。": "The name read from the brick matches the requested name.", "読み取った本体名が、変更した名前と一致しません。同じNXTに接続しているか、本体の表示を確認してください。": "The name read from the brick does not match. Check that you connected to the same NXT and check its display.", "本体名が変更されている可能性があります。「閉じる」を押し、もう一度「NXT本体名を変更」を開いて名前を確認してください。": "The brick may have been renamed. Close this window and reopen Rename NXT brick to check the name.", "本体名が変更されている可能性があります。通信が切れたため確認できませんでした。「閉じる」を押して同じNXTに再接続し、「NXT本体名を変更」を開いて名前を確認してください。": "The brick may have been renamed. The connection was lost before verification. Close this window, reconnect to the same NXT, and open Rename NXT brick to check the name."});

Object.assign(catalog.text,{'変更を自動保存しています…':'Autosaving changes…','起動・自動保存と復元':'Startup, autosave and recovery'});

// Classroom project protection and sample management.
Object.assign(catalog.text,{
 "教員・指導者用": "For teachers",
 "資料・使い方": "Resources and help",
 "使い方・テスト手順": "Help and testing",
 "マイブロックを作る": "Make a My Block",
 "プログラム名": "Program name",
 "この端末に自動保存": "Autosaved on this device",
 "新しいプログラム": "New program",
 "サンプル": "Examples",
 "選ぶ": "Choose",
 "音だけ": "Sound only",
 "引数付きマイブロック": "My Block with inputs",
 "ブロック編集": "Block editor",
 "元に戻す": "Undo",
 "やり直す": "Redo",
 "全体を見る": "Fit all blocks",
 "接続方法": "Connection method",
 "接続する": "Connect",
 "転送して実行": "Transfer and run",
 "実行を停止": "Stop program",
 "転送の進行状況": "Transfer progress",
 "ポートの接続機器と値": "Connected devices and readings",
 "通信ログ": "Connection log",
 "ログを保存": "Save log",
 "キャンセル": "Cancel",
 "引数を追加": "Add an input",
 "未接続": "Disconnected",
 "未取得": "Not available",
 "カラーセンサー": "Color sensor",
 "接続・転送": "Connect and transfer",
 "マイブロック": "My Blocks",
 "プログラム": "Program",
 "閉じる": "Close",
 "切断": "Disconnect",
 "削除": "Remove",
 "戻り値": "Return values",
 "作る": "Create",
 "保存": "Save",
 "開く": "Open",
 "作品": "Project",
 "ヒント・お知らせ": "Hints and messages",
 "ブロックをつないで、動きを作ろう。": "Connect blocks to create your program.",
 "複数の作品をまとめる": "Combine projects",
 "実行のまとめ方": "Execution order",
 "スタートの処理をマイブロック化して順番に実行": "Turn Start stacks into My Blocks and run in sequence",
 "スタート・イベントをそのまま追加（同時実行）": "Keep Start and event stacks (concurrent execution)",
 "変数・名前付きデータの扱い": "Variables and named data",
 "作品ごとに名前を分ける": "Separate names by project",
 "同じ名前を共有する": "Share matching names",
 "まとめて追加": "Combine and add",
 "集約前の作品を保存": "Save original projects",
 "選んだ元作品を保存": "Save selected original project",
 "元の作品": "Original project",
 "同じモーター・共通設定の競合を確認し、同時実行を選びます": "I have checked motor and shared-setting conflicts and choose concurrent execution",
 "新しい本体名": "New hub name",
 "現在の本体名：": "Current hub name: ",
 "前の作品に戻す": "Restore previous work",
 "作品の履歴": "Project history",
 "この作品に戻す": "Restore this work",
 "ファイルに保存": "Save to file",
 "名前のない作品": "Untitled work",
 "編集中の自動退避": "Editing checkpoint",
 "前の作品を復元しました。": "The previous work has been restored.",
 "作品の履歴はまだありません。": "There is no project history yet.",
 "履歴はこの端末・ブラウザー・サイト内に保存されます。大切な作品は「保存」でファイルにも残してください。": "History is kept in this browser on this device for this site. Use Save to keep important work in a file too.",
 "作品を退避できないため、置き換えを中止しました。「保存」でファイルに残してください。": "Replacement was cancelled because a recovery copy could not be saved. Use Save to keep your work in a file.",
 "作品の履歴を読み取れません。「保存」で今の作品をファイルに残してください。": "Project history could not be read. Use Save to keep your current work in a file.",
 "作品を退避できません。「保存」でファイルに残してからやり直してください。": "A recovery copy could not be saved. Save your work to a file before trying again.",
 "作品を自動退避できませんでした": "A recovery copy could not be saved",
 "現在の作品は置き換えていません。まず作品ファイルを保存し、端末に保存できたことを確認してください。": "Your current work has not been replaced. Save it to a file and check that the file is on your device.",
 "現在の作品をファイルに保存": "Save current work to a file",
 "ダウンロードした作品ファイルが端末に保存されていることを確認しました": "I checked that the downloaded project file is saved on my device",
 "ダウンロードの開始だけでは保存完了を確認できません。保存先でファイルを確認してください。履歴や自動保存が残らない場合があります。": "Starting a download does not confirm that it finished. Check the file in its saved location. History or autosave may not be available.",
 "退避せずに置き換える": "Replace without a recovery copy",
 "現在の作品が変わりました。キャンセルして、置き換え操作をやり直してください。": "Your current work has changed. Cancel and start the replacement again.",
 "ダウンロードを開始しました。保存先で作品ファイルを確認してください。": "The download has started. Check the project file in its saved location.",
 "ファイルの保存を開始できませんでした。置き換えは行っていません。": "The file download could not be started. Your work has not been replaced.",
 "ファイル保存の確認後、退避せずに作品を置き換えました。": "Replaced the project without a recovery copy after your saved-file confirmation.",
 "作品の確認が無効になりました。置き換え操作をやり直してください。": "The confirmation is no longer valid. Start the replacement again.",
 "作品の履歴を整理": "Manage project history",
 "履歴を削除しますか": "Delete recovery history?",
 "削除した履歴は元に戻せません。必要な作品は先に「ファイルに保存」で残してください。現在編集中の作品と最新の自動保存は削除しません。": "Deleted recovery copies cannot be restored. Save any copies you need to files first. Your current project and latest autosave will be kept.",
 "すべての履歴を削除": "Delete all recovery history",
 "この履歴を削除": "Delete this recovery copy",
 "すべての退避履歴を削除します。": "All recovery copies will be deleted.",
 "削除する": "Delete",
 "履歴を削除しました。現在の作品と自動保存は残しています。": "Recovery history was deleted. Your current work and autosave were kept.",
 "この履歴は既に変更されています。履歴を開き直してください。": "This recovery copy has changed. Open history again.",
 "履歴が変わりました。もう一度確認してください。": "Recovery history has changed. Confirm the deletion again.",
 "サンプル管理": "Sample manager",
 "作品ファイルを登録": "Register project files",
 "サーバー配置用ZIPを書き出す": "Export ZIP for the school server",
 "サーバーの一覧から作り直す": "Reset draft to server list",
 "表示名": "Display name",
 "説明": "Description",
 "削除を確定": "Confirm removal",
 "編集案を戻す": "Reset draft",
 "学校サーバーへの配置手順": "School server placement guide",
 "サンプル一覧を読み込んでいます。": "Loading the sample catalog.",
 "サーバーのサンプル一覧を読み込みました。": "Loaded the server sample catalog.",
 "サンプル一覧の形式・件数・ファイル名を確認してください。": "Check the sample catalog format, count and filenames.",
 "作品ファイルは2MB以内にしてください。": "Project files must be 2 MB or smaller.",
 "サンプル全体を10MB以内にしてください。": "Keep all sample projects within 10 MB.",
 "サンプルの読み込みに失敗しました。": "Could not load the samples.",
 "サンプルファイルが大きすぎます。": "The sample file is too large.",
 "編集案を保存できません。現在の一覧は変更していません。": "Could not save the draft. The previous draft is unchanged.",
 "編集中の作品・自動保存・作品の履歴は変更しません。最大100件、1作品2MB、全体10MBまで。": "The current project, autosave and project history are unchanged. Up to 100 samples, 2 MB each and 10 MB total.",
 "この端末の編集案を、現在読み込んでいるサーバーの一覧に戻しますか。": "Reset this device draft to the currently loaded server catalog?",
 "サーバーの一覧を読み込めないため、標準サンプルを表示しています。": "The server catalog could not load. Built-in samples are shown.",
 "サーバーのサンプル一覧を読み込めません。標準サンプルを利用できます。通信やsamples/catalog.jsonを確認して再読み込みしてください。": "Cannot load the server catalog. Built-in samples remain available. Check the network and samples/catalog.json, then reload.",
 "ZIPを書き出しました。展開したファイルをサーバーのsamplesフォルダーへ配置してください。": "Exported ZIP. Extract its contents into the server samples folder.",
 "保存済みの編集案を読み込めません。サーバーの一覧を表示します。元の保存データは上書きしていません。": "Could not read the saved draft. Showing the server catalog without overwriting the saved data.",
 "登録中に編集案が変わりました。もう一度登録してください。": "The draft changed during registration. Please register again.",
 "上へ": "Move up",
 "下へ": "Move down",
 "を編集案から削除しますか。元の作品ファイルと編集中の作品は残ります。": " - remove this entry from the draft? The original file and current project are retained.",
 "この端末のサンプル欄に適用": "Apply to this device sample menu",
 "この端末の適用を解除": "Use the server catalog on this device",
 "現在のサンプル欄：この端末に適用した一覧": "Current sample menu: applied device catalog",
 "現在のサンプル欄：サーバーの一覧": "Current sample menu: server catalog",
 "この端末に適用したサンプル一覧です。": "This sample catalog is applied on this device.",
 "この端末への適用を保存できません。今のサンプル欄は変更していません。": "Could not save the device application. The sample menu is unchanged.",
 "この端末のサンプル欄に適用しました。閉じてサンプルを選べます。学校全体の一覧は変更していません。": "Applied to this device sample menu. Close this window to choose a sample. The school catalog is unchanged.",
 "適用を解除できません。今のサンプル欄は変更していません。": "Could not release the device catalog. The sample menu is unchanged.",
 "この端末への適用を解除し、サーバーの一覧に戻しました。編集案は残ります。": "Restored the server catalog on this device. Your draft is retained.",
 "この端末の適用済み一覧を読み込めないため、サーバーの一覧を使っています。保存データは上書きしていません。": "Could not read the applied device catalog. Using the server catalog without overwriting the saved data.",
 "サーバーの一覧を読み込めません。この端末に適用したサンプル一覧を利用できます。": "Cannot load the server catalog. The applied device catalog is available.",
 "この端末への適用は再読み込み後も残ります。登録・並べ替え・削除を追加したら、もう一度適用してください。適用を解除するとサーバーの一覧に戻り、編集案は残ります。": "Device application survives reloads. Apply again after further edits. Releasing the application restores the server catalog and retains the draft.",
 "この端末に適用した一覧を利用しています。学校全体の一覧は変更していません。": "Using the catalog applied on this device. The school catalog is unchanged.",
 "学校サーバー向けの配布": "School server distribution",
 "サンプルは0件です。この端末に0件の一覧を適用できます。": "There are no samples. You can apply an empty catalog on this device.",
 "スタートを中央に表示": "Center the Start block",
 "作品の保護・復元と共同制作": "Project protection, recovery and collaboration",
 "接続・転送が終わってから作品を開いてください。": "Wait until the connection or transfer finishes before opening a project."
});

Object.assign(T,{"更新モードのUSB確認": "Check USB update mode", "すでに更新モードのNXTが対象です。確認のためにリセットしないでください。ファームウェアが消えるおそれがあります。": "Use a brick already in update mode. Do not reset a brick for this check. A reset can erase its firmware.", "USBケーブルでつなぎ、「USB機器を選ぶ」を押します。候補が出ないときは「USBシリアルで確認」も試せます。": "Connect the USB cable and select Choose USB device. If the list is empty, try Check USB serial.", "USB機器を選ぶ": "Choose USB device", "USBシリアルで確認": "Check USB serial", "選んだ機器の識別番号だけを確認します。更新モードへの切り替えや書き換えは行いません。": "Only the selected USB IDs are checked. This does not switch modes or write firmware.", "この環境では確認できません。パソコンのChromeまたはEdgeで開き、学校の端末ではUSBの利用許可を確認してください。": "Use desktop Chrome or Edge and check USB permissions on managed devices.", "機器を選んでください。": "Choose a device.", "更新モードの候補（SAM-BA）を検出しました。ほかの機器もこの番号を使うため、NXTかどうかは本体で確認してください。": "Detected an update-mode candidate (SAM-BA). Other devices share these IDs. Check the physical device.", "通常モードのNXTです。更新モードではありません。": "NXT detected in normal mode. Update mode is inactive.", "対象のUSB機器を確認できませんでした。": "No matching USB device was identified.", "機器が選択されませんでした。候補がない場合は、USBケーブルと接続先を確認してください。": "No device selected. If none appeared, check the cable and USB connection.", "ブラウザまたは端末がUSBの利用を許可していません。設定を確認してください。": "USB access was denied. Check browser and device permissions.", "USB機器の情報を取得できませんでした。接続を確認してもう一度お試しください。": "Could not read USB device information. Check the connection and try again."});

Object.assign(T,{"ファームウェアの復旧（試験版）":"Restore firmware (experimental)"});
