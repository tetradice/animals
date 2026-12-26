# Running in Claude Code

In meeting mode, use experimental Agent Teams for direct teammate communication only when available and all participants can stay active together. Otherwise use ordinary subagents with the main agent relaying messages. Follow [meeting.md](meeting.md) or [cooperation.md](cooperation.md) for the active mode and [collaboration.md](collaboration.md) for agent handling. This file covers tool-specific operations only.

## Detecting Agent Teams

- Use direct communication and interim reports only when a team is available in an interactive session with `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`. Skip both in noninteractive modes such as `-p`.
- Send messages to individual teammates by name with `SendMessage`. Ordinary subagents can also have names, so check team membership separately from `name`.
- One team per session; teammates cannot start further teammates.
- `/resume` does not restore teammates. Restart participants when resuming a meeting.

## Operations

Always set the Agent tool's user-visible `description` to `<emoji> <reporting name>: <task>`. For example, use `🦅 Steller's Sea Eagle: Check distribution and x86 impact` for `description` and `oowashi` for the communication address `name`. Keep emoji out of `name`.

| Purpose | Operation |
| --- | --- |
| Start | Agent tool with `subagent_type: general-purpose`. Launch independent workers in one message. With or without Agent Teams, set `name` to the communication address (normally `id`, e.g. `usagi-2` for a second Rabbit). If `name` is unavailable, retain the returned agent ID and map it to the intended address and reporting name |
| Follow-up or message | `SendMessage` to the agent's `name` or, if unavailable, the recorded agent ID |
| Finish | With Agent Teams, request shutdown from each participant. Ordinary subagents are finished once their final report arrives (the last round's response for meetings). Stop only those still running with `TaskStop` |

Problem-solving mode uses ordinary subagents and needs no Agent Teams. Check availability only to choose meeting communication and interim reporting for problem solving. If uncertain, use relay mode for meetings and completion reports alone for problem solving.

## Problem-solving mode

- Tell workers launched as teammates how to send interim reports to the leader (main agent) via `SendMessage`. For ordinary subagents, request reports only in the final result as described in "Calling animals" in [cooperation.md](cooperation.md).

## Meetings

- At each discussion round's start, use `SendMessage` to provide round number, objective, message limit, all initial opinions, previous discussion highlights, and unresolved issues.
- Direct mode (Agent Teams): participants use `SendMessage` to communicate directly. After each statement sent to another participant, have them send its filename to the leader (main agent) with `SendMessage` (see “Live chat updates” in [meeting.md](meeting.md)). At their limit or when issues are exhausted, have them report highlights and unanswered questions to the leader (main agent) and wait.
- Relay mode: forward questions, objections, additions, and answers to intended recipients with `SendMessage`. Enforce per-participant limits and collect highlights and unanswered questions.
- Wait for everyone's report before the next round. For final opinions, send the overall discussion and unresolved issues via `SendMessage`, following the chosen length, explicit round count, and termination rules in [meeting.md](meeting.md). Opinion collection ends after round 1.

If `SendMessage` cannot continue an existing subagent, follow the restart procedure in [collaboration.md](collaboration.md) and record the failure in `meta.json` `issues`.
