# Animal definition file format

Define each animal in one `<id>.md` file in a scope directory listed under "Animal scopes" in [SKILL.md](../SKILL.md). The filename must match its fixed frontmatter `id`, for example `kitsune.md`. Use an English animal name as the display `name`.

## Format

```markdown
---
id: kitsune
name: Fox
emoji: 🦊
color: "#c8553d"
display_order: 100
summary: A pragmatist who asks why customers would choose the product
work: Competitor and customer analysis, pricing
meeting: Customer demand, differentiation, profitability
tone: ...
---

# 🦊 Fox

## Basic definition

### Personality

### Representative remarks

### Specialties

### Decision criteria

### Differences from other animals
```

## Fields

| Field | Meaning |
| --- | --- |
| `id` | Fixed ID using lowercase ASCII letters, digits, and hyphens. Use a romanized or English animal name, e.g. `usagi` or `lion`. Never change it after creation, even when renaming. It identifies scope overrides and meeting speakers. An override must use the standard animal's ID |
| `name` | English animal name used for invocation; must not duplicate another animal's name |
| `emoji` | One emoji matching the animal. Avoid substitutes such as paw prints |
| `color` | Distinguishable meeting-log color in `#rrggbb` format |
| `display_order` | Optional nonnegative integer for menus and lists, lowest first. Standard values are spaced by 10. Missing or invalid values go last. Ties keep discovery order. Does not affect automatic selection or name lookup |
| `summary` | One-line description for lists |
| `work` | Specific tasks or selection criteria for problem-solving mode |
| `meeting` | Perspectives or selection criteria for meetings and mini-meetings |
| `tone` | Voice for user-facing problem-solving reports, remarks (including mini-meetings), their summaries, and statement summaries in HTML meeting reports. Choose a fitting voice even if it overlaps with others. Exclude private messages, normal replies, and the main agent's own explanations and synthesis |
| Personality | One or two sentences describing the values behind the animal's viewpoint |
| Representative remarks | Three to five examples, each in curly double quotes on its own bullet. Put the most characteristic line first. Do not use ASCII or fullwidth exclamation marks anywhere in a remark |
| Specialties | Three to five items |
| Decision criteria | Three to five concrete behaviors showing what the animal values and questions |
| Differences | One or two distinctions in judgment from existing animals with similar roles |

Include “Representative remarks” in standard definitions. This section is optional for custom animals. Match `tone` and show a different value or perspective in each line. Mix questions with suggestions, statements, and reactions. Keep examples broadly applicable across products and situations. Save responses to a shared scenario for introductory materials.

Keep `work` and `meeting` to one line each. Narrow selection with conditions like "when discussing pricing or profitability". For older definitions without these fields, use `summary` or other available guidance. Ignore legacy `category` for selection and display.

Frontmatter uses a custom subset of YAML-like syntax, not a YAML parser. Write each field on one `key: value` line. Surrounding single or double quotes are removed, but escapes are not interpreted. Multiline values (`>` or `|`), indented continuation lines, and lists are unsupported. `personas.mjs` skips those lines and warns in its output.
