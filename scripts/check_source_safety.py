#!/usr/bin/env python3
"""Fail when files that must not enter source archives or Git are present."""

from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
FORBIDDEN_DIRS = {
    ".git",
    "node_modules",
    "dist",
    "build",
    "coverage",
    "test-results",
    "playwright-report",
    "backups",
    "backup",
    "exports",
    "user-data",
    "secrets",
    "credentials",
}
FORBIDDEN_SUFFIXES = (
    ".pem",
    ".key",
    ".p12",
    ".pfx",
    ".jks",
    ".keystore",
    ".log",
    ".db",
    ".sqlite",
    ".sqlite3",
    ".dump",
    ".bak",
    ".backup",
    ".sql.gz",
    ".sql.bz2",
    ".sql.xz",
)
TEXT_SUFFIXES = {".env", ".example", ".json", ".md", ".py", ".ts", ".tsx", ".js", ".yml", ".yaml"}
PRIVATE_KEY_MARKERS = tuple(
    "-----BEGIN " + kind + " PRIVATE KEY-----"
    for kind in ("", "RSA ", "EC ", "OPENSSH ")
)


def candidate_files() -> list[Path]:
    if (ROOT / ".git").is_dir():
        result = subprocess.run(
            ["git", "ls-files", "--cached", "--others", "--exclude-standard", "-z"],
            cwd=ROOT,
            check=True,
            capture_output=True,
        )
        return [ROOT / item.decode() for item in result.stdout.split(b"\0") if item]
    return sorted(path for path in ROOT.rglob("*") if path.is_file())


def main() -> int:
    files = candidate_files()
    problems: list[str] = []

    for path in files:
        relative = path.relative_to(ROOT)
        parts = set(relative.parts)
        name = path.name.lower()

        if parts & FORBIDDEN_DIRS:
            problems.append(f"禁止提交的目录或产物：{relative}")
            continue
        if name.startswith(".env") and name != ".env.example":
            problems.append(f"真实环境文件：{relative}")
        if name.endswith(FORBIDDEN_SUFFIXES):
            problems.append(f"密钥、日志或数据备份：{relative}")
        if name.endswith(".sql") and relative.parts[:2] != ("db", "migrations"):
            problems.append(f"迁移目录之外的 SQL 文件（可能是数据库导出）：{relative}")
        if path.is_file() and path.stat().st_size > 20 * 1024 * 1024:
            problems.append(f"超过 20 MiB 的文件，请确认是否应进入源码：{relative}")

        if path.is_file() and path.stat().st_size <= 2 * 1024 * 1024:
            if path.suffix.lower() in TEXT_SUFFIXES or name == ".env.example":
                content = path.read_text(encoding="utf-8", errors="ignore")
                if any(marker in content for marker in PRIVATE_KEY_MARKERS):
                    problems.append(f"文件含私钥标记：{relative}")

    if problems:
        print("源码安全检查失败：", file=sys.stderr)
        for problem in sorted(set(problems)):
            print(f"- {problem}", file=sys.stderr)
        return 1

    print(f"源码安全检查通过：已检查 {len(files)} 个待提交/已打包文件。")
    print("未提交真实环境文件、私钥、数据库备份、依赖目录或构建/测试产物。")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
