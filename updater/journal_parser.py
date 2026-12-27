"""Extract the journal's public content model from DOCX or table-based PDF files."""

from __future__ import annotations

from calendar import monthrange
from datetime import date
from pathlib import Path
import re
from typing import Any

from docx import Document
from docx.table import Table
from docx.text.paragraph import Paragraph
import pdfplumber

MONTHS = ("JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER")
MAIN_HEADING = re.compile(r"^[一二三四五六七八九十]+、")
SUB_HEADING = re.compile(r"^（[一二三四五六七八九十]+）")
INTERNAL_HEADING = re.compile(r"剔除项?说明|本期主要信源|信息来源说明")
NUMBERED_LIST_ITEM = re.compile(r"^(?:\d+[．、]\s*|\d+\.\s+)")
DATE_RE = re.compile(r"(20\d{2})年(\d{1,2})月(\d{1,2})日")


def clean(value: Any) -> str:
    if value is None:
        return ""
    text = re.sub(r"\s+", " ", str(value).replace("\n", "")).strip()
    if "“" not in text:
        text = re.sub(r"”([^”]+)”", r"“\1”", text)
    return text


def compact(value: Any) -> str:
    return re.sub(r"\s+", "", str(value or ""))


def join_text(left: str, right: str) -> str:
    if not left:
        return right
    if not right:
        return left
    separator = " " if left[-1:].isascii() and left[-1:].isalnum() and right[:1].isascii() and right[:1].isalnum() else ""
    return left + separator + right


def issue_period(filename: str, full_text: str) -> tuple[int, int, str] | None:
    match = re.search(r"(20\d{2})\s*年\s*(\d{1,2})\s*月\s*([上下])", filename)
    if not match:
        match = re.search(r"(20\d{2})\s*年\s*(\d{1,2})\s*月\s*([上下])", full_text[:5000])
    if not match:
        return None
    return int(match.group(1)), int(match.group(2)), match.group(3)


def section_kind(title: str, index: int) -> str:
    if "剔除" in title:
        return "excluded"
    if "信源" in title or "信息来源" in title:
        return "sources"
    if "深圳港" in title and "数据" in title:
        return "port-data"
    if "半月" in title and "动态" in title:
        return "news"
    if "运价" in title:
        return "freight"
    if "上期" in title and ("落实" in title or "跟踪" in title):
        return "follow-up"
    if "下期" in title and "跟踪" in title:
        return "next"
    return f"section-{index}"


def new_section(title: str, index: int) -> dict[str, Any]:
    return {"id": section_kind(title, index), "title": title, "blocks": []}


def table_rows(table: list[list[Any]]) -> list[list[str]]:
    return [[clean(cell) for cell in row] for row in table]


def news_mapping(header: list[str]) -> dict[str, int] | None:
    mapping: dict[str, int] = {}
    for index, raw in enumerate(header):
        cell = compact(raw)
        if cell in {"序号", "序", "号"} or "序号" in cell:
            mapping["number"] = index
        elif "地域" in cell:
            mapping["region"] = index
        elif "业务维度" in cell or cell in {"分类", "类别", "业务类别"}:
            mapping["category"] = index
        elif "标题" in cell:
            mapping["title"] = index
        elif "摘要" in cell:
            mapping["summary"] = index
        elif "依据" in cell:
            mapping["evidence"] = index
        elif "影响评估" in cell:
            mapping["impact"] = index
    required = {"number", "region", "category", "title", "summary", "evidence", "impact"}
    return mapping if required <= mapping.keys() else None


def finish_news_item(item: dict[str, Any]) -> dict[str, Any]:
    item["id"] = f"news-{item['number']}"
    return item


def parse_news_table(
    table: list[list[Any]], current: dict[str, Any] | None = None,
) -> tuple[list[dict[str, Any]], dict[str, Any] | None]:
    """Parse one table and carry its final row into a continued table if needed."""
    rows = table_rows(table)
    if not rows:
        return [], current
    mapping = news_mapping(rows[0])
    if mapping is None:
        return [], current
    items: list[dict[str, Any]] = []

    for row in rows[1:]:
        if len(row) < len(rows[0]):
            row = row + [""] * (len(rows[0]) - len(row))
        first = compact(row[mapping["number"]])
        if first in {"序号", "号"}:
            continue
        if first.isdigit():
            if current is not None:
                items.append(finish_news_item(current))
            current = {
                "number": int(first),
                "region": clean(row[mapping["region"]]),
                "category": clean(row[mapping["category"]]),
                "title": clean(row[mapping["title"]]),
                "summary": clean(row[mapping["summary"]]),
                "evidence": clean(row[mapping["evidence"]]),
                "impact": clean(row[mapping["impact"]]),
            }
        elif current is not None:
            for field in ("region", "category", "title", "summary", "evidence", "impact"):
                current[field] = join_text(current[field], clean(row[mapping[field]]))
    return items, current


def list_block(items: list[str]) -> dict[str, Any]:
    return {"type": "list", "items": [NUMBERED_LIST_ITEM.sub("", clean(item)) for item in items if clean(item)]}


def data_table(table: list[list[Any]]) -> dict[str, Any] | None:
    rows = table_rows(table)
    rows = [row for row in rows if any(row)]
    if len(rows) < 2:
        return None
    width = len(rows[0])
    normalized = [(row + [""] * width)[:width] for row in rows]
    return {"type": "table", "headers": normalized[0], "rows": normalized[1:]}


def default_metadata(filename: str, full_text: str, sections: list[dict[str, Any]], news_count: int) -> dict[str, Any]:
    period = issue_period(filename, full_text)
    if period:
        year, month, half = period
        issue_number = f"{year}年{month}月{half}"
        slug = f"{year}-{month:02d}-{'early' if half == '上' else 'late'}"
        issue_label = f"{MONTHS[month - 1]} {'I' if half == '上' else 'II'} · {year}"
        day = 16 if half == "上" else monthrange(year, month)[1]
        compiled = f"{year}年{month}月{day}日"
        window = f"{year}年{month}月{1 if half == '上' else 16}日—{month}月{15 if half == '上' else day}日"
    else:
        issue_number = Path(filename).stem
        slug = "new-issue"
        issue_label = "PORT & SHIPPING REVIEW"
        compiled = ""
        window = ""

    compiled_match = re.search(r"编制日期[：:]\s*(20\d{2})年(\d{1,2})月(\d{1,2})日", full_text[:10000])
    standalone_dates = re.findall(r"(?m)^\s*(20\d{2}年\d{1,2}月\d{1,2}日)\s*$", full_text)
    if compiled_match:
        year, month, day = compiled_match.groups()
        compiled = f"{int(year)}年{int(month)}月{int(day)}日"
    elif standalone_dates:
        year, month, day = DATE_RE.fullmatch(standalone_dates[-1]).groups()
        compiled = f"{int(year)}年{int(month)}月{int(day)}日"
    window_match = re.search(r"(?:信息|统计)窗口[：:]\s*([^\n]{8,180})", full_text)
    if window_match:
        raw_window = re.split(r"编制日期|上期比对|筛选说明|附：", window_match.group(1), maxsplit=1)[0]
        raw_window = raw_window.split("；", 1)[0].rstrip("。 ")
        window = clean(raw_window).replace("至", "—")
        window = re.sub(r"\s*年\s*", "年", window)
        window = re.sub(r"\s*月\s*", "月", window)
        window = re.sub(r"\s*日\s*", "日", window)

    intro_candidates = [
        clean(line) for line in full_text.splitlines()
        if len(clean(line)) >= 45 and not clean(line).startswith((
            "信息窗口", "统计窗口", "编制日期", "筛选说明", "附：", "本期剔除", "本期主要信源",
        ))
    ]
    if period:
        dynamic = f"，共收录{news_count}条半月动态" if news_count else ""
        summary = f"{issue_number}港航信息整理{dynamic}，内容涵盖港口运行、航运网络与后续跟踪，供专业研究与信息交流。"
    else:
        summary = intro_candidates[0][:240] if intro_candidates else ""
    theme = "momentum"
    if re.search(r"绿色|甲醇|续航", full_text[:8000]):
        theme = "green"
    elif re.search(r"苏伊士|复航|航线|分流", full_text[:8000]):
        theme = "routes"

    return {
        "slug": slug,
        "issueNumber": issue_number,
        "issueLabel": issue_label,
        "title": f"{issue_number}港航观察" if period else Path(filename).stem,
        "englishTitle": "PORT & SHIPPING REVIEW",
        "coverTheme": theme,
        "summary": summary,
        "window": window,
        "compiledAt": compiled,
        "publishedAt": f"{date.today().isoformat()}T08:00:00.000Z",
        "stats": [
            {"value": f"{news_count}条", "label": "半月港航动态"},
            {"value": f"{len(sections)}个", "label": "公开内容板块"},
            {
                "value": f"{sum(1 for section in sections for block in section['blocks'] if block.get('type') == 'table')}张",
                "label": "结构化数据表",
            },
        ],
        "intro": [],
        "sections": sections,
    }


def parse_docx(path: Path) -> tuple[dict[str, Any], list[str]]:
    document = Document(path)
    warnings: list[str] = []
    sections: list[dict[str, Any]] = []
    current: dict[str, Any] | None = None
    pending_news: dict[str, Any] | None = None
    intro: list[str] = []
    all_text: list[str] = []
    list_items: list[str] = []
    skipped_internal = 0

    def flush_list() -> None:
        nonlocal list_items
        if current is not None and list_items:
            current["blocks"].append(list_block(list_items))
        list_items = []

    def ensure_news_section() -> dict[str, Any]:
        nonlocal current
        section = next((item for item in sections if item["id"] == "news"), None)
        if section is None:
            section = new_section(f"{len(sections) + 1}、半月港航动态", len(sections) + 1)
            section["id"] = "news"
            sections.append(section)
        current = section
        return section

    def ensure_news_block() -> dict[str, Any]:
        section = ensure_news_section()
        block = next((item for item in section["blocks"] if item.get("type") == "news"), None)
        if block is None:
            block = {"type": "news", "items": []}
            section["blocks"].append(block)
        return block

    def finish_pending_news() -> None:
        nonlocal pending_news
        if pending_news is not None:
            ensure_news_block()["items"].append(finish_news_item(pending_news))
            pending_news = None

    def add_table(table: Table) -> None:
        nonlocal current, pending_news
        rows = [[cell.text for cell in row.cells] for row in table.rows]
        cleaned_rows = table_rows(rows)
        mapping = news_mapping(cleaned_rows[0]) if cleaned_rows else None
        if mapping is not None:
            flush_list()
            block = ensure_news_block()
            items, pending_news = parse_news_table(rows, pending_news)
            block["items"].extend(items)
            return
        finish_pending_news()
        block = data_table(rows)
        if block is not None:
            flush_list()
            if current is None:
                current = new_section(f"{len(sections) + 1}、数据与资料", len(sections) + 1)
                sections.append(current)
                warnings.append("有表格未匹配到明确板块，已放入“数据与资料”，请核对。")
            current["blocks"].append(block)

    for element in document.element.body.iterchildren():
        if element.tag.endswith("}tbl"):
            if current is not None and current["id"] in {"excluded", "sources"}:
                continue
            add_table(Table(element, document))
            continue
        if not element.tag.endswith("}p"):
            continue
        paragraph = Paragraph(element, document)
        text = clean(paragraph.text)
        if not text:
            continue
        all_text.append(text)
        is_main = bool(MAIN_HEADING.match(text)) or INTERNAL_HEADING.search(text)
        if is_main:
            flush_list()
            finish_pending_news()
            title = text.replace("【", "").replace("】", "")
            current = new_section(title, len(sections) + 1)
            sections.append(current)
            if current["id"] in {"excluded", "sources"}:
                skipped_internal += 1
            continue
        if current is not None and current["id"] in {"excluded", "sources"}:
            continue
        if SUB_HEADING.match(text) or (paragraph.style.name.startswith("Heading") and current is not None):
            flush_list()
            current["blocks"].append({"type": "heading", "text": text})
            continue
        if current is None:
            if paragraph.style.name in {"Title", "Subtitle"} or text.startswith("港航信息半月汇总") or re.fullmatch(r"[（(].*?[上下].*?[）)]", text):
                continue
            if len(text) >= 20 and not re.fullmatch(r"20\d{2}年\d{1,2}月\d{1,2}日", text):
                intro.append(text)
            continue
        if current["id"] in {"next", "follow-up"} and NUMBERED_LIST_ITEM.match(text):
            list_items.append(text)
        else:
            flush_list()
            current["blocks"].append({"type": "paragraph", "text": text})
    flush_list()
    finish_pending_news()
    sections = [section for section in sections if section["id"] not in {"excluded", "sources"} and section["blocks"]]
    if not sections:
        raise ValueError("未识别到可发布的公开板块。请确认原稿包含“一、”“二、”等主标题和正文。")
    news_count = count_news(sections)
    issue = default_metadata(path.name, "\n".join(all_text), sections, news_count)
    issue["intro"] = intro
    if skipped_internal:
        warnings.append(f"已自动排除 {skipped_internal} 个内部编辑板块，请核对正文边界。")
    if not news_count:
        warnings.append("未识别到七列表格中的半月动态；若本期确实没有动态，可核对后继续。")
    warnings.extend(sequence_warnings(sections))
    return issue, warnings


def parse_pdf(path: Path) -> tuple[dict[str, Any], list[str]]:
    warnings: list[str] = []
    sections: list[dict[str, Any]] = []
    intro: list[str] = []
    all_text: list[str] = []
    skipped_internal = 0
    current: dict[str, Any] | None = None
    pending_news: dict[str, Any] | None = None

    def ensure_section(title: str) -> dict[str, Any]:
        nonlocal current, skipped_internal
        section = new_section(title, len(sections) + 1)
        sections.append(section)
        current = section
        if section["id"] in {"excluded", "sources"}:
            skipped_internal += 1
        return section

    def public_current() -> dict[str, Any] | None:
        return current if current is not None and current["id"] not in {"excluded", "sources"} else None

    def ensure_news_block() -> dict[str, Any]:
        section = next((item for item in sections if item["id"] == "news"), None)
        if section is None:
            section = ensure_section("半月港航动态")
            section["id"] = "news"
        block = next((item for item in section["blocks"] if item.get("type") == "news"), None)
        if block is None:
            block = {"type": "news", "items": []}
            section["blocks"].append(block)
        return block

    def finish_pending_news() -> None:
        nonlocal pending_news
        if pending_news is not None:
            ensure_news_block()["items"].append(finish_news_item(pending_news))
            pending_news = None

    with pdfplumber.open(path) as pdf:
        if not pdf.pages:
            raise ValueError("PDF 没有可读取的页面")
        for page_number, page in enumerate(pdf.pages, 1):
            found_tables = sorted(page.find_tables(), key=lambda item: item.bbox[1])
            # Extract narrative outside table rectangles. This prevents a PDF's
            # visible table text from being inserted once as a paragraph and
            # again as a structured table.
            text_parts: list[str] = []
            last_y = 0.0
            for found_table in found_tables:
                top = max(last_y, float(found_table.bbox[1]))
                if top > last_y:
                    text_parts.append(page.crop((0, last_y, page.width, top)).extract_text() or "")
                last_y = max(last_y, float(found_table.bbox[3]))
            if last_y < page.height:
                text_parts.append(page.crop((0, last_y, page.width, page.height)).extract_text() or "")
            page_text = "\n".join(part for part in text_parts if part)
            all_text.append(page_text)
            paragraph = ""
            list_items: list[str] = []

            def flush_paragraph() -> None:
                nonlocal paragraph
                section = public_current()
                if paragraph and current is None:
                    intro.append(clean(paragraph))
                elif paragraph and section is not None:
                    if section["id"] == "news":
                        section["description"] = clean(paragraph)
                    else:
                        section["blocks"].append({"type": "paragraph", "text": clean(paragraph)})
                paragraph = ""

            def flush_list() -> None:
                nonlocal list_items
                section = public_current()
                if list_items and section is not None:
                    section["blocks"].append(list_block(list_items))
                list_items = []

            for raw_line in page_text.splitlines():
                line = clean(raw_line)
                if not line or re.fullmatch(r"[—–-]?\s*\d+\s*[—–-]?", line):
                    continue
                if MAIN_HEADING.match(line) or INTERNAL_HEADING.search(line):
                    flush_paragraph()
                    flush_list()
                    finish_pending_news()
                    ensure_section(line)
                    continue
                section = public_current()
                if section is None:
                    if current is None:
                        is_metadata = line.startswith(("港航信息半月汇总", "信息窗口", "统计窗口", "编制日期"))
                        is_issue_period = bool(re.fullmatch(r"[（(].*?[上下].*?[）)]", line))
                        is_wrapped_date = not paragraph and (line == "日" or DATE_RE.fullmatch(line))
                        if not is_metadata and not is_issue_period and not is_wrapped_date:
                            paragraph = join_text(paragraph, line)
                    continue
                if SUB_HEADING.match(line) and len(line) <= 60:
                    flush_paragraph()
                    flush_list()
                    section["blocks"].append({"type": "heading", "text": line})
                    continue
                if section["id"] in {"next", "follow-up"} and NUMBERED_LIST_ITEM.match(line):
                    flush_paragraph()
                    if list_items:
                        section["blocks"].append(list_block(list_items))
                        list_items = []
                    list_items = [line]
                elif list_items:
                    list_items[-1] = join_text(list_items[-1], line)
                else:
                    paragraph = join_text(paragraph, line)
            flush_paragraph()
            flush_list()

            for table in [found_table.extract() for found_table in found_tables]:
                section = public_current()
                if section is None:
                    continue
                cleaned_rows = table_rows(table)
                mapping = news_mapping(cleaned_rows[0]) if cleaned_rows else None
                if mapping is not None:
                    block = ensure_news_block()
                    items, pending_news = parse_news_table(table, pending_news)
                    block["items"].extend(items)
                    continue
                finish_pending_news()
                section = public_current()
                if section is None:
                    continue
                block = data_table(table)
                if block is not None:
                    section["blocks"].append(block)

    finish_pending_news()
    sections = [section for section in sections if section["id"] not in {"excluded", "sources"} and section["blocks"]]
    for section in sections:
        merged_blocks: list[dict[str, Any]] = []
        for block in section["blocks"]:
            if merged_blocks and block.get("type") == "list" and merged_blocks[-1].get("type") == "list":
                merged_blocks[-1]["items"].extend(block["items"])
            else:
                merged_blocks.append(block)
        section["blocks"] = merged_blocks
    if len("".join(all_text)) < 100:
        raise ValueError("PDF 几乎没有可提取文字，可能是扫描件。请先进行可靠的 OCR，并确认文字和七列表格可提取后重新上传；本次没有生成可发布内容。")
    if not sections:
        raise ValueError("未识别到可发布的公开板块。请确认 PDF 含可选中文字、明确的章节标题和表格线，而不是扫描图片。")
    news_count = count_news(sections)
    if not news_count:
        raise ValueError("未识别到七列半月动态表格。该 PDF 的表格结构不足以可靠发布，请改用 DOCX 原稿，或先修复 PDF 表格后重试。")
    issue = default_metadata(path.name, "\n".join(all_text), sections, news_count)
    issue["intro"] = intro
    if skipped_internal:
        warnings.append(f"已自动排除 {skipped_internal} 个内部编辑板块，请核对正文边界。")
    warnings.extend(sequence_warnings(sections))
    return issue, warnings


def count_news(sections: list[dict[str, Any]]) -> int:
    return sum(len(block.get("items", [])) for section in sections for block in section["blocks"] if block.get("type") == "news")


def sequence_warnings(sections: list[dict[str, Any]]) -> list[str]:
    result: list[str] = []
    for section in sections:
        for block in section["blocks"]:
            if block.get("type") != "news":
                continue
            numbers = [item["number"] for item in block["items"]]
            if numbers != list(range(1, len(numbers) + 1)):
                result.append(f"动态序号为 {numbers}，不是从 1 开始的连续序号，请核对跨页表格。")
            if len({item["id"] for item in block["items"]}) != len(block["items"]):
                result.append("存在重复动态标识，请核对序号。")
    return result


def parse_document(path: Path) -> tuple[dict[str, Any], list[str]]:
    suffix = path.suffix.lower()
    if suffix == ".docx":
        return parse_docx(path)
    if suffix == ".pdf":
        return parse_pdf(path)
    raise ValueError("仅支持 .docx 和包含可提取文字、表格的 .pdf 文件")
