# Web 版 ZIP の作成（配布担当者向け）

リポジトリ直下で Python 3.9 以降の `python animals-release/build_web.py 出力先ディレクトリ` を実行します。日英それぞれに Claude 通常チャット・Cowork 共通版、ChatGPT プラグイン版、Gemini スキル版の計6本を作成し、展開検査後に同名の ZIP を置き換えます。配布前に標準定義や同梱ファイルに個人の変更がないことを確認してください。

登録と実機確認は [日本語版](../animals-ja/WEB.md)・[英語版](../animals-en/WEB.md) を参照してください。形式の根拠は [Claude のカスタムスキル](https://support.claude.com/en/articles/12512198-how-to-create-custom-skills) と [OpenAI のプラグイン構成](https://developers.openai.com/plugins/build/plugins) です。

ChatGPT 版は [OpenAI のマニフェスト仕様](https://developers.openai.com/plugins/deploy/submission#manifest-fields) の Codex 形式を使います。開発者名と著者名は配布元の `tetradice` です。登録時に必要な表示項目やアイコンは、展開後の検査対象です。

## Gemini の配布内容

[Google のアップロード要件](https://support.google.com/gemini/answer/18977944?hl=ja) と [対応形式](https://support.google.com/gemini/answer/17094296?co=GENIE.Platform%3DDesktop&hl=ja) に合わせ、`animals-ja-gemini.zip` と `animals-en-gemini.zip` を作ります。各 ZIP は次の20ファイルです。

- 直下の `SKILL.md`、`WEB.md` と、元の LICENSE の内容を保った `LICENSE.txt`
- `personas/` の標準10体と `COMMON.md`
- `references/` の web、collaboration、cooperation、meeting、persona-format の Markdown
- 会議ログ用の `assets/meeting-meta.json`

1 ZIP に1スキル、100ファイル以下、展開後の合計100 MB未満、`SKILL.md` は10 MB未満です。名前は64文字以内、説明は1,024文字以内とし、YAML は単一行の name と description に限定します。Gemini ではスクリプトを同梱せず、手動の一覧取得と会議記録を使います。共通手順の見出しや文面を変更したら、`gemini.py` の切り替え箇所と生成済みの本文を両言語で照合してください。

## バージョンと配布物

ルートの `VERSION` と、ルート・日英それぞれの変更履歴の先頭に同じ版番号を記載します。ChatGPT 用マニフェストは `VERSION` から生成されます。公開時のタグ名は版番号の先頭に `v` を付けます。試用版を配った場合も、次の版番号はその番号より大きくします。

GitHub Actions はテストと生成を行います。プッシュと手動実行では6本をまとめた成果物を7日間保存します。リリースには中の ZIP を個別に添付し、ファイル名は変更しません。リリース公開とドキュメントのデプロイは自動実行されません。

## 配布前のテスト

```sh
python -B -m unittest discover -s animals-release -p test_web.py
```

既存の互換テストは次のコマンドで両言語を確認します。

```sh
node --test animals-ja/scripts/tests/compatibility.test.mjs animals-en/scripts/tests/compatibility.test.mjs
```

ZIP の検査は Web サービスへのアップロードやサブエージェントの起動を保証しません。上記の実機確認では、独立した作業の開始と応答を履歴で確認できた場合にだけ起動成功と判定してください。
