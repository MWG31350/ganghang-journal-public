#!/usr/bin/env python3
"""Validate the public issue catalog before every static deployment."""

import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]


def main() -> int:
    issues = json.loads((ROOT / "contracts/content/issues.json").read_text(encoding="utf-8"))
    problems: list[str] = []
    slugs: set[str] = set()
    total_news = 0

    if not isinstance(issues, list) or not issues:
        problems.append("期号目录必须是非空数组")

    for issue in issues:
        label = issue.get("issueNumber", "未命名期号")
        slug = issue.get("slug", "")
        if not slug or slug in slugs:
            problems.append(f"{label}：slug 为空或重复")
        slugs.add(slug)
        for field in ("title", "summary", "coverTheme", "publishedAt", "window", "compiledAt"):
            if not issue.get(field):
                problems.append(f"{label}：缺少 {field}")
        if issue.get("coverTheme") not in {"green", "routes", "momentum"}:
            problems.append(f"{label}：封面主题无效")
        sections = issue.get("sections", [])
        if not sections:
            problems.append(f"{label}：没有公开板块")
        section_ids: set[str] = set()
        news_ids: set[str] = set()
        for section in sections:
            if section.get("id") in {"excluded", "sources"}:
                problems.append(f"{label}：包含不应公开的内部编辑板块 {section.get('id')}")
            if not section.get("id") or section.get("id") in section_ids:
                problems.append(f"{label}：板块 id 为空或重复")
            section_ids.add(section.get("id", ""))
            for block in section.get("blocks", []):
                if block.get("type") == "paragraph" and block.get("text", "").startswith("附：本期剔除项说明"):
                    problems.append(f"{label}：包含内部剔除项说明")
                if block.get("type") != "news":
                    continue
                for item in block.get("items", []):
                    total_news += 1
                    if item.get("id") in news_ids:
                        problems.append(f"{label}：动态 id 重复 {item.get('id')}")
                    news_ids.add(item.get("id", ""))
                    for field in ("title", "summary", "evidence", "impact", "region", "category"):
                        if not item.get(field):
                            problems.append(f"{label} / {item.get('id')}：缺少 {field}")

    if problems:
        print("公开内容检查失败：", file=sys.stderr)
        for problem in problems:
            print(f"- {problem}", file=sys.stderr)
        return 1

    print(f"公开内容检查通过：{len(issues)} 期、{total_news} 条动态，slug、板块和动态标识有效。")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
