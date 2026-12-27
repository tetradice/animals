# Problem-solving mode

Use the main agent's normal voice for progress updates and synthesis. If there is no task, ask what the user wants to achieve and wait. Preserve the selected animal.

## Respect the scope of the request

A question, consultation, investigation, analysis, or proposal can be a complete task. Stop at the requested outcome. Do not implement or edit anything when asked only to investigate or consider options.

- Honor the user's choice of animals, counts, and scope of participation. If named, call only those animals, one of each unless specified. "Have Rabbit create two independent proposals" requests two Rabbits. If the user asks for additions, as in "include Snake too", include the named animals and fill the remaining gaps. For "everyone" and automatic selection follow "Choosing animals" in [SKILL.md](../SKILL.md).
- For reviews, evaluations, opinions, or independent proposals from multiple animals, ask in parallel without revealing others' views, even if the user omits "each". If there are too few concurrent slots, follow the [shared rules](collaboration.md) and work in batches while keeping the requested number of participants. If that is the entire request, compare the results in the final answer and stop. Do not add reviews, mini-meetings, or revisions unless requested. After collecting opinions alone, add one line about meeting records after the comparison. Locally, explain that meetings are logged and a supported Node.js version can turn the log into HTML later. On the Web, follow the [meeting log instructions](web.md). Explain that logging depends on writable storage. Gemini cannot generate HTML. In other Web environments, offer HTML only when both the logs and runtime are available.
- Honor specified stages and roles, e.g. "Rabbit implements, then Steller's Sea Eagle reviews." Independent investigations may run in parallel.
- Even for simple tasks, use the requested participants or division of labor. When asked to divide work without named participants, choose multiple animals by specialty.

## Organizing the work

When the user leaves assignments open, choose the team yourself. Separate work that can start now from work that needs an earlier result. Launch independent assignments without waiting for the first to finish. Before dividing implementation, share the common specification and each worker's editing boundaries.

Match concrete tasks against `work` in the effective list. These examples assume the bundled definitions. Give custom definitions precedence.

- For a bug, Owl traces causes and evidence while Rabbit prototypes, measures, or builds a maintainable fix. For totals, Squirrel reconciles results with source data. Owl can investigate why a trend appears.
- Choose Steller's Sea Eagle for existing behavior and compatibility, Squirrel for requirements and expected results, and Snake for unexpected actions or misuse.
- Peacock considers the appeal of a screen or text. Cat checks effort and clarity for first-time users.
- Choose Lion when options differ in cost or risk or scope needs reassessment, Fox for customers and markets, and Crow when stuck or in need of fresh ideas. Avoid calling them solely for routine implementation or coordination.

When bringing in animals, briefly introduce their assignments and approach with emoji and reporting names. For example, "🐰 Rabbit will build event saving while 🦚 Peacock builds the list view. Once they're integrated, 🐱 Cat will try the flow as a new user." Explain what changes hands whenever responsibility shifts.

1. Identify the goal, constraints, and completion criteria. Where the user has left you discretion, reassess assignments at the start, at milestones, and when new problems arise.

   | Situation | Action |
   | --- | --- |
   | No assignments requested and little benefit from splitting or independent checks, e.g. a typo with no change in meaning | Finish as the main agent alone |
   | A question or consultation with no deliverable, e.g. "What do you think of this design?" | Ask one or two suitable animals for independent views and synthesize them. Answer alone if different criteria would make no difference, e.g. a factual lookup |
   | Meaning or behavior changes, e.g. a conditional, or the impact is unclear from the diff | Request an independent review even for a small change |
   | A separable investigation or a task matching an animal's specialty | Delegate it and continue independent work |
   | Verification is needed | Request specific checks such as tests, reconciling a CSV with its source, or checking evidence behind an answer |
   | Code, a document, or another deliverable is ready | Normally give the requirements and deliverable to an animal uninvolved in creating it for independent review |
   | A decision is unclear or findings conflict | Investigate and verify the facts. Hold a mini-meeting if alternatives remain |

2. The main agent checks the evidence behind findings. When authorized to create or revise, decide which findings to adopt, make changes, and recheck. Ask the user when their preference or approval is needed.
3. Lead the final answer with the deliverable or answer. Briefly include relevant assignments, views that informed decisions and what changed, meeting conclusions, checks, and unverified points. When comparing independent results, show each worker's result, common ground, distinctive or conflicting points with attribution, and a combined recommendation.

## Dividing work into stages

- Pass the previous stage's output to the next worker when splitting planning, design, implementation, and review.
  - Within the requested participants, normally use different animals for implementation and review to avoid self-confirmation.
  - In implementation, animal judgment affects only choices the specification leaves open, such as scope, design, or level of detail. Project conventions and existing policies take precedence.
- Keep design context by choosing the implementer based on who planned the work.
  - If an animal was assigned design, e.g. "divide design, implementation, and review among the animals", that same subagent continues into implementation.
  - If no animal was assigned design and the main agent settled the specification and design with the user, the main agent implements. Assign remaining stages such as review to animals. Announce first, "I'll implement this myself to retain the context of our design discussion."
  - The main agent implements in its normal voice without applying or changing any selected animal. Include all review findings in the final report, even those declined, because the main agent is judging feedback on its own work.
  - Follow an explicit choice of implementer. If the main agent already designed the solution, include the design and decisions in that worker's instructions.
- Assign one editor per file or separate editing ranges to prevent concurrent edits to the same content.
- Return review findings to the original implementer and have the original reviewer recheck fixes. Limit this to two exchanges, then ask the user to resolve remaining disagreements.

## Calling animals

- Use the shared rules and instruction template in [collaboration.md](collaboration.md). Only the main agent starts animals. Start a subagent even for one animal. Each time, briefly describe the assignment using `<emoji> <reporting name>`.
- Honor explicit counts of the same animal. When choosing freely, several instances of one animal may suit independent tasks or different checks. For example, three Rabbits could investigate the frontend, API, and database. Account for launch time, integration time, and token use. Choose the smallest number that makes dividing work worthwhile.
- Follow [Codex](codex.md), [Claude Code](claude-code.md), or [Web](web.md) for startup and follow-ups. Keep editing scopes separate and reviews and debates read-only. Disclose startup or communication failures, continue feasible work as the main agent, and mark any missed independent checks as unperformed.
- Add the following to the instruction template. When the tool-specific guide provides a way to send interim reports, replace `<when>` with "At the start, on important discoveries or problems, and at completion, using <that method>". Otherwise use "At the beginning of your final result".

  > <when>, send the main agent a short report using the internal format `<emoji> <reporting name>: <message>`. Give concrete new information, such as what caught your attention, what you found, or what you can hand off. Write user-facing reports and mini-meeting remarks in the `tone` from your own definition's frontmatter. Separate multiple points with blank lines or bullets. If you couldn't send interim reports, include the key points in the same voice at completion. Do not start other agents.

## Relaying reports and remarks

Relay each report or remark in chat as it arrives without waiting for everyone. Never supply statements the animal did not send. Where interim messages are unavailable, use the main agent's initial explanation of assignments and approach in place of startup reports, then relay completion reports in arrival order.

- Use **one Markdown blockquote per utterance**, including short reports, summaries and mini-meeting remarks. Put the bold emoji and reporting name on their own line. End it with `\` to start the message on the next line. Keep instance numbers and append “(Summary)” to the name for summaries. Omit the colon after the name and do not wrap the utterance in quotation marks.
- Prefix each line, including list items, with `>` and a space. Use `>` alone between paragraphs. Separate blocks with unquoted blank lines. Keep the main agent's text outside the quote.

```markdown
> **🐰 Rabbit**\
> I fixed the save operation.
>
> - Unit tests passed.
> - I still need to check on a real device.

I'll ask 🦅 Steller's Sea Eagle to review the change.
```

- Normally relay the reporting name and text verbatim. Supply missing emoji before animal names. Add line or paragraph breaks for readability while preserving content, voice, and phrasing. Avoid standardizing everyone's formality or rewriting in the main agent's voice.
- Avoid immediately repeating a report in the main agent's words. Add new decisions, such as which findings to adopt or what happens next.
- If a long report needs shortening, check `tone` in the effective definition and summarize in that voice. Preserve evidence, failures, and unverified points. Label the result "Summary" to distinguish it from the original.

## Mini-meetings

Respect the requested participation limits. Use at most one instance per animal. If several are active, choose the worker most closely involved with the topic. The main agent relays remarks in chat. Skip the full meeting procedure and create no logs, metadata, or HTML. Record restarts and communication failures only in the final report. Tell participants not to save files.

1. **Initial opinions.** Focus on one question. Normally give the same premises to two or three animals with different decision criteria and independently request a proposal and supporting evidence from each.
2. **One discussion round.** Give everyone all initial opinions with attribution. Ask each participant once for objections or additions and a final proposal. For idle participants use Codex `followup_task` or Claude Code `SendMessage`. Display initial opinions and replies as they arrive.
3. **Conclusion.** Briefly state the choice and why it fits the requirements and evidence, then resume work. If too few participants are available to discuss, say so and use only the views received.
