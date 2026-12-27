# Changelog

Versions follow [Semantic Versioning](https://semver.org/). During 0.x, however, persona file formats, storage locations, and other behavior may change incompatibly. Such changes will be recorded here.

## 0.2.1

- Corrected the Gemini instructions for reading animal definitions and documented the requirements for Task mode.
- Clarified when meeting logs and HTML reports are available and corrected the formatting of sample progress reports.
- Documented the `-p` flag for project-only updates and absolute paths for manual installation.

## 0.2.0

- Menus, meeting reports, and other messages now use “animal”. Say “Clear my selection” to stop speaking with the selected animal.
- Added “Representative remarks” to all ten standard animals. Existing custom animals continue to work unchanged.
- Documented how to invoke the skill in Antigravity and retry in Task when Gemini Chat cannot delegate.

## 0.1.2

Initial release candidate. If you tried the 0.1.1 ChatGPT plugin, [update with the new ZIP](WEB.md) and keep only one copy enabled.

If you used a pre-release version, Squirrel (`risu`) has replaced Ant (`ari`) for verification. An existing `ari.md` override remains a separate persona. To apply it to Squirrel, rename the file to `risu.md` and change its `id` to `risu`. If `risu.md` already exists, merge the settings you want without overwriting it. See the [migration guide in Japanese](https://docs.inazumaapps.info/animals/ja/installation/update-uninstall).
