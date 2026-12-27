# animals-ja をブラウザーで使う

利用者の PC に開発環境や API キーは不要です。日本語版の ZIP を展開せずに一度登録します。登録項目が見つからない場合は、利用中のアカウントや組織でアップロードが許可されているか確認してください。

## Gemini Web

スキルの登録には、18歳以上で、Gemini にログインしている必要があります。

**分担には、利用できれば Task モードをおすすめします。** [Task の利用](https://support.google.com/gemini/answer/17094507?hl=ja)には個人の Google アカウントと履歴の有効化が必要で、地域による制限もあります。職場・学校のアカウントでは使えません。

同じアカウントとモデルでも、Chat で分担できなかった依頼を Task で試すと、動物ごとに別のサブエージェントを起動できることがあります。

1. [Gemini](https://gemini.google.com/) の「スキル」→「作成」→アップロードアイコンで [`animals-ja-gemini.zip`](https://github.com/tetradice/animals/releases/latest/download/animals-ja-gemini.zip) を展開せず選びます。「アップロード」後に内容を確認し、「作成」を押します。
2. メニューは通常の Chat でも確認できます。分担を試す場合は、入力欄の下に **Task** があれば選びます。`@animals-ja` と入力し、候補から `animals-ja` を選んで依頼を送ります。`@` で候補が出ない画面では `/animals-ja` を試してください。自動適用が有効なら「動物たち、パンの取り置き方法を考えて」でも呼び出せます。
3. [更新時](https://support.google.com/gemini/answer/17094296?co=GENIE.Platform%3DDesktop&hl=ja)は参照ファイルを含む新版 ZIP 全体を再アップロードします。別のコピーになった場合は旧版を無効にします。

**Chat でサブエージェントを起動できず、Task が使える場合**は、新しいチャットで **Task** を選び、`animals-ja` を選び直して同じ依頼を送ってください。分担できたかどうかは、実行履歴に担当ごとのタスクがあり、それぞれの報告が届いたかで確認できます。

### 新しいチャットで試す

1. 選択だけで送信するか「メニューを表示して」と入力し、標準10体が重複なく並ぶことを確認します。
2. 「ウサギ、会員登録なしでパンを取り置きできる仕様をレビューして」にはウサギだけが答えます。指名を終えるときは「指名を解除して」と伝えます。
3. 明示選択し「課題解決 ウサギとネコを別々のサブエージェントとして起動し、閉店まで取り置く案を独立に評価して」と送ります。履歴で2体の起動と各応答を確認します。委任できなければ制約を示し、メインが検討を続けます。
4. 「ウサギとネコで取り置き期限について議論して」で初回意見、相互検討、結論を確認します。未開催の場合はメインの論点整理と区別します。ログは保存・返却できる範囲に限り、HTML は生成しません。
5. 選択なしで「商品の並び順を考えて」と送ると課題解決が続きます。「課題解決モードを解除して」で解除します。新規チャットでの自然言語による自動適用だけでは別の課題まで続きません。

選択や前の指示が伝わらないときは再選択し、先頭に `animals-ja 課題解決` と明記してください。複数のスキルを選んだだけでは、独立した分担は確認できません。

## Claude と ChatGPT

- **[Claude](https://support.claude.com/en/articles/12512180-use-skills-in-claude)** ではコード実行とファイル作成を有効にし、Plugins → Add → Upload plugin で [`animals-ja-claude.zip`](https://github.com/tetradice/animals/releases/latest/download/animals-ja-claude.zip) を登録し、有効にします。旧画面は Customize → Skills → ＋ → Create skill → Upload a skill です。通常チャットと [Cowork](https://support.claude.com/en/articles/15520349-use-claude-cowork-on-web-desktop-and-mobile) で同じ ZIP を使います。
  - 通常チャットで `/animals` と入力し、候補から `animals-ja` を選びます。入力欄に `/animals-ja` と表示されたら、続けて依頼を書いて送ります。選択欄がない場合は「animals-ja を使ってメニューを表示して」と頼みます。
- **[ChatGPT](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt)** では Plugins → Add ZIP file で [`animals-ja-chatgpt.zip`](https://github.com/tetradice/animals/releases/latest/download/animals-ja-chatgpt.zip) を選びます。Install plugin が表示されたら押します。
  - 新しいチャットで `@animals-ja` と入力し、候補からプラグイン `animals-ja` を選んで依頼を送ります。入力欄の「＋」から名前を検索するか、「Plugins」から選ぶこともできます。
- **更新**は変更した定義などを先に手元に保存し、新しい ZIP を登録します。ChatGPT のコピーは自動更新されません。Upload new version が使える場合はそこから更新し、再登録した場合は旧版を無効にして新版を選びます。

## 新しいチャットでの確認

1. スキルだけを選んで送信します。空送信できない場合は `animals-ja` と入力します。メニューと標準10体が表示されます。
2. 「ウサギ、この案をレビューして。会員登録を任意にする案です」でウサギだけが答えます。「指名を解除して」で戻します。
3. スキルを選択し「課題解決 ウサギとネコを別々のサブエージェントとして起動し、会員登録を任意にする案を独立に評価して」と送ります。実行履歴で2件の起動とそれぞれの結果を照合し、比較を確認します。
4. 「ウサギとネコを別々のサブエージェントとして起動し、先ほどの案について討論して」で両者の初回意見、相互検討、結論を確認します。
5. 選択せず「商品一覧の並び順を検討して」と送り、課題解決モードが続くことを確認します。「課題解決モードを解除して」の後は通常応答に戻ります。別チャットで「動物たち、並び順を検討して」とだけ頼んでも、新しい課題にモードは引き継がれません。

[ChatGPT の分担](https://learn.chatgpt.com/docs/agent-configuration/subagents)には依頼ごとに明示が必要なことがあります。[Cowork](https://support.claude.com/en/articles/13345190-get-started-with-claude-cowork) を含め、起動できない環境では未実施の範囲を伝えます。発言の見た目だけでは起動を確認できません。通常会議のログは保存可能ならダウンロードし、必要な定義とともに手元に保管してください。HTML は対応する Node.js と同梱スクリプトが動く場合に限ります。
