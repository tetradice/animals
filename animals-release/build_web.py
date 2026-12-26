"""日英の共通スキルから Web 用 ZIP を作成し、展開して検査する。"""

import json
import re
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

import gemini

# ローカルの追加定義やテスト用ログを収録しないよう、配布対象を列挙する。
ROOT = Path(__file__).resolve().parents[1]
VERSION = (ROOT / "VERSION").read_text(encoding="utf-8").strip()
PUBLISHER = "tetradice"
PERSONAS = "fukurou hebi karasu kitsune kujaku lion neko oowashi risu usagi".split()
REFERENCES = "claude-code codex collaboration cooperation meeting persona-format persona-management web".split()
FILES = [
    "SKILL.md", "LICENSE", "README.md", "CHANGELOG.md", "WEB.md", "personas/COMMON.md",
    "assets/meeting-meta.json", "assets/meeting-template.html",
    "scripts/meeting.mjs", "scripts/personas.mjs",
    *(f"personas/{name}.md" for name in PERSONAS),
    *(f"references/{name}.md" for name in REFERENCES),
]


def build(output, skill, service):
    """サービスごとに配置を変え、検査済みの ZIP だけを出力する。"""
    prefix = {"claude": f"{skill}/", "chatgpt": f"skills/{skill}/", "gemini": ""}[service]
    entries = {}
    sources = gemini.files(PERSONAS) if service == "gemini" else FILES
    for relative in sources:
        source = ROOT / skill / relative
        if source.resolve() != source or not source.is_file():
            raise ValueError(source)
        if service == "gemini" and relative == "LICENSE":
            entries["LICENSE.txt"] = source.read_bytes()
            continue
        text = source.read_text(encoding="utf-8")
        if service == "gemini":
            text = gemini.render(relative, text, skill, PERSONAS)
        entries[prefix + relative] = text.encode("utf-8")

    # ChatGPT は ZIP 直下にプラグインのマニフェストを置く。
    if service == "chatgpt":
        description = ("動物のペルソナに相談し、課題解決や会議を依頼できます。"
                       if skill == "animals-ja" else
                       "Ask animal personas for advice, problem solving and discussion.")
        manifest = {
            "name": skill,
            "version": VERSION,
            "author": {"name": PUBLISHER},
            "description": description,
            "skills": "./skills/",
            "interface": {
                "displayName": skill,
                "developerName": PUBLISHER,
                "shortDescription": ("動物たちと課題解決・会議" if skill == "animals-ja"
                                     else "Solve problems with animals"),
                "longDescription": description,
                "category": "Productivity",
                "capabilities": [],
                "composerIcon": "./assets/animals.svg",
                "logo": "./assets/animals.svg",
            },
        }
        entries["assets/animals.svg"] = (ROOT / "animals-release/animals.svg").read_bytes()
        entries[".codex-plugin/plugin.json"] = json.dumps(
            manifest, ensure_ascii=False, indent=2
        ).encode("utf-8")

    # ファイルの更新日時や実行 OS に依存しないようにする。
    target = output / f"{skill}-{service}.zip"
    with TemporaryDirectory(dir=output) as temp:
        archive = Path(temp) / target.name
        with ZipFile(archive, "w") as package:
            for path, data in entries.items():
                info = ZipInfo(path)
                info.create_system = 3
                info.external_attr = 0o100644 << 16
                package.writestr(info, data, compress_type=ZIP_DEFLATED)
        verify(archive, entries, skill, service)
        archive.replace(target)
    print(f"OK {target} ({len(entries)} files)")


def verify(archive, entries, skill, service):
    """実際に展開し、パッケージの入口からスキルと各参照先をたどる。"""
    root = archive.parent / "unpacked"
    if service == "gemini":
        gemini.verify_files(entries, PERSONAS)
    with ZipFile(archive) as package:
        if sorted(package.namelist()) != sorted(entries):
            raise ValueError(archive)
        package.extractall(root)
    for path, data in entries.items():
        if (root / path).read_bytes() != data:
            raise ValueError(path)

    # 登録時に解決されるスキル名とディレクトリを照合する。
    if service == "chatgpt":
        manifest = json.loads((root / ".codex-plugin/plugin.json").read_bytes())
        verify_plugin(root, manifest, skill)
        root = root / manifest["skills"]
    folder = root if service == "gemini" else root / skill
    if service == "gemini":
        gemini.verify_skill(folder, skill)
    metadata = frontmatter(folder / "SKILL.md")
    if metadata["name"] != skill or not 0 < len(metadata["description"]) <= 1024:
        raise ValueError(skill)

    # 標準ペルソナの識別子と表示名を確認する。
    names = set()
    for persona in PERSONAS:
        fields = frontmatter(folder / f"personas/{persona}.md")
        if fields["id"] != persona or not fields["emoji"] or not fields["name"]:
            raise ValueError(persona)
        names.add(fields["name"])
    if len(names) != 10:
        raise ValueError(names)

    # Markdown 内のローカルリンクはスキル内で完結させる。
    for document in folder.rglob("*.md"):
        for link in re.findall(r"\]\(([^)]+)\)", document.read_text(encoding="utf-8")):
            if link.startswith(("https://", "#")):
                continue
            path = (document.parent / link.split("#")[0]).resolve()
            if not path.is_relative_to(folder.resolve()) or not path.is_file():
                raise ValueError(f"{document}: {link}")


def verify_plugin(root, manifest, skill):
    """OpenAI の Codex 形式で必須の項目と同梱アイコンを検査する。"""
    if manifest["name"] != skill or manifest["skills"] != "./skills/":
        raise ValueError(skill)

    # 欠落・空白のみ・文字数超過を項目名付きで報告する。
    interface = manifest["interface"]
    for key, limit in [
        ("interface.developerName", 80), ("author.name", 120),
        ("interface.displayName", 30), ("interface.shortDescription", 30),
        ("interface.longDescription", 4000), ("description", 4000),
    ]:
        value = manifest
        for part in key.split("."):
            value = value.get(part) if isinstance(value, dict) else None
        if not isinstance(value, str) or not value.strip() or len(value) > limit:
            raise ValueError(key)

    # この配布物は外部連携を含まないスキル専用プラグイン。
    if manifest["version"] != VERSION or not re.fullmatch(r"\d+\.\d+\.\d+", VERSION):
        raise ValueError("version")
    if interface["category"] != "Productivity" or interface["capabilities"] != []:
        raise ValueError("interface.category / capabilities")
    for field in ("composerIcon", "logo"):
        icon = interface[field]
        if icon != "./assets/animals.svg" or not (root / icon).is_file():
            raise ValueError(f"interface.{field}")


def frontmatter(path):
    """同梱定義の先頭にある単一行の項目を取り出す。"""
    header = re.match(r"---\n(.*?)\n---\n", path.read_text(encoding="utf-8"), re.S)
    if not header:
        raise ValueError(path)
    return dict(re.findall(r"^([\w-]+): (.*)$", header[1], re.M))


if __name__ == "__main__":
    destination = Path(sys.argv[1]).resolve()
    destination.mkdir(parents=True, exist_ok=True)
    for language in ("ja", "en"):
        for platform in ("claude", "chatgpt", "gemini"):
            build(destination, f"animals-{language}", platform)
