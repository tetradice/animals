# animals

English · [日本語](README.ja.md)

Give a task to a team of ten animal personas, invite a few to a meeting, or ask one for advice. For example, Rabbit can build a prototype, Cat can check whether the controls make sense to a first-time user, and Squirrel can test the result.

## Install

For Claude Code and Codex, choose one skill. With Node.js 22.20 or later, run the command for your preferred language.

**English**

```sh
npx skills add tetradice/animals --skill animals-en -g -a claude-code -a codex
```

**Japanese**

```sh
npx skills add tetradice/animals --skill animals-ja -g -a claude-code -a codex
```

For just one tool, omit the other tool's `-a` flag and name. You can also [install manually](animals-en/README.md#installation) and use all three modes without Node.js. HTML meeting reports require Node.js.

For ChatGPT, Claude (including Cowork), and Gemini, see the Web setup instructions in [English](animals-en/WEB.md) or [Japanese](animals-ja/WEB.md). The [packaging guide](animals-release/WEB.md) explains how to build the ZIPs from this checkout.

## Try it

In a new session, send `$animals-en` in Codex or `/animals-en` in Claude Code. When the menu appears, try one of these requests.

| Mode | Example |
| --- | --- |
| Problem solving | Split up the work and review this README. Leave the file unchanged. |
| Meeting | Meeting — discuss whether to require an account for reservations. |
| One animal | Rabbit, prototype the reservation form. |

When you start problem-solving mode by skill name, it stays active in that session until you say “turn off problem-solving mode”. Delegation depends on the host's support for subagents.

[English guide](animals-en/README.md) · [Japanese guide](animals-ja/README.md) · [Sample meeting report in Japanese](https://docs.inazumaapps.info/animals/ja/samples/meeting-report.html) · [Changelog](CHANGELOG.md) · [CC0 1.0 Universal](LICENSE)
