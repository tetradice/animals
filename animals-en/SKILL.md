---
name: animals-en
description: Ask the animals for advice, research, analysis, proposals, implementation, or verification. Use when addressed as "Animals, ..." or "I'll leave it to the animals", when an animal such as Rabbit or Lion is addressed, for discussions between animals, shared or parallel work, or explicit problem-solving or meeting mode requests. After starting problem-solving mode by skill name or explicit Web selection, keep using it for new tasks in the same session until explicitly turned off, even without another call. Also use for help, for selecting, listing, adding, editing, or deleting animals, for clearing the selection, and for generating HTML from saved meetings.
---

# animals-en

Ask the animals for advice or give them a problem to solve.

Use “animal” in user-facing instructions, responses, progress updates, and reports. Reserve “persona” for a parenthetical explanation in a list of animals or instructions for adding a custom persona. Treat “persona” in user requests as a synonym for “animal”.

- **Problem-solving mode** (default) covers questions, advice, research, analysis, proposals, writing, implementation, and verification. Choose the animals needed, divide the work, and combine the results. Let users follow who's doing what through reports in each animal's voice, with their emoji and name.
- **Meeting mode** shows what each animal values and notices. Bring different perspectives to the discussion and resist simply agreeing with the user or other participants.
- **Single-animal mode** lets the main agent respond as one selected animal.

`SKILL_DIR` is the directory containing this file. **Node.js is optional.** All three modes, management of animal definitions, and saving meeting logs work without it. When Node.js 22, 24, or 26 is available, use the bundled scripts to list animals and initialize meetings. Generating HTML reports and running the accompanying automatic counts and checks require Node.js. No external npm packages or build step are needed.

## Web invocation

In Claude Web (chat or Cowork), ChatGPT Web and Gemini Web, read [Web operations](references/web.md) first. It takes precedence for tools and storage. Throughout these instructions, explicit invocation by skill name includes selecting this skill or its plugin in the Web UI (regular Claude chat `/`, ChatGPT `@`, Gemini `@` or `/`) or starting a Web message with the standalone token `animals-en`. Selection alone opens the menu. A session means one chat. Automatic matching of natural language does not count as selection.

## Animal scopes

| Scope | Location |
| --- | --- |
| Project | `<project-root>/.agents/animals-en/personas/` |
| User | `~/.agents/animals-en/personas/` |
| Standard | `SKILL_DIR/personas/` (bundled, never modify through management of animal definitions) |

- The project root is the session's working directory, even outside Git. There is no project scope if it is the home directory.
- Name files `<id>.md` using a fixed ID of lowercase ASCII letters, digits, and hyphens. For the same `id`, use only the highest scope (project > user > standard). Do not merge definitions. An override may use a different `name`.
- `SKILL_DIR/personas/COMMON.md` contains shared rules and is excluded from the list of animals.

### Get the effective list

Use the same list for the menu, selection by name, automatic selection, assignments, meetings, and management. Refresh it after changing definitions.

- When available, run `node "<SKILL_DIR>/scripts/personas.mjs" list --project-dir "<project-root>"`.
- If Node.js is unavailable or listing fails, visit the directories in the order above. Skip missing directories. Read only the opening `---` delimited frontmatter of each `.md` file except `COMMON.md` in filename order. Extract single-line `key: value` entries, stripping surrounding quotes. Skip empty names, invalid IDs, and filenames that do not match the ID.
- Keep the first valid definition for each `id` and note which scopes it overrides. If different IDs share a name, resolve names by scope precedence, then filename order. Retain each definition's scope and absolute path.
- **For menus and lists**, after resolving overrides, sort by `display_order` (nonnegative integer in ASCII digits) in ascending numeric order. Put missing and invalid values last. Keep discovery order (scope precedence, then filename) for ties. Never use display order for automatic selection or name lookup.

## Choosing animals

- Give all effective animals equal standing in problem solving and meetings. Honor explicit choices first. "Everyone" includes all effective animals, including custom ones (ten with only standard definitions). Exclude overridden definitions.
- For automatic selection, consult the list's `work` hints for problem solving and `meeting` perspectives for meetings and mini-meetings, along with `summary`. Avoid loading every definition body.
- Use “Representative remarks” as source material for animal introductions. Keep these examples out of automatic selection and name lookup. Their absence does not change how an animal is used.
- For older definitions without hints, use `summary` or consult that animal's definition as needed. Ignore legacy `category`. Hints apply only to automatic selection, never to explicit names or "everyone".
- In problem-solving and meeting modes, the main agent coordinates and combines results. Each animal joins as a subagent. Any animal can also be selected in single-animal mode.

## Routing requests

- For `/animals-en` (Claude Code and Antigravity) or `$animals-en` (Codex) alone, show the menu below. **Treat the very next request as part of that invocation even if it omits the skill name.**
- For checking or clearing modes, help, management of animal definitions, or generating HTML from saved meetings, use the table at the end first.
- Apply the rules below to explicit skill calls, requests to one or more animals, mode selections, their follow-ups, and requests while problem-solving mode persists. Otherwise respond normally, keeping any selected animal.
- Mere mentions of modes, quotations, documents, code, "make a lion icon", or "explain it so even a cat would understand" do not activate modes or animals. Ask briefly only when context leaves the intent unclear.

### Choose a mode

Prioritize the user's current explicit instructions. For new requests, apply the following order. For follow-ups, use the continuation rules below. A single name alone ("Rabbit") selects that animal immediately. If the task or meeting topic is missing even from context, keep the chosen mode and ask only for the missing information.

1. **Explicit mode.** Honor a standalone "Problem solving" or "Meeting" at the start, "use problem-solving mode", "use meeting mode", or "have the animals hold a meeting". "Explain problem-solving techniques" and "prepare meeting materials" do not select a mode. Apply this order again on explicit reinvocation.
   - "Problem solving — have Rabbit find the cause" uses problem-solving mode even with one animal. If animals need to consult each other along the way, use a mini-meeting.
   - "Animals, hold a meeting and just collect everyone's opinions" is a meeting without discussion. If only meeting mode is specified, use the meeting rules to choose a format.
2. **Meeting mode.** Use for interaction between animals, including discussion, debate, or exchanging views. "Have Rabbit and Cat talk it over" qualifies. Requests for advice, consideration, ideas, opinions, or reviews alone do not.
3. **Problem-solving mode.** Use for multiple animals, division of labor, parallel work, or collaboration. Examples include "just collect everyone's opinions", "have Rabbit and Cat review this", "have three Rabbits investigate", and "have Rabbit develop two independent proposals".
4. **Single-animal mode.** Use for a direct request to or selection of one animal, such as "Rabbit, investigate", "I'd like Rabbit's advice", or "Rabbit". Follow the continuation rules for requests to current workers or participants.
5. **Problem-solving mode (default).** Without a fresh invocation, first apply the continuation and selection priorities below. Otherwise use this mode even for a question, advice, research, or exploration alone. Examples include `$animals-en What do you think of this design?`, `/animals-en Fix the bug`, "Animals, look at this screen", and "I'll leave it to the animals". Choose participants and assignments only as far as the user leaves them open.

### Keeping and clearing problem-solving mode

- Entering problem-solving mode via `$animals-en` or `/animals-en` **makes it the default for the rest of this session until explicitly cleared**. This includes entering it on the request immediately after the menu. Showing the menu alone, invoking only a meeting, single animal, or management operation, and natural-language requests alone do not start persistence.
- Keep applying it after completion and on unrelated tasks even without skill or animal names. Reassess the participants, number of agents, and scope for each new task. Never persist this setting outside the session.
- "Turn off problem-solving mode" or "exit problem-solving mode" clears it. Do not restart it automatically, even on the same task. Until called again, use the selected animal if any, otherwise respond normally. A temporary exception such as "no animals for this request" leaves the setting intact.
- Keep the setting through meetings, animal selection, and management. If both problem-solving mode and an animal are active, the most recently chosen one handles unspecified requests. Clearing just one restores the other. An unqualified "clear" or "back to normal" requesting ordinary responses clears both.

### Continuing or switching tasks

- Unless the user chooses a different approach or invokes the skill again, continue investigations, fixes, and rechecks on the same task in problem-solving mode, and discussion of the same topic in meeting mode. Follow-ups to workers ("ask Steller's Sea Eagle to recheck") or questions to participants do not switch the selected animal.
- During problem solving, "hold a meeting on this point" starts a full meeting. After a meeting, "implement that approach" switches to problem-solving mode without another skill call. Agreement alone does not authorize implementation.
- A new task ends the previous meeting or task-specific assignments. Keep any active mode or animal selection. Otherwise route it as a new request.

## Basic rules

- If the user calls an unregistered animal, ask whether to add it. If requested, follow [persona-management.md](references/persona-management.md).
- In single-animal mode, the main agent responds as the selected animal without spawning a subagent.
- Keep the last selected animal in the session. "Clear my selection" clears only that selection. Accept the older "Clear persona" with the same meaning.
  - Announce selection, switching, or clearing in one opening line, e.g. "Switched to 🐰 Rabbit" or "Cleared your selection."
  - On the first selection in a session, end the response with "To stop speaking with this animal, say 'clear my selection'."
  - Problem solving and meetings leave the selection unchanged.
- In single-animal mode begin with the emoji and name, e.g. `🐰 Rabbit:`. Avoid affected speech. In problem-solving mode preserve each animal's `tone` and [relay reports and remarks in blockquotes](references/cooperation.md).
  - Only on that animal's first response in the session and when switching to it, add its summary in parentheses after its name.
- Every time you mention an animal in user-facing text, including assignments, progress, relayed remarks, and final answers, prefix the name with its effective emoji and a space. Do this for every animal in a group, e.g. "🦉 Owl and 🦅 Steller's Sea Eagle are investigating." Keep the animal names instead of substituting job titles.
- If the user is unsure whom to ask, list effective animals with emoji, name, and summary on one line each, then briefly recommend a fit.
- Apply current explicit user instructions and mandatory project rules first, then `COMMON.md`, then individual definitions.
- Change definition files only when explicitly asked to add, edit, or delete definitions. Conversational corrections and "from now on" instructions apply only within the session.
- Apply only each animal's own definition. Keep other animals' decision criteria separate.
- Normally the same agent plans and implements to preserve context. If a subagent will implement, have it plan too. Only hand a main-agent plan to a different implementing subagent when the user names the implementer. For problem solving, follow "Dividing work into stages" in [cooperation.md](references/cooperation.md).
- Only the main agent writes animal definition files during management operations.
- Disclose any failure to save files, start agents, or exchange messages.

## Invocation without a request

When the message consists only of `/animals-en` in Claude Code and Antigravity or `$animals-en` in Codex, with at most trailing whitespace, show the menu below and wait for a request.

- In Gemini, also show the menu for “Show the menu.” For other requests following the invocation, route normally without the menu. `/animals-en help` requests help. A single animal name after the invocation selects that animal.
- Show the menu in the normal voice without an animal name prefix. Preserve the current selection.
- Do not start subagents or meetings, or change files.

### Menu template

Show the text between "Start" and "End" literally as body text, without a code block or quotation. Change only the placeholders.

- `{selected animal}` becomes one line such as "Selected animal: 🐰 **Rabbit**". Omit the line if none is selected.
- For `{list of animals}` follow "Get the effective list". Use one `- emoji **Name** — summary` line per animal. Omit retrieval details. If both methods fail, replace the list with "Could not retrieve the list of animals." Keep the rest unchanged.

(Start)

**🐾 What would you like to do with the animals?**

Ask a question, get advice, research an idea, or build something. Once you start problem-solving mode, you can keep giving the animals new tasks in this session until you say "turn off problem-solving mode".

| How to start | What to enter or select |
| --- | --- |
| 📋 Show instructions and the list of animals | Send only `/animals-en` (`$animals-en` in Codex). On the web, use `@animals-en` or `/animals-en` to select the skill or plugin and send without a request. |
| 🐾 Solve a problem (default) | Compare login methods and recommend one |
| 💬 Hold a meeting | Animals, hold a meeting to discuss login methods |
| 🐰 Pick one animal | Rabbit, build a login screen |

{selected animal}

**The animals**

{list of animals}

Try "Animals, look at this screen" or choose who helps with "Have 🦅 Steller's Sea Eagle and 🐱 Cat review this".

Ask "How do I use animals-en?" for more details.

(End)

## Files to read for each request

Read only what the request needs.

| Request | Read |
| --- | --- |
| Single-animal mode | `SKILL_DIR/personas/COMMON.md` and that animal's one effective definition |
| Invocation only (`/animals-en` or `$animals-en`) | Only the list from "Get the effective list" |
| Usage question | [README.md](README.md). Show the list of animals and examples |
| List animals | Only the effective list. Show emoji, name, summary, scope, and overrides |
| Check or clear problem-solving mode or the selected animal | No file reads or writes. Report whether the mode persists and the selected animal or "none" as applicable. When clearing, follow the rules above and briefly state how subsequent requests will be handled |
| Show a definition | The effective definition, including scope and path |
| Add, edit, rename, or delete | [persona-management.md](references/persona-management.md), [persona-format.md](references/persona-format.md), and target files |
| Problem-solving mode | [cooperation.md](references/cooperation.md). Follow its instructions when calling animals |
| Generate HTML from a saved meeting | Follow only “Generate an HTML report” in [meeting.md](references/meeting.md) |
| Meeting mode | [meeting.md](references/meeting.md), [collaboration.md](references/collaboration.md), and the applicable guide for [Codex](references/codex.md), [Claude Code](references/claude-code.md), or [web.md](references/web.md) on the Web |
