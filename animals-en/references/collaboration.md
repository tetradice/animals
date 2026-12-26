# Subagents in meeting and problem-solving modes

The main agent starts and coordinates personas and combines their results.

- Use the main agent's normal voice for progress and synthesis, even when a persona is selected. Always use `<emoji> <reporting name>` in text, e.g. "🐰 Rabbit (2) is checking." The main agent does not introduce itself as an animal.
- In problem-solving mode use the [relay format](cooperation.md) for quoted results, reports, remarks and summaries. The colon in the template below is internal in this mode. For quoted results in regular meetings, identify the speaker first, e.g. `🐰 Rabbit:`.
- For reviews, opinions, and evaluations, prohibit file edits except for saving meeting logs.
- Subagents must never run git commit or push. When needed, the main agent commits after the requested work and required reviews are complete.

## Starting and reusing a persona

- Normally use one agent per persona. Send follow-ups, fixes, and rechecks to the original worker.
- For multiple instances in problem-solving mode, follow "Calling animals" in [cooperation.md](cooperation.md). Meetings and mini-meetings allow at most one instance per persona. Meeting logs and `meeting.mjs` identify speakers by `id`.
- Give multiple instances separate tasks or verification perspectives. Keep them from editing the same file. Track each worker's communication address and reporting name.
- Normally use `id` as the address and unique names such as `usagi-2` and `usagi-3` for additional instances. Use "Rabbit" for one or "Rabbit (1)", "Rabbit (2)", etc. for several. If adding another later, relay future reports from the first as "(1)". Keep the original `id` and definition unchanged.
- Before restarting, stop the old agent or, if impossible, confirm it is unresponsive. Include its original statements and outputs verbatim in the restart instructions. Record the restart in `meta.json` `issues` for meetings or the final report otherwise.

## When concurrent slots are limited

- Check available slots when known. At capacity, avoid interrupting active workers or retrying until a slot opens.
- For independent reviews, research or opinions, start the remaining workers as slots free up. Supply the same premises without earlier opinions. Preserve the requested count and disclose batching.
- If participants cannot stay active together, use moderator relay. Resume each participant or follow the restart rules above with verbatim messages. Wait for all initial opinions before debate. For regular meetings record the method and events in `meta.json` under `mode` and `issues`.
- If no slot becomes available, identify missing participants and unfinished work. Never silently reduce the group or invent remarks.

## Subagent instruction template

Use generic subagents without persona-specific agent definitions. Where supported, start without inheriting main-agent history. Supply the necessary context in the instructions.

Take emoji, name, `id`, and effective definition path from "Get the effective list" in [SKILL.md](../SKILL.md). Without Node.js the main agent need only read frontmatter. Use the reporting name determined above. Meeting logs use `id` for `from` and `to`.

```text
Work as the persona "<emoji> <name>".
First read these two files and follow their policies, personality, and decision criteria.
- <absolute SKILL_DIR>/personas/COMMON.md
- <absolute path to this persona's effective definition>
Do not read other personas' files or edit persona definitions.
Explicit user instructions and project rules take precedence over the persona definition.
Do not run git commit or push. The main agent handles commits.

## Assignment
<Task, target files, premises, constraints, and output format>

## Report
Start your result with "<emoji> <reporting name>:". In all user-facing text, prefix every animal name with its emoji and a space. Identify any failures and anything you could not verify.
```

## Failures

- If startup, response, or file saving fails, state in the final report which persona's result is missing. Never infer it from other personas.
- If necessary, try restarting once following the procedure above. Report any continued failure.
