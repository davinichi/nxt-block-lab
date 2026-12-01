# NXT本体名を変更する（教員・指導者用）

NBL 0.3.48で追加しました。NXT画面上部に表示される本体名を変更します。作品のプログラム名とは別の名前です。

1. 名前を変えたいNXTをBluetoothまたはUSBでNBLに接続します。
2. 本体で動いているプログラムを停止します。
3. 右上の「教員・指導者用」から「NXT本体名を変更」を選びます。未接続・通信中は選べません。
4. 読み取った「現在の本体名」が、手元の本体画面の名前と同じか確認します。
5. 新しい名前（例：N-01）を入力し、「本体名を変更する」を押します。
6. 「本体名を変更し、読み戻して確認しました。」が表示されたら、本体の画面でも確認します。

NBLでは標準ソフトの案内に合わせ、半角英数字・ハイフン・アンダースコアで1〜8文字にしています。複数台に同じ名前を付けると見分けにくいため、N-01、N-02など別々の名前にしてください。

パソコンやChromebookのBluetooth一覧には古い名前が残る場合があります。NXT本体の表示で確認してください。必要な場合だけ、切断して登録し直してください。

## 確認状況

標準通信命令Set Brick Name（0x98）で変更し、Get Device Info（0x9B）で読み戻して照合します。BluetoothとUSBで共通処理を使用します。実行中には変更せず、停止命令も送信しません。読み取り失敗・変更失敗・名前の不一致は完了として扱いません。

自動テストと未接続時のブラウザ表示を確認済みです。実機での名前変更・電源再投入後の保存・Chromebookの一覧表示の更新は未確認です。

参考：
- [LEGO公式NXTマニュアル：本体名](https://www.lego.com/cdn/product-assets/product.bi.core.pdf/4589647.pdf#page=21)
- [LEGO NXT通信仕様：Set Brick Name](https://ai.ia.agh.edu.pl/_media/pl%3Amindstorms%3Adokumentacja%3Aappendix_1-lego_mindstorms_nxt_communication_protocol.pdf#page=13)
