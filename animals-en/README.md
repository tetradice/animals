# animals-en

**Ask "Animals, which login method should we use?" or "Build this screen."**

animals-en is an Agent Skill for Codex, Claude Code, and Antigravity. Each animal has its own strengths and priorities.

[Documentation (Japanese)](https://docs.inazumaapps.info/animals/ja/) · [Quick start (Japanese)](https://docs.inazumaapps.info/animals/ja/quickstart) · [Changelog](CHANGELOG.md)

## Getting started

### In a browser

Follow the [Web installation, updates and checks](WEB.md) guide to install the ZIP. Type the shortcut for your service, select `animals-en` from the suggestions and add your request.

[ChatGPT](https://github.com/tetradice/animals/releases/latest/download/animals-en-chatgpt.zip) · [Claude / Cowork](https://github.com/tetradice/animals/releases/latest/download/animals-en-claude.zip) · [Gemini](https://github.com/tetradice/animals/releases/latest/download/animals-en-gemini.zip)

| Service | Shortcut | Notes |
| --- | --- | --- |
| Claude (regular chat) | `/animals-en` | Cowork uses the same ZIP. |
| ChatGPT | `@animals-en` | You can also search by name via **+**. |
| Gemini | `@animals-en` or `/animals-en` | The shortcut varies by interface. Use Task for delegation if available. |

### On your computer

With Node.js 22.20 or later, you can install `animals-en` for all projects in Claude Code, Codex, and Antigravity from [tetradice/animals](https://github.com/tetradice/animals). Omit the `-a` option and name for any tool you don't use.

```shell
npx skills add tetradice/animals --skill animals-en -g -a claude-code -a codex -a antigravity
```

Without Node.js, use the [manual installation steps](#installation) with a checkout containing this folder.

In a new session, send `/animals-en` in Claude Code and Antigravity or `$animals-en` in Codex to see the menu, examples, and list of animals.

### The menu and three modes

On the web, use the shortcut for your service above and select the skill or plugin. For meetings and conversations with one animal, address the animals directly without typing the skill name in your request.

| How to start | What to enter or select |
| --- | --- |
| 📋 Show instructions and the list of animals | Codex: Send only `$animals-en`<br />Claude Code / Antigravity: Send only `/animals-en`<br />Web: Select `animals-en` and send without a request |
| 🐾 Solve a problem (default) | Codex: `$animals-en Compare login methods and recommend one`<br />Claude Code / Antigravity: `/animals-en Compare login methods and recommend one`<br />Web: Select `animals-en` and send `Compare login methods and recommend one` |
| 💬 Hold a meeting | `Animals, hold a meeting to discuss login methods` |
| 🐰 Pick one animal | `Rabbit, build a login screen` |

In the [local Antigravity App and CLI](https://antigravity.google/docs/skills/), type `/animals-en` in the prompt box. We verified invocation in Antigravity with the Japanese edition (`/animals-ja`). We haven't tested each mode separately ([support status in Japanese](https://docs.inazumaapps.info/animals/ja/installation/agents)).

**Once you start problem-solving mode by skill name, you can leave the name out even for new tasks in the same session.** Say "turn off problem-solving mode" to stop.

You can also omit the skill name in the message immediately after the menu.

**Problem-solving mode** covers questions, advice, research, analysis, proposals, writing, implementation, and verification. The main agent chooses animals as needed, divides the work, and brings the results together. You can also specify who does what and how to proceed.

For example, two animals reviewing a film festival app's button and confirmation message might report back like this.

> **🐱 Cat**\
> If I tap "Register", do I get a seat too? I'll check whether someone opening the app for the first time could tell from the button alone.
>
> **🦚 Peacock**\
> "Process complete" feels a little cold, and it sounds as if I've booked a ticket. I like "Added to your schedule" because it puts my choice front and center.

**Meeting mode** brings out each animal's perspective. Two animals might agree that registration should be optional. One wants to make first use easier, while the other worries about maintaining accounts. They will have different questions to investigate next.

**Single-animal mode** lets you keep talking to one animal. Try "Rabbit, can you speed this up?"

This guide is for users. Agents start with [SKILL.md](SKILL.md) and read only the files they need.

## Standard animals

All ten animals (AI personas) can be chosen automatically or by name. Problem solving matches skills to the task. Meetings bring together different perspectives relevant to the topic.

| Animal | Strengths in problem solving | Questions in meetings |
| --- | --- | --- |
| 🐰 Rabbit | Design, implementation, prototypes, automation, maintainability | Can we build it and keep it easy to change? |
| 🦉 Owl | Research, comparisons, log analysis, root causes | What evidence supports the facts and causal claims? |
| 🦅 Steller's Sea Eagle | Consistency with existing designs and behavior, impact analysis | How will this affect existing users and integrations? |
| 🐿️ Squirrel | Testing, aggregation, reconciliation, checking calculations | Have we covered the requirements and defined when we're done? |
| 🐱 Cat | First-use checks, clearer instructions and error messages | Can people use it easily and confidently? |
| 🦁 Lion | Comparing strategies, prioritizing, reviewing scope | Is the outcome worth the investment and aligned with the goal? |
| 🐍 Snake | Checking misuse, unexpected actions, and failure cases | What happens if our assumptions fail? |
| 🦚 Peacock | UI design, naming, copywriting | Does the experience feel engaging and consistent? |
| 🐦‍⬛ Crow | Reframing problems and proposing alternatives | Could we look at this problem differently? |
| 🦊 Fox | Competitor analysis, pricing, promotion | Will customers choose it and can the business sustain it? |

If you're unsure whom to ask, start with the task alone. You can also name a team or choose one animal for advice.

## Installation

### 1. Place the skill manually (skip if installed with `npx skills`)

Clone a repository containing `animals-en` and link its `animals-en` directory into each tool's skill directory. Copying also works. Replace `<clone-path>` below with the actual location; install only for the tools you use.

Windows (PowerShell):

```powershell
New-Item -ItemType Directory -Force "$env:USERPROFILE\.agents\skills", "$env:USERPROFILE\.claude\skills", "$env:USERPROFILE\.gemini\config\skills" | Out-Null
# Codex
cmd /c mklink /J "%USERPROFILE%\.agents\skills\animals-en" "<clone-path>\animals-en"
# Claude Code
cmd /c mklink /J "%USERPROFILE%\.claude\skills\animals-en" "<clone-path>\animals-en"
# Antigravity
cmd /c mklink /J "%USERPROFILE%\.gemini\config\skills\animals-en" "<clone-path>\animals-en"
```

On macOS and Linux, replace `<clone-path>` with the absolute path to the repository, such as `/Users/me/animals`.

```sh
mkdir -p ~/.agents/skills ~/.claude/skills ~/.gemini/config/skills
ln -s "<clone-path>/animals-en" ~/.agents/skills/animals-en          # Codex
ln -s "<clone-path>/animals-en" ~/.claude/skills/animals-en          # Claude Code
ln -s "<clone-path>/animals-en" ~/.gemini/config/skills/animals-en   # Antigravity
```

### 2. Add global instructions (recommended)

To make animal-name invocation more reliable, add this to the file for each tool you use: `~/.codex/AGENTS.md` (Codex), `~/.claude/CLAUDE.md` (Claude Code), or `~/.gemini/GEMINI.md` (Antigravity).

```markdown
## Animals (animals-en)

Use Agent Skill `animals-en` for "Animals, ..." or "I'll leave it to the animals", requests addressed to an animal such as Rabbit, meetings or shared work between animals, explicit problem-solving or meeting mode requests, and management of animal definitions. Once problem-solving mode starts by skill name, keep using it for other tasks in this session until explicitly cleared. Mere mentions of animal or mode names do not activate it.
```

### 3. Check

Start a new session and send `$animals-en` in Codex or `/animals-en` in Claude Code and Antigravity. With no custom definitions, you should see the ten standard animals.

### Optional settings

#### Node.js

**All three modes and management of custom animals work without Node.js.** Meeting statements and conclusions are saved either way.

| Feature | Without Node.js | With Node.js |
| --- | --- | --- |
| Listing, selecting, and managing animals | The agent reads definitions directly | The script lists definitions and checks formatting and duplicate names |
| Saving meetings | The agent prepares the directory and participant details | The script initializes the meeting |
| HTML reports | Unavailable | Rendering counts participants, rounds, and messages and checks for missing records |

Node.js 22, 24, and 26 are supported. No external npm packages or build step are needed. You can install Node.js later and ask "Turn the last meeting into HTML" to generate a report from saved logs.

#### Direct communication in Claude Code

Meetings work with the main agent relaying messages. To let participants talk directly, enable experimental Agent Teams in `~/.claude/settings.json`.

```json
{ "env": { "CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS": "1" } }
```

## Updates

For a global installation with `npx skills`, check for updates with `npx skills check -g` and update with `npx skills update animals-en -g`. To target only the current project, run `npx skills check -p` and `npx skills update animals-en -p` in its directory. Omitting the scope can also include global skills.

For a manual installation, run `git pull` in the clone, or replace the `animals-en` folder if installed by copying. Custom animals and meeting logs live outside the skill and survive updates. The skill ignores legacy `category` values, so animals previously marked `sub` are eligible for automatic selection. If a definition lacks `work` or `meeting`, the agent uses its summary or other available guidance.

## Examples

| Purpose | Request |
| --- | --- |
| Usage help | "How do I use animals-en?" |
| Show capabilities | Send only `/animals-en` (Claude Code) or `$animals-en` (Codex) for the overview, list of animals, and examples |
| Single-animal mode | "Rabbit, investigate how to speed up this process" |
| Selected animal | "Which animal is selected?" |
| Clear selection | "Clear my selection" |
| Independent reviews | "Steller's Sea Eagle and Cat, each review this screen" |
| Assign stages | "Rabbit designs and implements, Steller's Sea Eagle reviews, and Squirrel tests" |
| Problem-solving mode | "Animals, implement CSV export" or "Animals, check this design document" |
| Meeting | "Everyone, meet about...", "Rabbit and Steller's Sea Eagle, discuss this", "Lion and Fox, talk this through" |
| Meeting without discussion | "Hold a meeting and just collect everyone's opinions" |
| Choose some participants | "Include Snake in the meeting" (usually two to four animals including Snake, chosen by topic) |
| List | "List the animals" |
| Add | "Add a persona that scrutinizes legal risks", "Create an accounting perspective for this project" |
| Edit or delete | "Change Rabbit's definition to emphasize test automation", "Delete the Turtle I added" |
| Choose | "Which animal should I ask for this task?" |

### Problem-solving mode (default)

Give the skill a task and the main agent will explain how the animals will divide it as needed. If you ask only for investigation or advice, the work ends with findings or a proposal. To hear the animals discuss it, say "Animals, hold a meeting about this."

- `$animals-en Investigate why search has slowed down` gives you the cause and supporting evidence. Fixes wait for your request.
- `$animals-en Just collect everyone's opinions` gathers independent views and compares them without creating a meeting log.
- `$animals-en Problem solving — have Rabbit find the cause` delegates the investigation to Rabbit without changing whom you're talking to.
- "Have Steller's Sea Eagle and Cat review this" gets two independent reviews. You'll see who raised each point, where they agree or differ, and a recommendation. No extra reviews, edits, or mini-meetings follow unless requested.
- "Rabbit implements, then Steller's Sea Eagle reviews" passes the result between those animals in order. Without a named implementer, the agent that did the design usually implements it.
- "Divide the investigation among the animals" matches assignments to strengths. If you list names, only those animals participate. Say "include Snake too" to let the main agent choose the others.

Multiple instances of one animal can work independently. Try "Have three Rabbits investigate the frontend, API, and database separately." Reports distinguish them as 🐰 Rabbit (1), 🐰 Rabbit (2), and so on.

When you leave the approach open, animals may hold a mini-meeting to resolve a difficult decision. Reports and remarks appear in chat as the main agent receives them. Mini-meetings save no logs or HTML. Interim work reports are available in Claude Code with Agent Teams enabled. Otherwise each worker reports at completion.

Requests for parallel work or collaboration also use problem-solving mode.

#### Continue with other tasks

Starting problem-solving mode with `$animals-en` (Codex) or `/animals-en` (Claude Code and Antigravity) keeps it active in the session until you clear it. This also applies when you enter the mode immediately after the menu.

| Messages in one session | What happens |
| --- | --- |
| `$animals-en Compare login methods and recommend one` | Starts problem-solving mode |
| `Translate the README into English` | Continues problem-solving mode with fresh assignments |
| `Turn off problem-solving mode` | Ends problem-solving mode |
| `Proofread this paragraph` | Normal response, or the selected animal if any |

"Exit problem-solving mode" also works. The setting ends with the session. If you start with "Animals, ..." alone, the mode applies only to that task and its follow-ups.

The main agent may handle simple tasks alone when you leave assignments open. Involving multiple animals can increase time and token usage.

### Meeting mode

- **Opinion collection.** `Animals, hold a meeting and just collect everyone's opinions` asks each animal for ideas before seeing the others' answers.
- **Discussion.** "Have Rabbit and Cat talk it over" lets them question and challenge each other. The moderator shows what mattered to each, what emerged from their exchange, and any differences that remain.

Both formats save a meeting log. Asking for advice or consideration alone doesn't start a meeting. Ask the animals to meet or specify an exchange between them.

During problem solving you can say "Hold a meeting on this point." Continue discussing the same topic without another invocation. Afterward, "Implement that approach" switches to problem-solving mode.

### Single-animal mode

- Say "I'd like Rabbit's advice" to talk to one animal. The main agent answers as that animal without starting a subagent.
- The problem-solving setting survives meetings and animal selection. If both are active, the most recent choice takes priority. For example, after selecting Rabbit during problem solving, say "clear my selection" to return to problem solving. Say "back to normal" to clear both.

### Behavior to know

- **An animal name in an unrelated request does not call that animal.** "Make a lion icon" is an ordinary request. The agent asks only when the context is ambiguous.
- **Everyone means all effective animals.** That includes ten standard animals and your custom animals, counting overrides with the same `id` once. Automatic meeting selection usually picks two to four participants, or four to six for a broad range of perspectives.
- **Concurrency limits vary by environment.** If the group cannot run all at once, the agent gathers independent reviews and opinions in batches. In discussions, the moderator relays messages between participants.
- **Definitions change only on explicit requests.** "From now on..." affects the current conversation; ask to change the definition to make it persistent.
- **Meetings take time and usage.** One agent per participant and three rounds by default. Choose two to four participants for lighter meetings. Breadth-only topics use one-round opinion collection. Participant, round, and message counts are recorded in `meta.json` `stats` when an HTML report is generated.
- **With Node.js, request an HTML report during or after a meeting.** Ask “Hold a meeting and generate an HTML report” or “Turn the last meeting into HTML.” The agent provides the full `report.html` path and a `file:///` URL.

### Meeting length

Ask for standard (default), extended, or thorough discussion to adjust depth and exchanges.

| Length | Total rounds | Discussion rounds | Messages per person per discussion round | Total discussion messages per person |
| --- | --- | --- | --- | --- |
| Standard | 3 | 1 | 4 | 4 |
| Extended | 4 | 2 | 6 | 12 |
| Thorough | 5 | 3 | 8 | 24 |

Total rounds include initial and final opinions. Outgoing questions, objections, additions, and answers each count as a message; initial/final opinions and moderator progress reports do not.

- **Standard:** examine the main questions and objections.
- **Extended:** examine questions and objections, then reconsider answers and compare alternatives.
- **Thorough:** challenge assumptions and evidence, examine alternatives and failure conditions, then recheck disagreements and conclusions.

Caps are not quotas: once the planned perspectives are covered and issues are exhausted, proceed to final opinions. Longer meetings use more time and usage. An explicit round count overrides the table, with the selected length's message cap (four if unspecified). Opinion collection has one round. See [meeting rules](references/meeting.md).

## Managing animals

### Adding a custom persona

Ask to add a persona emphasizing the values you want. The agent compares existing personas and proposes an animal name with a matching emoji and distinct decision criteria. Unless already specified, it asks whether to save the persona for this project or all your projects.

You may also write files directly using [the animal definition format](references/persona-format.md).

Each standard animal has a “Representative remarks” section illustrating how it thinks and speaks. This section is optional for custom animals.

Set `display_order` in a custom animal’s frontmatter to position it in menus and lists. For example, `display_order: 15` places it between Rabbit (10) and Owl (20). Animals without a number appear last. Display order does not affect automatic selection.

### Scopes and storage

| Scope | Location | Use |
| --- | --- | --- |
| Project | `<project-root>/.agents/animals-en/personas/` | Project-specific definitions |
| User | `~/.agents/animals-en/personas/` | Available across projects |
| Standard | `<SKILL_DIR>/personas/` | Bundled definitions |

Codex, Claude Code, and Antigravity share these locations. For the same fixed ID/filename, project > user > standard; the highest file replaces the entire lower definition. Lists show effective scope and overrides.

To customize a standard animal, copy its file with the same filename into project/user scope and edit it, or ask the agent to change its definition. To guide automatic selection, set `work` in the override to the tasks you want to assign and `meeting` to the perspectives you want in discussions. Deletion requires confirmation of scope and file; bundled definitions cannot be deleted.

To share animals with your team, commit the project’s animal definitions. To keep them private, add `.agents/animals-en/personas/` to the project's `.gitignore`.

## Meeting logs

Each meeting creates `~/.agents/animals-en/meetings/<datetime>-<topic>/` with `raw/` original messages and `meta.json` metadata and conclusions. The agent creates `report.html` there only on request.

Logs live outside the skill and project repository because they may contain private project information. A generated `.gitignore` ignores all contents of `meetings/` if the home directory is tracked in Git. Review contents before sharing.

## Files

- `SKILL.md`: entry point, rules, and routing table.
- `README.md`, `CHANGELOG.md`, `LICENSE`: usage, history, and the MIT License.
- `personas/COMMON.md`, `personas/<id>.md`: shared rules and standard definitions.
- `references/persona-format.md` and `references/persona-management.md` cover definitions and management.
- `references/collaboration.md` covers shared subagent rules. `references/cooperation.md` and `references/meeting.md` describe problem solving and meetings.
- `references/codex.md` and `references/claude-code.md` cover tool-specific operations.
- `assets/meeting-meta.json` provides the meeting template for use without Node.js.
- `assets/meeting-template.html`: report template.
- `scripts/personas.mjs`, `scripts/meeting.mjs`: list animals, start meetings, and generate reports.
- `scripts/tests/`: compatibility tests requiring only Node.js.

The skill loads animal definitions dynamically. You can add or delete animals without editing `SKILL.md` or scripts.

## Switching from the original animals

Update skill links, global instructions, and invocation names to `animals-en`. The Japanese version is a separate skill, `animals-ja`.

Data is not migrated automatically. To reuse custom definitions, copy project/user `.agents/animals/personas/` files to the corresponding `.agents/animals-en/personas/`, preserve IDs/filenames, and translate names and text to English. Copy user `.agents/animals/meetings/` to `.agents/animals-en/meetings/` to retain past logs; past content is not translated automatically. Check for existing destination files before copying, and keep the originals until verified. The Japanese and English versions have separate storage.

## License

This skill is available under the [MIT License](LICENSE). Include the copyright and permission notices in all copies or substantial portions of the software.
