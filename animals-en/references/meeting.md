# Animal meetings

Examine one topic from different perspectives. In opinion collection, share independent observations. In discussion, also question, challenge, and supplement one another's views, then reconsider.

## Preparation

1. **Select participants.** Follow "Choosing animals" in [SKILL.md](../SKILL.md).
   - "Everyone" means all effective animals. For a plain list ("Rabbit and Cat, hold a meeting"), use only those named.
   - When free to choose, usually select two to four by topic, or four to six for a broad range of perspectives. Honor a requested count first.
   - For partial choices ("include Snake too"), include everyone named and fill only the remaining places. Add nobody if the names already reach or exceed the upper limit. Briefly explain automatic choices.

   Combine different criteria relevant to the topic. For mandatory registration, 🐱 Cat might consider effort for new users, 🐍 Snake safeguards against abuse, and 🦊 Fox customer acquisition and abandonment. Consider 🦉 Owl for disputed evidence or causation and 🐿️ Squirrel for completion criteria or missing requirements. Never assign sides.
   If participants share a name, distinguish them by ID and definition path in the effective list. Include the ID in each reporting name.
2. **The main agent moderates.**
3. **Create the meeting directory.** Call `~/.agents/animals-en/meetings/<datetime>-<topic>/` `MEETING_DIR`. Without Node.js, follow "Initialize without Node.js" below and continue to step 4. Otherwise run the following command.
   ```powershell
   node "<SKILL_DIR>/scripts/meeting.mjs" init "<topic>" --participants id:usagi,id:oowashi --project-dir "<project-root>"
   ```
   Pass each selected participant's fixed ID to `--participants` as `id:<id>`, in participation order.
   Use the reported `MEETING_DIR` and participant definition paths. If either initialization method fails, explain the cause. Never reuse an existing meeting or claim that saving succeeded.
4. **Choose communication.** Check direct communication using the tool-specific reference. Use relay mode if direct messaging is unavailable or the full group cannot stay active. Follow [shared rules](collaboration.md) for slot limits.
5. **Choose format.** Unless specified, infer from the topic:
   - **Opinion collection (round 1 only)** for breadth of ideas or perspectives.
   - **Discussion (three rounds by default)** when questions and objections can improve a decision or trade-off comparison. Use this when unsure; choose length below.
   Follow the requested outcome (ideas/perspectives or conclusions/decisions) if it conflicts with the topic's apparent nature. Announce the selected format, why, and that the other format is available. Requests for longer or thorough discussion select discussion. Clarify only incompatible instructions such as "only collect opinions without debate, but debate thoroughly".
6. **Announce the meeting before starting participants.** Give the participants and reasons for automatic choices, the format, direct or relay communication, and `MEETING_DIR`. For discussions include the length, total rounds, and message cap per person per discussion round. For five or more participants, mention the extra time and usage and that two to four is lighter.
7. **Start participants** using [collaboration.md](collaboration.md)'s template plus the instructions below. Use the tool-specific reference for startup and messaging.

For meeting-only requests, change no files except meeting logs.

### Initialize without Node.js

The main agent performs these file operations without asking the user to prepare anything.

1. Create `~/.agents/animals-en/meetings/` if needed. If it has no `.gitignore`, create one containing only `*` and a newline. Leave any existing file unchanged.
2. Use local start time and topic to create a fresh `YYYYMMDD-HHmmss-<topic>` directory and its `raw/` subdirectory. Remove invalid filename characters and path separators from the topic, replace whitespace with hyphens, limit it to 30 characters, and strip trailing periods. Use `meeting` if empty. If the directory exists, get a fresh timestamp and create a new directory.
3. Before starting participants, save `MEETING_DIR/meta.json` as UTF-8 JSON based on the [template](../assets/meeting-meta.json). Leave the template itself unchanged.
   - Set `topic` to the original topic and `started_at` to the start time (`YYYY-MM-DDTHH:mm:ss`).
   - Replace the sample entry in `participants` with one entry per participant in order. Copy `id`, `name`, `emoji`, `color`, `summary`, and `tone` from each effective definition's frontmatter. Use empty strings for omitted optional fields. Set `scope` to `project`, `user`, or `standard` and `path` to the absolute definition path. Escape backslashes and quotation marks for JSON.
   - Leave other fields at their defaults until filling in actual results at the end. Log statements in `raw/` as usual.

## Meeting length

Discussion lengths are standard (default), extended, and thorough. These adjust depth and exchanges, not verbosity.

| Length | Total rounds | Discussion rounds | Messages per person per discussion round | Total discussion messages per person |
| --- | --- | --- | --- | --- |
| Standard | 3 | 1 | 4 | 4 |
| Extended | 4 | 2 | 6 | 12 |
| Thorough | 5 | 3 | 8 | 24 |

Total rounds include initial and final opinions. Discussion objectives:

- **Standard:** examine the main questions and objections.
- **Extended:** first examine main questions and objections; then reconsider answers and compare alternatives.
- **Thorough:** first challenge assumptions and evidence; then examine alternatives, failure conditions, and exceptions; finally recheck remaining disagreements and conclusions.

Each outgoing question, objection, addition, or answer to another participant counts as one message against the sender's cap. Receiving messages, initial/final opinions, and progress reports to the moderator do not count. In relay mode count only the original sender's message, not forwarding. Reset limits each discussion round.

An explicit total round count overrides the table; use the selected length's message cap, or the standard cap of four if no length is specified. Use the first round for initial opinions, the last for final opinions, and distribute discussion objectives across intermediate rounds according to the topic. One round means opinion collection; two rounds means initial and final opinions only.

Opinion collection has one round and does not use discussion settings.

## Flow

| Round | Action |
| --- | --- |
| 1: initial opinions | State position and evidence without seeing others' opinions |
| 2 through penultimate: discussion | Read initial opinions and earlier discussion; send questions, objections, and additions to specific participants according to the current objective. Answer incoming questions and objections |
| Last: final opinions | Reconsider based on discussion and state changed positions and nonnegotiable points |

- Participants communicate directly where possible; otherwise the main agent forwards to intended recipients. At their cap or when current issues are exhausted, they report highlights and unanswered questions to the main agent and wait. Carry unanswered questions at the cap into the next discussion round or final opinions.
- Wait for everyone's report before providing the next round number, objective, cap, highlights, and unresolved issues to everyone. Caps are not quotas. Once planned perspectives are covered and no new issues/questions remain, skip remaining discussion rounds and collect final opinions. Renumber rounds consecutively if shortened.
- Opinion collection ends after round 1. Discussion ends after everyone's final opinion.
- Avoid greetings, bare agreement, and repetition. Do not force consensus; preserve disagreements and unresolved issues.

## Live chat updates

From opening through final opinions, the moderator posts the following updates in the user’s chat. Continue without waiting for a user reply.

1. Announce each round’s number and purpose as it starts, e.g. “📢 Round 2 — Debate”.
2. Show each statement as soon as you receive it or its log notification, without waiting for everyone to report. Keep statements separate even when several arrive together. In relay mode, forward the original to its recipient first. In direct mode, if the tool-specific file gives no way to notify the moderator mid-round, show the statements together at the end of the round (step 3).
   - Put the statement’s `summary` on the line below “🐰 **Rabbit** → 🦁 **Lion**”. Use “🐰 **Rabbit**” for messages to everyone or the moderator. If the summary is not ready, summarize the received text in the speaker’s voice.
   - Omit moderator instructions, relays, progress reports and log notifications. Track displayed statements by the filenames participants report, and never show one twice. Match any statement that arrived without a filename against the logs in `raw/`.
3. At the end of each round, check `raw/` for missed statements and show them before briefly recapping any agreements, disagreements and open questions. Include the last round’s recap (the first round for opinions only) in the conclusion summary under “Finish”.

## Participant instructions (append to template)

```text
This is an animal meeting. Topic: <topic>
Participants: <emoji name (id) list>
Meeting log: <MEETING_DIR>/raw/
Format: <opinion collection/discussion>
Length: <standard/extended/thorough; not applicable to opinion collection>
Total rounds: <including initial/final opinions; may shorten if finished early>
Current round: <number and initial opinions/discussion/final opinions>
Current objective: <perspective to examine this round>
Discussion message cap: <per person per discussion round; not applicable to opinion collection>

- No greetings or bare agreement. Offer opinions, questions, objections, and additions based on your criteria.
- In your initial opinion explain what mattered to you, with examples or evidence. During discussion, check assumptions or possible oversights with others even if your conclusions agree. Do not manufacture disagreement.
- Count each outgoing question, objection, addition, and answer to another participant against this round's cap. Incoming messages, initial/final opinions, and moderator progress reports are separate. At the cap or when issues are exhausted, report highlights and unanswered questions to the moderator and wait for the next round.
- Every time you send a message (including initial/final responses to the moderator and messages to other participants), save its content as one log file in the format below. In relay mode return messages for others to the moderator too, with the original intended recipient's ID in `to`.
- Whenever you return a statement to the moderator (including messages for others in relay mode), include the filename you saved it under.
- For each statement sent directly to another participant, notify the moderator of its filename immediately after saving it. If saving fails, send the recipient and original text to the moderator. Do not log this notification or count it toward the limit.
- Change no files outside meeting logs.

Log format (filename: raw/<round>-<your-id>-<your-two-digit-sequence>.md, e.g. raw/2-usagi-03.md):
---
from: <your ID>
to: <recipient ID, all, or moderator>
round: <round number>
kind: <initial opinion|question|objection|addition|answer|final opinion>
sent_at: <actual send time, ISO 8601 to seconds, e.g. 2026-11-26T10:05:12; obtain current time with a command or tool>
reply_to: <filename of the message being answered, e.g. 2-lion-02.md; omit the line if not a reply; required for answers>
summary: |
  <a summary of the message. Aim for 3 to 5 lines. A line is one sentence of up to about 25 words; each sentence in a paragraph and each list item counts as one line (blank lines do not count). A short message may need only 1 or 2 lines, and you may exceed the guide when there are too many points to cut. Keep the conclusion or claim first, plus the reasons and concrete proposals essential to judging it; leave details and asides to the original. Cut greetings, preambles, repetition, source citations such as file names or line numbers, and wordy phrasing. Paraphrase in your animal's tone instead of copying the original>

  <Start each sentence on a new line. Insert a blank line where the topic changes. Put prioritized proposals or parallel items one per line, starting with "- " or "1. ". The HTML report renders this as Markdown (paragraphs, bullet and numbered lists, **bold**, and `code`). Indent every line by two spaces>
---
<exact original sent message>
```

Check `raw/` for the filename of the message being answered. `tone` comes from the frontmatter of your own definition file. The moderator may pass `<your animal's tone>` as an unfilled placeholder and let you read it yourself. `tone` sets only the voice. Follow the length guide above (3 to 5 lines), not the length of the tone examples.

Include the line “For each statement sent directly to another participant, notify the moderator of its filename…” only in direct mode, and only when the tool-specific file gives a way to notify the moderator mid-round. Omit it in relay mode, where every statement already returns to the moderator.

## Recording rules

- Record only messages actually sent. Never invent or reconstruct a conversation after the meeting.
- Senders record their own messages. If a participant cannot write or a record is missing, the main agent saves the received original verbatim and adds `recorded_by: moderator` to frontmatter. Any moderator-written summary follows the animal's `tone`.
- Moderator instructions and forwards may be recorded with `from: moderator`; plain forwards need not be recorded.
- One file per message avoids concurrent write conflicts.
- Record known communication failures, unresponsive agents, and missing logs in `meta.json` `issues`.

## Finish

1. Finish participants using the tool-specific procedure.
2. Complete `MEETING_DIR/meta.json` from actual messages:
   - `mode`: `direct` or `relay`; for opinion collection use the mode chosen during preparation.
   - `conclusion` summarizes the outcome of discussion or the perspectives gathered in opinion collection. Do not infer decisions or consensus from opinion collection.
   - `stances`: each animal's stance. For every participant who spoke, key by `id` and summarize their claims and position across the whole meeting in 2 to 3 lines (one sentence per line, `\n` between lines). Reflect what they changed and what they held firm on in their final opinion, and add no claims they did not actually make. Write in that animal's `tone` from `participants` (for example `{"usagi": "Let's build a small version and measure it.\nWe can automate the manual checks."}`).
   - `agreements`, `disagreements`, `open_issues`: arrays of agreements/decisions, differing views, and unresolved issues respectively.
   - `issues`: missing records, communication failures, and similar problems.
   - `tokens`: integer sum of participants' usage only if reported by tools; otherwise leave `null`.
3. **Read `stances` to check them.** Verify that they are consistent with what was said, in each animal's `tone`, and free of mixed voices, and fix them if needed. Never skip this, with or without HTML, because the final response shows them to the user.
4. Only if the user explicitly requested HTML, follow “Generate an HTML report” below. Otherwise skip `render` and the full review of logged summaries and proceed to the final response.
5. Report the following in order:
   1. The content of `conclusion`.
   2. Each animal's stance: always include the `stances` text for every participant in this form, even with many participants. Keep line breaks.
      ```text
      > 🐰 **Rabbit**: Let's build a small version and measure it.
      > We can automate the manual checks.
      ```
   3. Key differences, including different reasons or conditions behind the same conclusion. If an exchange raised a new issue, identify whose question or addition clarified what. Omit this part if none apply.
   4. Include the report result only if HTML was requested.

## Generate an HTML report

1. For a request made as part of a meeting, use its `MEETING_DIR` at the end. For a later request, do not start another meeting. Use the specified path, the directory from the conversation, or the topic and date under `~/.agents/animals-en/meetings/`. Ask the user to choose only if multiple candidates remain.
   - If `meta.json` or `raw/` is missing, identify what is missing. If the logs are complete but Node.js is unavailable, give their location and explain that the same logs can be rendered after installing Node.js. In either case skip generation and automatic counts, and still give the final response for a new meeting.
2. Generate HTML. The script writes participant, round, and message counts to `meta.json` `stats`.
   ```powershell
   node "<SKILL_DIR>/scripts/meeting.mjs" render "<MEETING_DIR>"
   ```
3. **Read the summaries to check content and tone.** The script warns only when a summary's line or character count is far outside the guide, when it is nearly as long as its original, or when it is copied from it. Compare each summary with its original to verify that it keeps the conclusion or claim and the reasons and proposals essential to judging it, and that it matches its animal's `tone` without mixing voices. Fix affected `summary` fields, add `recorded_by: moderator`, and regenerate HTML if needed. `stances` are checked in step 3 of “Finish”.
4. On success, give the full `report.html` path and `file:///` URL printed by the script, plus any remaining warnings. On failure, explain the cause.
