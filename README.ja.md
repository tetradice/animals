# animals

[English](README.md) · 日本語

動物10体に、調査や実装、レビューを頼める Agent Skill です。例えば「閲覧専用の共有リンクを作って、ヘビとネコにレビューを頼んで」と伝えると、ヘビはデータの公開範囲を、ネコはリンクを開く人の使いやすさを確認します。

![共有リンクの実装後、ヘビとネコが並行してレビューを開始した画面](docs/images/parallel-start.png)

[10体の得意分野](animals-ja/README.md#標準の動物) ・ [レビュー結果の例](https://docs.inazumaapps.info/animals/ja/usage/work#parallel)

## Codex・Claude Code・Antigravity で使う

Claude Code・Codex・Antigravity では、使いたい言語を1つ選び、Node.js 22.20 以降の環境で対応するコマンドを実行します。

**日本語版**

```sh
npx skills add tetradice/animals --skill animals-ja -g -a claude-code -a codex -a antigravity
```

**英語版**

```sh
npx skills add tetradice/animals --skill animals-en -g -a claude-code -a codex -a antigravity
```

使わないツールは、対応する `-a` とツール名を省きます。Node.js がなくても[手動で導入](animals-ja/README.md#導入)すれば3つのモードが使えます。会議の HTML レポートを作るには Node.js が必要です。

## ブラウザーで使う

サービスと言語に合う ZIP を1つ選び、展開せずに登録します。初回リリースの公開後にダウンロードできます。

| サービス | 日本語版 | 英語版 |
| --- | --- | --- |
| ChatGPT | [animals-ja-chatgpt.zip](https://github.com/tetradice/animals/releases/latest/download/animals-ja-chatgpt.zip) | [animals-en-chatgpt.zip](https://github.com/tetradice/animals/releases/latest/download/animals-en-chatgpt.zip) |
| Claude / Cowork | [animals-ja-claude.zip](https://github.com/tetradice/animals/releases/latest/download/animals-ja-claude.zip) | [animals-en-claude.zip](https://github.com/tetradice/animals/releases/latest/download/animals-en-claude.zip) |
| Gemini | [animals-ja-gemini.zip](https://github.com/tetradice/animals/releases/latest/download/animals-ja-gemini.zip) | [animals-en-gemini.zip](https://github.com/tetradice/animals/releases/latest/download/animals-en-gemini.zip) |

[日本語版の登録・更新手順](animals-ja/WEB.md) ・ [英語版の登録・更新手順](animals-en/WEB.md) ・ [ソースから ZIP を作る](animals-release/WEB.md)

## 最初の依頼

新しいセッションで Codex なら `$animals-ja`、Claude Code と Antigravity なら `/animals-ja` だけを送ると、動物の一覧と使い方が表示されます。メニューの直後には、次の例をそのまま送れます。

| モード | 依頼の例 |
| --- | --- |
| 課題解決 | READMEを手分けしてレビューして。まだ修正しないで |
| 会議 | 動物たちで予約に会員登録を必須にするか会議して |
| 指名 | ウサギ、予約フォームを試作して |

スキル名で課題解決モードを始めると、同じセッションでは別の課題にも引き継がれます。終えるときは「課題解決モードを解除して」と伝えてください。サブエージェントへの分担ができるかは利用環境によって異なります。

[日本語版の使い方](animals-ja/README.md) ・ [英語版の使い方](animals-en/README.md) ・ [公式ドキュメント](https://docs.inazumaapps.info/animals/ja/) ・ [会議レポートの例](https://docs.inazumaapps.info/animals/ja/samples/meeting-report.html) ・ [変更履歴](CHANGELOG.md) ・ [MITライセンス](LICENSE)
