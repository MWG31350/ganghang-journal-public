export type CoverTheme = "green" | "routes" | "momentum";

export type IssueStat = {
  value: string;
  label: string;
};

export type NewsItem = {
  id: string;
  number: number;
  region: string;
  category: string;
  title: string;
  summary: string;
  evidence: string;
  impact: string;
};

export type IssueBlock =
  | { type: "paragraph"; text: string; note?: boolean }
  | { type: "heading"; text: string }
  | { type: "table"; headers: string[]; rows: string[][]; caption?: string }
  | { type: "news"; items: NewsItem[] }
  | { type: "list"; items: string[] };

export type IssueSection = {
  id: string;
  title: string;
  description?: string;
  blocks: IssueBlock[];
};

export type IssueContent = {
  slug: string;
  issueNumber: string;
  issueLabel: string;
  volumeLabel?: string;
  title: string;
  englishTitle: string;
  coverTheme: CoverTheme;
  summary: string;
  window: string;
  compiledAt: string;
  publishedAt: string;
  stats: IssueStat[];
  intro: string[];
  sections: IssueSection[];
};

export type IssueListItem = Pick<
  IssueContent,
  | "slug"
  | "issueNumber"
  | "issueLabel"
  | "volumeLabel"
  | "title"
  | "englishTitle"
  | "coverTheme"
  | "summary"
  | "window"
  | "compiledAt"
  | "publishedAt"
  | "stats"
> & {
  id: number;
  sectionCount: number;
  newsCount: number;
};
