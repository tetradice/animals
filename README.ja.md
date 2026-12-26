# animals

[English](README.md) · 日本語

得意分野の違う10体の動物に、調査やレビュー、実装を頼める Agent Skill です。例えば、ウサギが予約フォームを試作し、ネコが初めて使う人の目線で操作を確認し、リスがテストを担当します。

## インストール

Claude Code と Codex では、使いたい言語を1つ選び、Node.js 22.20 以降の環境で対応するコマンドを実行します。

**日本語版**

```sh
npx skills add tetradice/animals --skill animals-ja -g -a claude-code -a codex
```

**英語版**

```sh
npx skills add tetradice/animals --skill animals-en -g -a claude-code -a codex
```

片方のツールだけで使う場合は、使わない方の `-a` とツール名を省きます。Node.js がなくても[手動で導入](animals-ja/README.md#導入)すれば3つのモードが使えます。会議の HTML レポートを作るには Node.js が必要です。

ChatGPT・Claude（Cowork を含む）・Gemini には、各サービス専用の ZIP を登録します。[日本語版の登録手順](animals-ja/WEB.md)・[英語版の登録手順](animals-en/WEB.md)・[ソースから ZIP を作る手順](animals-release/WEB.md)を参照してください。

## 最初の依頼

新しいセッションで Codex なら `$animals-ja`、Claude Code なら `/animals-ja` だけを送ると、動物の一覧と使い方が表示されます。メニューの直後には、次の例をそのまま送れます。

| モード | 依頼の例 |
| --- | --- |
| 課題解決 | READMEを手分けしてレビューして。まだ修正しないで |
| 会議 | 会議 予約に会員登録を必須にするか検討して |
| 指名 | ウサギ 予約フォームを試作して |

スキル名で課題解決モードを始めると、同じセッションでは別の課題にも引き継がれます。終えるときは「課題解決モードを解除して」と伝えてください。サブエージェントへの分担ができるかは利用環境によって異なります。

[日本語版の使い方](animals-ja/README.md) ・ [英語版の使い方](animals-en/README.md) ・ [公式ドキュメント](https://docs.inazumaapps.info/animals/ja/) ・ [会議レポートの例](https://docs.inazumaapps.info/animals/ja/samples/meeting-report.html) ・ [変更履歴](CHANGELOG.md) ・ [CC0 1.0 Universal](LICENSE)
