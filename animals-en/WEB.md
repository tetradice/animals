# Use animals-en in a browser

Register the English ZIP once without extracting it. No local development tools or API keys are needed. If upload is missing, check account and workspace permissions.

## Gemini Web

You must be at least 18 and signed in to Gemini to add a skill.

**For delegation, use Task mode if available.** [Task requires](https://support.google.com/gemini/answer/17094507?hl=en) a personal Google Account with History on. Regional restrictions apply, and work and school accounts cannot use Task.

Task can sometimes start a separate subagent for each animal even when Chat can't, using the same account and model.

1. In [Gemini](https://gemini.google.com/), open Skills → Create → upload icon. Choose [`animals-en-gemini.zip`](https://github.com/tetradice/animals/releases/latest/download/animals-en-gemini.zip) without extracting it. Select Upload, review the skill and click Create.
2. You can check the menu in Chat. To try delegation, select **Task** below the message box if available. Type `@animals-en`, select `animals-en` from the suggestions and send your request. If `@` doesn't show skills, try `/animals-en`. With automatic matching enabled, you can also say “Animals, help me plan bread reservations.”
3. For [updates](https://support.google.com/gemini/answer/17094296?co=GENIE.Platform%3DDesktop&hl=en), re-upload the full ZIP with its references. Disable the old copy if a new one appears.

**If Gemini can't start subagents in Chat and Task is available**, open a new chat, choose **Task**, select `animals-en` again and send the same request. To verify delegation, look for a separate task for each animal in the activity log and check that each one reported back.

### Try in a fresh chat

1. Send the selection alone or ask “Show the menu.” Check that all ten standard animals appear once.
2. “Rabbit, review the idea of reserving bread without an account.” Expect only Rabbit. Say “Clear my selection” to end that selection.
3. Select the skill and ask “Problem-solving mode — start Rabbit and Cat as separate subagents to independently assess holding bread until closing.” Check activity for both launches and replies. Without delegation, expect disclosure and analysis by the main agent.
4. “Rabbit and Cat, debate the pickup deadline.” Check initial opinions, mutual review and conclusions. Distinguish a meeting that did not happen from the main agent's analysis. Logs depend on available storage and delivery. HTML is unavailable.
5. Ask “Suggest a product sort order” without selecting again. Problem solving should persist until “Turn off problem-solving mode.” Automatic matching alone in a new chat should not persist across tasks.

If selection or prior instructions are lost, reselect and start with `animals-en Problem-solving mode`. Selecting multiple skills alone cannot verify independent delegation.

## Claude and ChatGPT

- **[Claude](https://support.claude.com/en/articles/12512180-use-skills-in-claude)** — enable code execution and file creation. Use Plugins → Add → Upload plugin to upload and enable [`animals-en-claude.zip`](https://github.com/tetradice/animals/releases/latest/download/animals-en-claude.zip). Older UI versions use Customize → Skills → + → Create skill → Upload a skill. Use the same ZIP for chat and [Cowork](https://support.claude.com/en/articles/15520349-use-claude-cowork-on-web-desktop-and-mobile).
  - In a regular chat, type `/animals` and select `animals-en` from the suggestions. Once `/animals-en` appears, add your request and send it. If there's no picker, ask “Use animals-en to show the menu.”
- **[ChatGPT](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt)** — open Plugins → Add ZIP file and choose [`animals-en-chatgpt.zip`](https://github.com/tetradice/animals/releases/latest/download/animals-en-chatgpt.zip). Click Install plugin if prompted.
  - In a new chat, type `@animals-en`, select the `animals-en` plugin from the suggestions and send your request. You can also search by name via **+** or select **Plugins** in the message box.
- **Updates** — save any custom definitions first and upload the new ZIP. ChatGPT copies do not update automatically. Use Upload new version when offered. If you import another copy, disable the old one and select the new one.

## Checks in a new chat

1. Send just the selection, or type `animals-en` if empty messages are blocked. Expect a menu and ten standard animals.
2. “Rabbit, review this proposal to make registration optional.” Expect only Rabbit. Say “Clear my selection.”
3. Select the skill and send “Problem-solving mode — start Rabbit and Cat as separate subagents to independently evaluate optional registration.” Verify two launches and individual results in activity, then check the comparison.
4. “Start Rabbit and Cat as separate subagents to debate that proposal.” Check both initial opinions, mutual review and conclusions.
5. Without selecting again, ask “Recommend a product sort order.” Problem-solving mode should persist. Say “Turn off problem-solving mode” and check for normal replies. In another chat, “Animals, recommend a sort order” alone should not make the mode persist for unrelated tasks.

[ChatGPT delegation](https://learn.chatgpt.com/docs/agent-configuration/subagents) may require explicit requests each time. In any environment, including [Cowork](https://support.claude.com/en/articles/13345190-get-started-with-claude-cowork), expect disclosure of unavailable work. Dialogue alone cannot prove launches. Download regular meeting logs when available and keep your own definitions. HTML requires a supported Node.js runtime and working bundled scripts.
