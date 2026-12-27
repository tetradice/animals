# animals

English · [日本語](README.ja.md)

Give a task to a team of ten animal personas. Ask for a read-only sharing link, then have Snake check which data it exposes and Cat review the experience of opening it.

![A Japanese session showing Snake and Cat starting independent reviews of a sharing link](docs/images/parallel-start.png)

[Meet the ten animals](animals-en/README.md#standard-animals) · [See the review results in Japanese](https://docs.inazumaapps.info/animals/ja/usage/work#parallel)

## Install in Codex, Claude Code or Antigravity

Choose one language for Claude Code, Codex and Antigravity. With Node.js 22.20 or later, run the command for your preferred language.

**English**

```sh
npx skills add tetradice/animals --skill animals-en -g -a claude-code -a codex -a antigravity
```

**Japanese**

```sh
npx skills add tetradice/animals --skill animals-ja -g -a claude-code -a codex -a antigravity
```

Omit the `-a` flag and name for each tool you do not use. You can also [install manually](animals-en/README.md#installation) and use all three modes without Node.js. HTML meeting reports require Node.js.

## Use in a browser

Choose one ZIP and upload it without extracting it. Downloads become available with the first release.

| Service | English | Japanese |
| --- | --- | --- |
| ChatGPT | [animals-en-chatgpt.zip](https://github.com/tetradice/animals/releases/latest/download/animals-en-chatgpt.zip) | [animals-ja-chatgpt.zip](https://github.com/tetradice/animals/releases/latest/download/animals-ja-chatgpt.zip) |
| Claude / Cowork | [animals-en-claude.zip](https://github.com/tetradice/animals/releases/latest/download/animals-en-claude.zip) | [animals-ja-claude.zip](https://github.com/tetradice/animals/releases/latest/download/animals-ja-claude.zip) |
| Gemini | [animals-en-gemini.zip](https://github.com/tetradice/animals/releases/latest/download/animals-en-gemini.zip) | [animals-ja-gemini.zip](https://github.com/tetradice/animals/releases/latest/download/animals-ja-gemini.zip) |

[English setup and updates](animals-en/WEB.md) · [Japanese setup and updates](animals-ja/WEB.md) · [Build from source](animals-release/WEB.md)

## Try it

In a new session, send `$animals-en` in Codex or `/animals-en` in Claude Code or Antigravity. When the menu appears, try one of these requests.

| Mode | Example |
| --- | --- |
| Problem solving | Split up the work and review this README. Leave the file unchanged. |
| Meeting | Meeting — discuss whether to require an account for reservations. |
| One animal | Rabbit, prototype the reservation form. |

When you start problem-solving mode by skill name, it stays active in that session until you say “turn off problem-solving mode”. Delegation depends on the host's support for subagents.

[English guide](animals-en/README.md) · [Japanese guide](animals-ja/README.md) · [Sample meeting report in Japanese](https://docs.inazumaapps.info/animals/ja/samples/meeting-report.html) · [Changelog](CHANGELOG.md) · [MIT License](LICENSE)
