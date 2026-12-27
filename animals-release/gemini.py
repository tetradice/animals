"""Gemini Web 向けに共通手順からローカル専用の操作を取り除く。"""

import json
import re
from pathlib import Path

# 参照資料は実行時に必要なものだけを収録する。
REFERENCES = ("web", "collaboration", "cooperation", "meeting", "persona-format")


def files(personas):
    """Google の対応形式に限定して配布元の一覧を作る。"""
    return [
        "SKILL.md", "WEB.md", "LICENSE", "assets/meeting-meta.json", "personas/COMMON.md",
        *(f"personas/{name}.md" for name in personas),
        *(f"references/{name}.md" for name in REFERENCES),
    ]


def render(path, text, skill, personas):
    """モードの判定・進行・報告と標準定義は各言語の原文を利用する。"""
    ja = skill == "animals-ja"
    if path == "SKILL.md":
        return render_skill(text, ja, personas)
    if path == "WEB.md":
        return text[:text.index("\n## Claude")].rstrip() + "\n"
    if path == "references/web.md":
        text = section(text, "- **Claude", "\n1. ", "")
        return text[:text.index("その他の環境では" if ja else "In other environments,")].rstrip() + "\n"
    if path == "references/meeting.md":
        return render_meeting(text, ja)
    if path == "references/cooperation.md":
        text = section(text, "[Codex](codex.md)", "[Web](web.md)", "")
        return section(text, "待機中の相手には Codex" if ja else "For idle participants use Codex",
                       "初回意見も" if ja else "Display initial opinions", "")
    if path == "references/collaboration.md":
        return text.replace("と `meeting.mjs`" if ja else " and `meeting.mjs`", "")
    if path == "references/persona-format.md":
        return text[:text.index("`personas.mjs`")].rstrip() + "\n"
    return text


def section(text, start, end, replacement):
    """指定区間だけを差し替える。原文の境界が変わったら生成を止める。"""
    begin = text.index(start)
    finish = text.index(end, begin + len(start))
    return text[:begin] + replacement + text[finish:]


def render_skill(text, ja, personas):
    """手動の一覧取得とチャット内のスコープを使い、同梱の案内に誘導する。"""
    text = section(text, "**Node.js" if ja else " **Node.js", "\n\n", "")
    text = section(text, "| スコープ |" if ja else "| Scope |", "- 動物の定義ファイル名" if ja else "- Name files",
                   "チャットで提供された定義、同梱の標準定義の順に使う。\n\n" if ja else
                   "Use definitions provided in this chat first, then bundled defaults.\n\n")
    text = text.replace("表の上（プロジェクト ＞ ユーザー ＞ 標準）", "優先順位の高い")
    text = text.replace("project > user > standard", "chat > standard")
    text = section(text, "- Node.js が使える場合" if ja else "- When available, run `node",
                   "冒頭の `---`" if ja else "Read only the opening",
                   "- 各スコープの定義をファイル名順に調べる（COMMON.md を除く）。" if ja else
                   "- Check each scope in filename order. ")
    # フォルダーを列挙できない環境でも定義を個別にたどれるようにする。
    links = " ".join(f"[{name}](personas/{name}.md)" for name in ["COMMON", *personas])
    heading = "### 有効な一覧の取得" if ja else "### Get the effective list"
    text = text.replace(heading, heading + "\n\n" + links)
    text = text.replace("フルパス", "同梱パス（会話内だけなら空文字）")
    text = text.replace("absolute path", "bundled path (empty for chat-only definitions)")
    text = text.replace("README.md", "WEB.md").replace("persona-management.md", "web.md")
    text = section(text, "、[codex.md]" if ja else ", and the applicable guide for",
                   "[web.md](references/web.md)", "、" if ja else ", ")
    text = text.replace("、保存済み会議のHTML化にも使用する。", "にも使用する。")
    text = text.replace(", for clearing the selection, and for generating HTML from saved meetings.",
                        ", and for clearing the selection.")
    return text.replace(" on the Web |", " |")


def render_meeting(text, ja):
    """ディレクトリ初期化は手動手順を残し、HTML 出力の代わりに記録状況を示す。"""
    text = section(text, "\n3. **", "\n4. **",
                   "\n3. 保存可能なら下の手動初期化で新しい `MEETING_DIR` を作る。" if ja else
                   "\n3. If writable, create a fresh `MEETING_DIR` using manual initialization below.")
    text = section(text, "1. `~/.agents/" if ja else "1. Create `~/.agents/", "\n2. ",
                   "1. 一時領域を使う。" if ja else "1. Use temporary storage.")
    text = section(text, "4. ユーザーがHTML" if ja else "4. Only if the user explicitly requested HTML",
                   "\n5. ", "4. 保存・返却できた範囲を確認する。" if ja else
                   "4. Check what was saved and delivered.")
    # チャット上の定義にはローカルの絶対パスが存在しない。
    text = text.replace("`project`・`user`・`standard` のいずれか、`path` は定義のフルパス",
                        "`chat` または `standard`、`path` は同梱パス（会話内だけなら空文字）")
    text = text.replace("`project`, `user`, or `standard` and `path` to the absolute definition path",
                        "`chat` or `standard` and `path` to the bundled path or an empty string for chat-only definitions")
    heading = "## HTMLレポートの生成" if ja else "## Generate an HTML report"
    return text[:text.index(heading)] + heading + "\n\n" + (
        "Gemini 版では生成できないと伝え、記録があれば結論と未解決点を本文で返す。\n" if ja else
        "Explain that HTML is unavailable in Gemini. Report conclusions and open issues from available records in chat.\n")


def verify_files(entries, personas):
    """展開前に単一スキルの構成、拡張子、展開後サイズを検査する。"""
    expected = set(files(personas)) - {"LICENSE"} | {"LICENSE.txt"}
    if set(entries) != expected:
        raise ValueError(f"Gemini ZIP paths: {set(entries) ^ expected}")
    if any(Path(name).suffix not in {".txt", ".md", ".json"} for name in entries):
        raise ValueError("Gemini file type")
    if len(entries) > 100 or sum(map(len, entries.values())) >= 100_000_000:
        raise ValueError("Gemini package size")
    if len(entries["SKILL.md"]) >= 10_000_000:
        raise ValueError("Gemini SKILL.md size")


def verify_skill(folder, skill):
    """配布する YAML は name、description の単一行プレーン文字列だけに限定する。"""
    text = (folder / "SKILL.md").read_text(encoding="utf-8")
    header = re.fullmatch(r"---\nname: ([a-z0-9]+(?:-[a-z0-9]+)*)\ndescription: ([^\n]+)\n---\n(.*)", text, re.S)
    if not header:
        raise ValueError("Gemini YAML")
    name, description, body = header.groups()
    if name != skill or len(name) > 64 or not body.strip():
        raise ValueError("Gemini skill name or body")
    if (len(description) > 1024 or not description[0].isalpha()
            or re.search(r":(?:\s|$)|\s#|[\x00-\x1f]", description)):
        raise ValueError("Gemini description")
    # スキル名だけではなく、説明とモード本文の言語も確認する。
    terms = ("動物", "課題解決モード", "会議モード") if skill == "animals-ja" else (
        "animal", "problem-solving mode", "meeting mode")
    if terms[0] not in description.lower() or not all(term in body.lower() for term in terms):
        raise ValueError("Gemini language or modes")

    # Markdown リンク以外のコマンド例やひな形も確認する。
    if not (folder / "personas/COMMON.md").read_text(encoding="utf-8").strip():
        raise ValueError("Gemini COMMON.md")
    json.loads((folder / "assets/meeting-meta.json").read_bytes())
    for doc in folder.rglob("*.md"):
        if re.search(r"\.mjs\b|meeting-template\.html|~\/\.agents/|\bscripts/", doc.read_text(encoding="utf-8")):
            raise ValueError(f"Gemini local reference: {doc}")
