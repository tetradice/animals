# Web operations

Use the [Web guide](../WEB.md) for installation, updates and invocation questions.

## Listing and selection

- Skip home and project discovery. Read bundled `personas/` using the manual listing procedure in [SKILL.md](../SKILL.md). Overlay only definitions explicitly supplied or registered in this chat. Manage changes in the chat and return edited definitions as files or text as needed. Do not promise persistence across chats.
- Use frontmatter for menus and lists. For a single selection the main agent reads `personas/COMMON.md` and that animal's definition and answers directly. Disclose inaccessible files and never guess definitions.

- **Gemini Web** — selection alone or “Show the menu” displays the menu and effective list including the ten standard animals. Never infer selection from automatic matching. If instructions are lost, suggest reselecting and starting with `animals-en Problem-solving mode`. Automatic matching alone does not start persistence across tasks.

## Problem solving and meetings

Follow [problem solving](cooperation.md) or [meetings](meeting.md) for procedure and reporting, and [shared rules](collaboration.md) for assignments, restarts and slot limits. Check capabilities and permissions in this chat regardless of product or plan.

- In Gemini, verify separate launches, individual instructions and identifiable results before relying on delegation. CLI or API features and selecting multiple skills prove none of these. Check launches, replies and mutual review separately. Identify missing or unverified work. Without delegation, continue problem solving as the main agent. State whether a meeting occurred and how far it got. Label the main agent's analysis separately.
  - If Gemini can't start subagents in Chat mode, explain the limitation and suggest “If Task is available, open a new chat, choose Task, select `animals-en` again and resend the same request.” If the mode is unknown, start the suggestion with “If you're using Chat, …” Skip this suggestion if already in Task or if Task is known to be unavailable.
- **Claude chat and Cowork** — use available subagent delegation to start a separate task per worker. Never assume Claude Code's Agent tool, Agent Teams or direct messaging.
- **ChatGPT** — delegate each assignment to a separate hosted subagent. Skip Codex commands. If explicit delegation is required and missing, show the original request with “Start each worker as a separate subagent” added. Mode persistence alone grants no extra permissions.

1. Include scope, premises and reporting instructions in the shared template. If workers cannot access the files, supply the full COMMON.md and individual definition and applicable instructions in place of paths. Keep other workers' answers out of independent first rounds. If inherited history exposes earlier answers, mark independent evaluation incomplete.
2. Check activity or tool results for each launch and reply separately. Unless direct communication is confirmed, relay verbatim through the moderator. Wait for all initial opinions before sending debate follow-ups to each worker. Without interim notifications, relay results as they arrive.
3. If launch, resumption or verification fails, disclose the limitation, missing or unconfirmed participants, and unfinished reviews or discussion. Use only real replies and continue feasible main-agent work. Never impersonate workers or invent consensus.

## Regular meeting records

Skip logs for mini-meetings. For each regular meeting use a fresh writable temporary location. Skip home setup and follow [manual initialization](meeting.md) without Node.js for `meta.json` and `raw/`. Without shared storage, have participants return statements for the moderator to save verbatim. If saving is unavailable, omit file-writing instructions, disclose the missing log and continue in chat.

Offer downloadable logs such as a ZIP or explain why delivery is unavailable.

The Gemini package has no HTML renderer. State which records were saved and delivered, and give conclusions and open issues in chat.

In other environments, only generate HTML with complete logs and the bundled `scripts/meeting.mjs render` on a supported Node.js runtime. Verify the output before attaching it. Report conclusions and open issues in chat even if rendering fails or is unavailable.
