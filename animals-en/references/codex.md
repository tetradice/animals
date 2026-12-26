# Running in Codex

Use Codex's built-in multi-agent tools with the default agent, not a persona-specific `agent_type`. The names below reflect November 2026; use equivalents if the available tools differ. Follow [meeting.md](meeting.md) or [cooperation.md](cooperation.md) for the active mode and [collaboration.md](collaboration.md) for agent handling. This file covers tool-specific operations only.

| Tool | Purpose |
| --- | --- |
| `spawn_agent` | Start a participant with the communication address (usually `id`, e.g. `usagi-2` for a second Rabbit) as `task_name`, `fork_turns: "none"`, and instructions in `message`. Omit `agent_type` |
| `send_message` | Message an existing agent without starting a new turn |
| `followup_task` | Send more work; starts a turn if the existing agent is idle |
| `wait_agent` | Wait for an agent update |
| `list_agents` | Inspect active agents |
| `interrupt_agent` | Interrupt a running turn |

## Problem-solving mode

- Launch independent assignments first and continue separate work as the main agent. Use `wait_agent` when results are needed. Wait for the preceding deliverable before assigning a dependent stage.
- Send follow-up instructions and corrections to the same agent with `followup_task`.
- No interim reporting method is specified for workers in Codex. Ask for the report in the final response as described in "Calling animals" in [cooperation.md](cooperation.md).

## Meetings

- Round 1: each participant returns its initial opinion as a final response to the moderator (main agent). Wait for all participants with `wait_agent`.
- Each discussion round: use `followup_task` to give each participant the round number, objective, message limit, all initial opinions, prior discussion highlights, and unresolved issues. In direct mode, participants communicate using `send_message` / `followup_task` and the `task_name` returned by `spawn_agent`. They wait for incoming messages with `wait_agent` (rough timeout: 120000 ms). Once their limit is reached or current issues are exhausted, they return highlights and unanswered questions as their final response. Wait for everyone before the next round.
- Live chat updates: no way is defined for participants to notify the moderator mid-round (they report through their final response). In direct mode, leave the mid-round notification line out of the participant instructions in [meeting.md](meeting.md), and show each round's statements together from `raw/` when the round ends.
- Final round: follow the selected length, explicit round count, and termination rules in [meeting.md](meeting.md). Use `followup_task` to provide the overall discussion and unresolved issues and request final opinions. Opinion collection ends after round 1.
- Finish: verify everyone has finished. Interrupt unresponsive participants with `interrupt_agent` and record this in `meta.json` `issues`.

If the full group cannot stay active together, use relay mode from the start. Switch to relay mode if direct communication fails (send error, missing recipient, etc.). In relay mode, the main agent receives questions and objections and forwards them to the intended recipients using `followup_task`. Record the mode and reasons in `meta.json` under `mode` and `issues`.
