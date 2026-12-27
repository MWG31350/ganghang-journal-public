#!/usr/bin/env python3
"""Loopback-only journal updater. No uploaded file leaves this computer."""

from __future__ import annotations

import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import mimetypes
import os
from pathlib import Path
import re
import secrets
import shutil
import subprocess
import sys
import tempfile
import threading
from urllib.parse import unquote, urlparse
import webbrowser

from journal_parser import count_news, parse_document

ROOT = Path(__file__).resolve().parents[1]
STATIC = Path(__file__).resolve().parent / "static"
CATALOG = ROOT / "contracts" / "content" / "issues.json"
DIST = ROOT / "dist"
TOKEN = secrets.token_urlsafe(32)
MAX_FILE = 40 * 1024 * 1024
MAX_UPLOAD = MAX_FILE + 1024 * 1024  # Multipart headers are not part of the file limit.
MAX_JSON = 15 * 1024 * 1024
PUBLISH_LOCK = threading.Lock()
ALLOWED_ISSUE_FIELDS = {
    "slug", "issueNumber", "issueLabel", "volumeLabel", "title", "englishTitle",
    "coverTheme", "summary", "window", "compiledAt", "publishedAt", "stats", "intro", "sections",
}
ALLOWED_BLOCKS = {"paragraph", "heading", "table", "news", "list"}


def read_catalog() -> list[dict]:
    return json.loads(CATALOG.read_text(encoding="utf-8"))


def validate_issue(issue: object) -> tuple[dict, list[str]]:
    errors: list[str] = []
    if not isinstance(issue, dict):
        return {}, ["期号数据格式无效"]
    if set(issue) - ALLOWED_ISSUE_FIELDS:
        errors.append("期号包含不支持的字段")
    for field in ("slug", "issueNumber", "title", "summary", "publishedAt", "compiledAt", "window"):
        if not isinstance(issue.get(field), str) or not issue.get(field, "").strip():
            errors.append(f"请完整填写 {field}")
    slug = issue.get("slug", "")
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug) or len(slug) > 120:
        errors.append("slug 只能使用小写英文、数字和短横线")
    if issue.get("coverTheme") not in {"green", "routes", "momentum"}:
        errors.append("封面主题无效")
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z", issue.get("publishedAt", "")):
        errors.append("网页发布日期格式无效")
    sections = issue.get("sections")
    if not isinstance(sections, list) or not sections:
        errors.append("至少需要保留一个公开板块")
        return issue, errors
    section_ids: set[str] = set()
    news_ids: set[str] = set()
    for section in sections:
        if not isinstance(section, dict):
            errors.append("板块格式无效")
            continue
        section_id = section.get("id", "")
        if section_id in {"excluded", "sources"}:
            errors.append("不能发布内部剔除项或信源说明板块")
        if not re.fullmatch(r"[a-z0-9-]{1,80}", section_id) or section_id in section_ids:
            errors.append("板块标识为空、重复或格式无效")
        section_ids.add(section_id)
        if not isinstance(section.get("title"), str) or not section.get("title", "").strip():
            errors.append("板块标题不能为空")
        blocks = section.get("blocks")
        if not isinstance(blocks, list) or not blocks:
            errors.append(f"板块 {section_id} 没有正文")
            continue
        for block in blocks:
            if not isinstance(block, dict) or block.get("type") not in ALLOWED_BLOCKS:
                errors.append(f"板块 {section_id} 含不支持的内容块")
                continue
            if block["type"] == "news":
                for item in block.get("items", []):
                    if not isinstance(item, dict):
                        errors.append("动态格式无效")
                        continue
                    news_id = item.get("id", "")
                    if news_id in news_ids:
                        errors.append(f"动态标识重复：{news_id}")
                    news_ids.add(news_id)
                    for field in ("id", "region", "category", "title", "summary", "evidence", "impact"):
                        if not isinstance(item.get(field), str) or not item.get(field, "").strip():
                            errors.append(f"动态 {news_id or '未知'} 缺少 {field}")
                    if not isinstance(item.get("number"), int):
                        errors.append(f"动态 {news_id} 序号无效")
    if len(json.dumps(issue, ensure_ascii=False)) > 5_000_000:
        errors.append("单期内容过大，请检查是否误嵌入了图片或附件")
    return issue, errors


def npm_command() -> str:
    name = "npm.cmd" if os.name == "nt" else "npm"
    return shutil.which(name) or name


def run_checked(command: list[str]) -> tuple[bool, str]:
    try:
        result = subprocess.run(
            command,
            cwd=ROOT,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=240,
            shell=False,
        )
    except FileNotFoundError:
        return False, f"未找到命令：{command[0]}。请先安装 Node.js 22，并重新打开本地工具。"
    except subprocess.TimeoutExpired:
        return False, f"命令执行超时：{' '.join(command)}"
    output = (result.stdout + "\n" + result.stderr).strip()
    return result.returncode == 0, output[-6000:]


def publish_issue(issue: dict, allow_replace: bool) -> dict:
    issue, errors = validate_issue(issue)
    if errors:
        raise ValueError("；".join(errors))
    catalog = read_catalog()
    duplicate = any(item.get("slug") == issue["slug"] for item in catalog)
    if duplicate and not allow_replace:
        raise ValueError("该 slug 已存在。若确需替换同期内容，请勾选“确认替换已有期号”。")

    updated = [item for item in catalog if item.get("slug") != issue["slug"]]
    updated.append(issue)
    updated.sort(key=lambda item: item.get("publishedAt", ""), reverse=True)
    original_text = CATALOG.read_text(encoding="utf-8")
    temp_path = CATALOG.with_suffix(".json.tmp")
    try:
        temp_path.write_text(json.dumps(updated, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        temp_path.replace(CATALOG)
        for command in (
            [sys.executable, "scripts/check_content.py"],
            [npm_command(), "run", "check"],
            [npm_command(), "run", "build"],
        ):
            ok, output = run_checked(command)
            if not ok:
                raise RuntimeError(f"自动检查未通过：{' '.join(command)}\n{output}")
    except Exception:
        CATALOG.write_text(original_text, encoding="utf-8")
        raise
    finally:
        temp_path.unlink(missing_ok=True)
    return {"issues": len(updated), "news": count_news(issue["sections"]), "replaced": duplicate}


class Handler(BaseHTTPRequestHandler):
    server_version = "GanghangLocalUpdater/1.0"

    def log_message(self, fmt: str, *args: object) -> None:
        print(f"[本地期刊工具] {fmt % args}")

    def local_request(self) -> bool:
        host = (self.headers.get("Host") or "").split(":")[0].strip("[]").lower()
        if host not in {"127.0.0.1", "localhost"}:
            return False
        origin = self.headers.get("Origin")
        return not origin or (urlparse(origin).hostname or "").lower() in {"127.0.0.1", "localhost"}

    def send_bytes(self, content: bytes, content_type: str, status: int = 200) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.end_headers()
        self.wfile.write(content)

    def send_json(self, data: object, status: int = 200) -> None:
        self.send_bytes(json.dumps(data, ensure_ascii=False).encode("utf-8"), "application/json; charset=utf-8", status)

    def authorized(self) -> bool:
        return secrets.compare_digest(self.headers.get("X-Local-Token", ""), TOKEN)

    def do_GET(self) -> None:
        if not self.local_request():
            self.send_json({"error": "仅允许本机访问"}, 403)
            return
        path = unquote(urlparse(self.path).path)
        if path == "/api/status":
            catalog = read_catalog()
            self.send_json({
                "issues": len(catalog),
                "news": sum(count_news(item.get("sections", [])) for item in catalog),
                "slugs": [item.get("slug") for item in catalog],
                "nodeReady": shutil.which("node") is not None and shutil.which("npm.cmd" if os.name == "nt" else "npm") is not None and (ROOT / "node_modules").is_dir(),
            })
            return
        if path == "/":
            html = (STATIC / "index.html").read_text(encoding="utf-8").replace("__LOCAL_TOKEN__", TOKEN)
            self.send_bytes(html.encode("utf-8"), "text/html; charset=utf-8")
            return
        if path.startswith("/static/"):
            self.serve_file(STATIC, path.removeprefix("/static/"))
            return
        if path == "/favicon.svg":
            self.serve_file(ROOT / "public", "favicon.svg")
            return
        if path == "/preview/" or path == "/preview":
            self.serve_file(DIST, "index.html")
            return
        if path.startswith("/assets/") or path in {"/manifest.webmanifest", "/sw.js"}:
            self.serve_file(DIST, path.lstrip("/"))
            return
        self.send_json({"error": "页面不存在"}, 404)

    def serve_file(self, base: Path, relative: str) -> None:
        candidate = (base / relative).resolve()
        if base.resolve() not in candidate.parents or not candidate.is_file():
            self.send_json({"error": "文件不存在"}, 404)
            return
        content_type = mimetypes.guess_type(candidate.name)[0] or "application/octet-stream"
        if content_type.startswith("text/") or candidate.suffix in {".js", ".json", ".webmanifest"}:
            content_type += "; charset=utf-8"
        self.send_bytes(candidate.read_bytes(), content_type)

    def do_POST(self) -> None:
        if not self.local_request() or not self.authorized():
            self.send_json({"error": "本机安全校验失败，请从工具启动页重新打开"}, 403)
            return
        path = urlparse(self.path).path
        try:
            if path == "/api/analyze":
                self.analyze()
            elif path == "/api/publish":
                self.publish()
            else:
                self.send_json({"error": "接口不存在"}, 404)
        except Exception as error:
            self.send_json({"error": str(error)}, 400)

    def analyze(self) -> None:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0 or length > MAX_UPLOAD:
            raise ValueError("文件为空或超过 40 MiB 限制")
        content_type = self.headers.get("Content-Type", "")
        match = re.search(r"multipart/form-data;\s*boundary=(.+)", content_type)
        if not match:
            raise ValueError("请选择 DOCX 或 PDF 文件")
        boundary = match.group(1).strip('"').encode("ascii")
        body = self.rfile.read(length)
        marker = b"--" + boundary
        file_bytes: bytes | None = None
        filename = ""
        for part in body.split(marker):
            if b"Content-Disposition" not in part or b"filename=" not in part:
                continue
            header, separator, content = part.partition(b"\r\n\r\n")
            if not separator:
                continue
            name_match = re.search(rb'filename="([^"]*)"', header)
            if name_match:
                filename = name_match.group(1).decode("utf-8", errors="replace")
                file_bytes = content.removesuffix(b"\r\n")
                break
        if not file_bytes or not filename:
            raise ValueError("没有读取到有效附件")
        # Browsers may send a Windows fake path. Keep only a harmless basename
        # for period recognition; the temporary parser path never uses folders
        # supplied by the client.
        filename = filename.replace("\\", "/").split("/")[-1]
        filename = re.sub(r"[\x00-\x1f\x7f]", "", filename).strip().strip(".")
        if not filename:
            raise ValueError("附件文件名无效，请重命名后重新上传")
        if len(file_bytes) > MAX_FILE:
            raise ValueError("原稿超过 40 MiB，请压缩图片后再试")
        suffix = Path(filename).suffix.lower()
        if suffix not in {".docx", ".pdf"}:
            raise ValueError("仅支持 .docx 和 .pdf；旧版 .doc 请先另存为 .docx")
        if len(filename) > 180:
            filename = filename[:180 - len(suffix)] + suffix
        if suffix == ".docx" and not file_bytes.startswith(b"PK"):
            raise ValueError("DOCX 文件格式无效")
        if suffix == ".pdf" and not file_bytes.startswith(b"%PDF"):
            raise ValueError("PDF 文件格式无效")
        with tempfile.TemporaryDirectory(prefix="ganghang-local-") as directory:
            # Preserve the sanitized Chinese basename for period recognition.
            source = Path(directory) / filename
            source.write_bytes(file_bytes)
            issue, warnings = parse_document(source)
        self.send_json({"issue": issue, "warnings": warnings, "filename": filename})

    def publish(self) -> None:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0 or length > MAX_JSON:
            raise ValueError("提交内容为空或过大")
        payload = json.loads(self.rfile.read(length).decode("utf-8"))
        with PUBLISH_LOCK:
            result = publish_issue(payload.get("issue"), bool(payload.get("allowReplace")))
        self.send_json({"ok": True, **result, "preview": f"/preview/#/issues/{payload['issue']['slug']}"})


def main() -> None:
    parser = argparse.ArgumentParser(description="港航半月刊本地更新工具")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    try:
        server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    except OSError as error:
        raise SystemExit(f"无法启动本地工具：端口 {args.port} 可能已被占用。请关闭旧工具窗口，或改用 --port 8766。详细信息：{error}") from error
    address = f"http://127.0.0.1:{args.port}/"
    print(f"本地期刊更新工具已启动：{address}")
    print("仅监听本机回环地址。关闭此窗口即可停止工具。")
    if not args.no_browser:
        threading.Timer(0.8, lambda: webbrowser.open(address)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
