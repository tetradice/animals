# Add, edit, and delete animals

Follow "Animal scopes" in [SKILL.md](../SKILL.md) for locations and precedence, and [persona-format.md](persona-format.md) for format. Follow "Get the effective list" in SKILL.md to check scopes and absolute paths first. Without Node.js, build the list from frontmatter and continue management.

Never modify or delete bundled standard definitions in `<SKILL_DIR>/personas/` through these management operations because skill updates would overwrite them.

## Add

Infer the perspective the user wants instead of merely transcribing their description.

1. **Understand intent.** Identify desired perspectives, values, decision criteria, use cases, and kinds of opinions. Ask only when missing information affects definition quality. Bundle at most three questions into one message.
2. **Compare existing personas.** Read list summaries and any close definitions. If there is substantial overlap, explain that an existing persona may suffice and how the new one could differ. Distinguish decision criteria, not just areas of expertise.
3. **Propose a definition.** Briefly show an unused English animal name (suggest one fitting the personality unless specified), its matching emoji, summary, selection hints for problem solving and meetings, key decision criteria, and differences from similar personas. If you include examples, show the first one. Project personas should reflect project-specific users and business decisions.
4. **Confirm scope.** Ask whether the persona is project-only or user-wide in the proposal message unless already specified.
5. **Save and report.** After approval, create the file and missing directories in the selected scope. Choose an unused ID to avoid creating an override. Report path, scope, and summary.

When intent and scope are already explicit, save and report without waiting for proposal approval. Keep definitions within the format's length guidance. Omit elaborate character biographies, catchphrases, or favorite foods.

## Edit

- Edit only on an explicit request to change the definition. Conversational corrections and "from now on" apply only within the session.
- For project/user animals, edit the effective file shown in the list. Report scope and path.
- To customize a standard animal, confirm the destination scope unless specified, copy its definition into that scope, then edit the copy. Keep the ID and filename.
- Set automatic selection conditions in `work` and `meeting`. Keep these hints consistent when changing the name or role.
- When changing the role, personality, decision criteria, or voice, review any existing “Representative remarks” and fix inconsistencies.

## Rename

Choose an animal with a matching emoji. Change `name`, `emoji`, and the heading, leaving the fixed ID and filename unchanged. Check the list for name collisions. For a standard animal, create an override first as described under "Edit". Overrides match by ID even when names differ.

## Delete

- **Confirm first**, showing the file's scope and full path.
- If multiple scopes contain the ID, confirm which file to remove. Explain that removing an override reactivates the lower definition.
- Delete only the one confirmed file, never its whole directory.
- Standard animals cannot be deleted. Offer to narrow automatic selection by overriding `work` and `meeting`.
- Clear the selected animal if it was deleted.
