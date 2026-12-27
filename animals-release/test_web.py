"""Gemini 用 ZIP の配布内容と、不正な ZIP の検出を確認する。"""

import json
import re
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

import build_web


class ReleaseTest(unittest.TestCase):
    def test_versions(self):
        version = build_web.VERSION
        self.assertRegex(version, r"^\d+\.\d+\.\d+$")
        for name in ["CHANGELOG.md", "animals-ja/CHANGELOG.md", "animals-en/CHANGELOG.md"]:
            text = (build_web.ROOT / name).read_text(encoding="utf-8")
            self.assertEqual(re.search(r"^## (\S+)", text, re.M)[1], version, name)

    def test_license_in_all_packages(self):
        license_text = (build_web.ROOT / "LICENSE").read_bytes()
        self.assertTrue(license_text.startswith(b"MIT License"))
        with TemporaryDirectory() as tmp:
            dest = Path(tmp)
            for skill in ("animals-ja", "animals-en"):
                for service, path in [
                    ("claude", f"{skill}/LICENSE"),
                    ("chatgpt", f"skills/{skill}/LICENSE"),
                    ("gemini", "LICENSE.txt"),
                ]:
                    with self.subTest(skill=skill, service=service):
                        build_web.build(dest, skill, service)
                        with ZipFile(dest / f"{skill}-{service}.zip") as archive:
                            self.assertEqual(archive.read(path), license_text)

    def test_packages_and_links(self):
        with TemporaryDirectory() as tmp:
            dest = Path(tmp)
            for skill in ("animals-ja", "animals-en"):
                for service in ("claude", "chatgpt", "gemini"):
                    build_web.build(dest, skill, service)
                with ZipFile(dest / f"{skill}-chatgpt.zip") as archive:
                    plugin = json.loads(archive.read(".codex-plugin/plugin.json"))
                    self.assertEqual(plugin["version"], build_web.VERSION)
                    plugin["version"] = "0.0.0" if build_web.VERSION != "0.0.0" else "0.0.1"
                    with self.assertRaisesRegex(ValueError, "version"):
                        build_web.verify_plugin(dest, plugin, skill)
            expected = {p.name for p in dest.glob("*.zip")}
            self.assertEqual(len(expected), 6)
            for prefix in ("", "animals-ja/", "animals-en/"):
                names = ["README.md", "WEB.md" if prefix else "README.ja.md"]
                for name in names:
                    path = build_web.ROOT / prefix / name
                    text = path.read_text(encoding="utf-8")
                    urls = re.findall(
                        r"https://github\.com/tetradice/animals/releases/latest/download/([\w.-]+\.zip)",
                        text,
                    )
                    self.assertCountEqual(urls, [f for f in expected if f.startswith(prefix.rstrip("/"))], path)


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

            # Gemini 版で提供しない HTML 生成がスキルの説明に残っていないことを確認する。
            header = entries["SKILL.md"].split(b"\n---\n", 1)[0]
            self.assertNotIn(b"HTML", header)
            self.assertIn(b"Task", entries["references/web.md"])

    def test_gemini_instructions(self):
        """Gemini 用の定義の優先順位、ファイル順、会議の案内を両言語で確認する。"""
        for skill in ("animals-ja", "animals-en"):
            with self.subTest(skill=skill):
                entries = self.package(skill)
                instructions = entries["SKILL.md"].decode()
                cooperation = entries["references/cooperation.md"].decode()
                if skill == "animals-ja":
                    self.assertIn("優先順位の高いスコープの定義", instructions)
                    self.assertIn("Gemini では HTML を生成できない", cooperation)
                else:
                    self.assertEqual(instructions.count("in filename order"), 1)
                    self.assertIn("Gemini cannot generate HTML", cooperation)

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
