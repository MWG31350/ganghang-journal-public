import type { IssueContent, NewsItem } from "@contracts/journal-content";
import { issueCatalog } from "@/data/journal";

export type TopicDefinition = {
  id: string;
  title: string;
  englishTitle: string;
  description: string;
  keywords: string[];
};

export const topicDefinitions: TopicDefinition[] = [
  {
    id: "port-production",
    title: "深圳港生产与枢纽能力",
    englishTitle: "PORT PRODUCTION",
    description: "汇总深圳港吞吐量、分港区运行、外贸箱源、集疏运与枢纽能力建设等公开记录。",
    keywords: ["深圳港", "盐田港", "蛇口港", "赤湾港", "大铲湾", "妈湾", "集装箱吞吐量", "标准箱", "集疏运", "组合港"],
  },
  {
    id: "shipping-network",
    title: "国际航运网络",
    englishTitle: "SHIPPING NETWORK",
    description: "跟踪苏伊士复航、班轮联盟调线、国际航线、通道通行与全球港口运行。",
    keywords: ["苏伊士", "红海", "航线", "班轮", "联盟", "复航", "绕航", "运力", "洛杉矶", "长滩港", "比雷埃夫斯"],
  },
  {
    id: "green-shipping",
    title: "绿色航运与智慧港口",
    englishTitle: "GREEN SHIPPING",
    description: "归档绿色甲醇、LNG、岸电、电动化、清洁能源船舶与智慧港口相关动态。",
    keywords: ["绿色甲醇", "甲醇", "LNG", "岸电", "电动", "双燃料", "低碳", "清洁能源", "智慧港", "自动化泊位"],
  },
  {
    id: "freight-market",
    title: "运价与班轮市场",
    englishTitle: "FREIGHT MARKET",
    description: "对照 SCFI、CCFI、WCI、FBX，以及附加费、准班率和运力供需变化。",
    keywords: ["SCFI", "CCFI", "WCI", "FBX", "运价", "PSS", "FAK", "附加费", "准班率", "空班率", "装载率"],
  },
  {
    id: "policy-supply-chain",
    title: "政策与供应链风险",
    englishTitle: "POLICY & SUPPLY CHAIN",
    description: "集中查看贸易政策、口岸保障、劳资谈判、安全监管与供应链风险事项。",
    keywords: ["301", "关税", "贸易政策", "APEC", "罢工", "劳资", "供应链", "安全风险", "海关", "口岸", "反制", "ILWU", "PMA"],
  },
];

export type NewsRecord = {
  item: NewsItem;
  issue: IssueContent;
  sectionId: string;
};

export type SearchDocument = {
  id: string;
  kind: "issue" | "news" | "section";
  title: string;
  text: string;
  excerpt: string;
  issueSlug: string;
  issueNumber: string;
  issueTitle: string;
  publishedAt: string;
  sectionId?: string;
  anchor?: string;
  region?: string;
  category?: string;
};

export const newsRecords: NewsRecord[] = issueCatalog.flatMap((issue) =>
  issue.sections.flatMap((section) =>
    section.blocks.flatMap((block) =>
      block.type === "news"
        ? block.items.map((item) => ({ item, issue, sectionId: section.id }))
        : [],
    ),
  ),
);

export function newsText(item: NewsItem): string {
  return [item.title, item.summary, item.evidence, item.impact, item.region, item.category].join(" ");
}

export function matchTopicIds(text: string): string[] {
  const normalized = text.toLocaleLowerCase();
  return topicDefinitions
    .filter((topic) => topic.keywords.some((keyword) => normalized.includes(keyword.toLocaleLowerCase())))
    .map((topic) => topic.id);
}

const searchDocuments: SearchDocument[] = issueCatalog.flatMap((issue) => {
  const issueDocument: SearchDocument = {
    id: `${issue.slug}:introduction`,
    kind: "issue",
    title: issue.title,
    text: [issue.title, issue.summary, ...issue.intro].join(" "),
    excerpt: issue.summary,
    issueSlug: issue.slug,
    issueNumber: issue.issueNumber,
    issueTitle: issue.title,
    publishedAt: issue.publishedAt,
  };

  const sectionDocuments = issue.sections.flatMap((section): SearchDocument[] => {
    const base = {
      issueSlug: issue.slug,
      issueNumber: issue.issueNumber,
      issueTitle: issue.title,
      publishedAt: issue.publishedAt,
      sectionId: section.id,
      anchor: section.id,
    };

    return section.blocks.flatMap((block, blockIndex): SearchDocument[] => {
      const id = `${issue.slug}:${section.id}:${blockIndex}`;
      if (block.type === "news") {
        return block.items.map((item) => ({
          ...base,
          id: `${issue.slug}:${item.id}`,
          kind: "news",
          title: item.title,
          text: newsText(item),
          excerpt: item.summary,
          anchor: item.id,
          region: item.region,
          category: item.category,
        }));
      }
      if (block.type === "list") {
        return block.items.map((item, itemIndex) => ({
          ...base,
          id: `${id}:${itemIndex}`,
          kind: "section",
          title: section.title,
          text: `${section.title} ${item}`,
          excerpt: item,
        }));
      }
      if (block.type === "heading") return [];
      const text = block.type === "paragraph"
        ? block.text
        : [block.caption ?? "", ...block.headers, ...block.rows.flat()].join(" ");
      return [{
        ...base,
        id,
        kind: "section",
        title: block.type === "table" && block.caption ? block.caption : section.title,
        text: `${section.title} ${text}`,
        excerpt: text,
      }];
    });
  });

  return [issueDocument, ...sectionDocuments];
});

export const allSearchDocuments: readonly SearchDocument[] = searchDocuments;

export const searchFacets = {
  regions: Array.from(new Set(newsRecords.map(({ item }) => item.region))).sort(),
  categories: Array.from(new Set(newsRecords.map(({ item }) => item.category))).sort(),
};

export type TopicArchive = TopicDefinition & {
  entries: NewsRecord[];
  issues: IssueContent[];
};

export const topicArchives: TopicArchive[] = topicDefinitions.flatMap((topic) => {
  const entries = newsRecords.filter(({ item }) => matchTopicIds(newsText(item)).includes(topic.id));
  if (entries.length === 0) return [];
  const slugs = new Set(entries.map(({ issue }) => issue.slug));
  return [{
    ...topic,
    entries,
    issues: issueCatalog.filter((issue) => slugs.has(issue.slug)),
  }];
});

export function findTopicArchive(id: string): TopicArchive | undefined {
  return topicArchives.find((topic) => topic.id === id);
}
