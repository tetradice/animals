"""Gemini 用 ZIP の配布内容と、不正な ZIP の検出を確認する。"""

import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

import build_web


class GeminiArchiveTest(unittest.TestCase):
    """実際に生成した配布物を基に、1 項目ずつ破損させる。"""

    def setUp(self):
        """各テストに独立した展開先を用意する。"""
        directory = TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.output = Path(directory.name)

    def package(self, skill):
        """日英の共通ビルドを経由して ZIP の中身を取得する。"""
        build_web.build(self.output, skill, "gemini")
        with ZipFile(self.output / f"{skill}-gemini.zip") as archive:
            return {name: archive.read(name) for name in archive.namelist()}

    def test_contents(self):
        """標準定義とライセンスを元ファイルと照合する。"""
        for skill in ("animals-ja", "animals-en"):
            entries = self.package(skill)
            source = build_web.ROOT / skill
            self.assertEqual(entries["LICENSE.txt"], (source / "LICENSE").read_bytes())
            for name in ["COMMON", *build_web.PERSONAS]:
                path = f"personas/{name}.md"
                self.assertIn(path.encode(), entries["SKILL.md"])
                self.assertEqual(entries[path].decode(), (source / path).read_text(encoding="utf-8"))
            self.assertIn(b"Gemini Web", entries["SKILL.md"])
            self.assertIn(b"Gemini", entries["references/web.md"])
            self.assertNotIn(b".mjs", b"".join(entries.values()))

    def test_invalid_archives(self):
        """検査に渡す一覧も改変し、生成時との単純なバイト比較だけでは通さない。"""
        entries = self.package("animals-ja")
        skill = entries["SKILL.md"]
        for case, changes in [
            ("nested", {"skills/animals-ja/SKILL.md": skill}),
            ("unsupported", {"scripts/meeting.mjs": b"unused"}),
            ("manifest", {".codex-plugin/plugin.json": b"{}"}),
            ("link", {"WEB.md": b"[missing](missing.md)"}),
            ("command", {"references/meeting.md": b"node meeting.mjs"}),
            ("yaml", {"SKILL.md": skill.replace(b"description: ", b"description: key: ")}),
            ("description", {"SKILL.md": skill.replace(b"description: ", b"description: " + b"x" * 1025)}),
            ("body", {"SKILL.md": skill.split(b"\n---\n")[0] + b"\n---\n "}),
            ("language", {"SKILL.md": skill.replace("動物".encode(), b"animal")}),
            ("id", {"personas/usagi.md": entries["personas/neko.md"]}),
            ("empty common", {"personas/COMMON.md": b""}),
        ]:
            with self.subTest(case=case):
                broken = entries | changes
                if case == "nested":
                    del broken["SKILL.md"]
                folder = self.output / case
                folder.mkdir()
                archive = folder / "broken.zip"
                with ZipFile(archive, "w") as package:
                    for name, data in broken.items():
                        package.writestr(name, data)
                with self.assertRaises(ValueError):
                    build_web.verify(archive, broken, "animals-ja", "gemini")
