import issueData from "@contracts/content/issues.json";
import type { IssueContent, IssueListItem } from "@contracts/journal-content";

const catalog = [...(issueData as IssueContent[])].sort((a, b) =>
  b.publishedAt.localeCompare(a.publishedAt),
);

export const issueCatalog: readonly IssueContent[] = catalog;

export const issues: IssueListItem[] = catalog.map((issue, index) => ({
  id: index + 1,
  slug: issue.slug,
  issueNumber: issue.issueNumber,
  issueLabel: issue.issueLabel,
  volumeLabel: issue.volumeLabel,
  title: issue.title,
  englishTitle: issue.englishTitle,
  coverTheme: issue.coverTheme,
  summary: issue.summary,
  window: issue.window,
  compiledAt: issue.compiledAt,
  publishedAt: issue.publishedAt,
  stats: issue.stats,
  sectionCount: issue.sections.length,
  newsCount: issue.sections.reduce(
    (total, section) =>
      total + section.blocks.reduce(
        (sectionTotal, block) => sectionTotal + (block.type === "news" ? block.items.length : 0),
        0,
      ),
    0,
  ),
}));

export function findIssueBySlug(slug: string): IssueContent | undefined {
  return catalog.find((issue) => issue.slug === slug);
}
