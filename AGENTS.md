# Working on animals

- Keep `animals-ja/` and `animals-en/` in sync in the same change. Compare skill instructions, personas, references, assets, scripts, fixtures, tests, Web guides, READMEs and changelogs before committing. Preserve language-specific examples, names and storage paths.
- Update both root READMEs when changing shared installation or usage instructions.
- Keep Node.js optional for the three interaction modes. Maintain the manual fallback and document any feature that requires Node.js.
- When editing common headings or instructions, check the generated Gemini text in both languages. See [the packaging guide](animals-release/WEB.md).
- Keep local personas, personal meeting logs, credentials and generated archives out of commits. Retain the synthetic test fixtures.
- Before committing, run the following checks from the repository root. Report failures and any checks that could not be run. ZIP checks do not verify installation or delegation on a live service.

```sh
node --test animals-ja/scripts/tests/compatibility.test.mjs animals-en/scripts/tests/compatibility.test.mjs
python -B -m unittest discover -s animals-release -p test_web.py
python -B animals-release/build_web.py dist
```
