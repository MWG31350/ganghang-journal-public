import type { IssueContent } from "@contracts/journal-content";
import { issueCatalog } from "@/data/journal";
import { matchTopicIds } from "@/data/research";

export type TimelineStatus = "已落实" | "已闭环" | "推进中" | "未发布" | "持续跟踪" | "待跟踪" | "原刊记录";

export type TimelineItem = {
  id: string;
  issue: IssueContent;
  kind: "follow-up" | "next";
  title: string;
  text: string;
  status: TimelineStatus;
  sectionId: string;
  anchor: string;
  topicIds: string[];
};

function followUpStatus(text: string): TimelineStatus {
  if (text.includes("已闭环")) return "已闭环";
  if (/已落实|已执行|已达成/.test(text)) return "已落实";
  if (text.includes("推进中")) return "推进中";
  if (/未发布|尚未发布/.test(text)) return "未发布";
  if (/无新增|持续跟踪|转入下期/.test(text)) return "持续跟踪";
  return "原刊记录";
}

function itemParts(raw: string, kind: "follow-up" | "next"): { title: string; text: string } {
  const dashIndex = raw.indexOf("——");
  if (dashIndex > 0) {
    return { title: raw.slice(0, dashIndex).trim(), text: raw.slice(dashIndex + 2).trim() };
  }
  if (kind === "next") {
    const colonIndex = raw.search(/[：:]/);
    if (colonIndex > 1 && colonIndex < 48) {
      return { title: raw.slice(0, colonIndex).trim(), text: raw.slice(colonIndex + 1).trim() };
    }
  }
  return { title: raw.replace(/[。；]$/, ""), text: raw };
}

function linkedNewsAnchor(issue: IssueContent, text: string, fallback: string): string {
  const match = text.match(/(?:本期|动态)第\s*(\d+)\s*条/);
  if (!match) return fallback;
  const id = `news-${Number(match[1])}`;
  const exists = issue.sections.some((section) => section.blocks.some((block) =>
    block.type === "news" && block.items.some((item) => item.id === id),
  ));
  return exists ? id : fallback;
}

export const timelineItems: TimelineItem[] = issueCatalog.flatMap((issue) =>
  issue.sections.flatMap((section) => {
    if (section.id !== "follow-up" && section.id !== "next") return [];
    const kind = section.id;
    return section.blocks.flatMap((block, blockIndex) => {
      let rawItems: Array<{ title: string; text: string }> = [];
      if (block.type === "table") {
        rawItems = block.rows.map((row) => ({ title: row[0], text: row.slice(1).join("；") }));
      } else if (block.type === "list") {
        rawItems = block.items.map((item) => itemParts(item, kind));
      }
      return rawItems.map(({ title, text }, itemIndex) => {
        const raw = `${title} ${text}`;
        return {
          id: `${issue.slug}:${kind}:${blockIndex}:${itemIndex}`,
          issue,
          kind,
          title,
          text,
          status: kind === "next" ? "待跟踪" : followUpStatus(raw),
          sectionId: section.id,
          anchor: kind === "follow-up" ? linkedNewsAnchor(issue, text, section.id) : section.id,
          topicIds: matchTopicIds(raw),
        };
      });
    });
  }),
);
