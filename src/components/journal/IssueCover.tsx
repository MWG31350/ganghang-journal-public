import { Link } from "react-router";
import { ArrowUpRight } from "lucide-react";
import type { CoverTheme, IssueListItem } from "@contracts/journal-content";
import { IssueViewCount } from "@/components/Analytics";

function CoverArtwork({ theme }: { theme: CoverTheme }) {
  if (theme === "green") {
    return (
      <svg viewBox="0 0 320 250" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth="1">
          <circle cx="240" cy="80" r="105" /><circle cx="240" cy="80" r="78" /><circle cx="240" cy="80" r="51" />
          <path d="M-20 205C54 168 112 195 170 162s108-49 177-20" /><path d="M-20 220C54 183 112 210 170 177s108-49 177-20" />
        </g>
        <g fill="currentColor" opacity=".82">
          <path d="M28 160h154l-18 30H52z" /><path d="M74 139h63v20H74z" />
          <path d="M82 115h24v22H82zM110 115h24v22h-24zM138 115h24v22h-24z" opacity=".55" />
        </g>
        <path d="M248 46c0 0-23 29-23 43a23 23 0 0 0 46 0c0-14-23-43-23-43Z" fill="var(--cover-accent)" />
        <path d="M237 91c2 7 8 10 15 9" fill="none" stroke="var(--cover-bg)" strokeWidth="2" />
      </svg>
    );
  }
  if (theme === "routes") {
    return (
      <svg viewBox="0 0 320 250" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth="1">
          <path d="M-20 200C65 192 60 112 142 110S236 63 340 25" strokeWidth="2" />
          <path d="M-20 220C87 212 97 147 155 145S254 121 340 102" strokeDasharray="5 7" />
          <path d="M-20 40C80 40 91 82 142 110s76 96 198 112" />
          <path d="M28 15v220M70 15v220M112 15v220M154 15v220M196 15v220M238 15v220M280 15v220" opacity=".16" />
        </g>
        <path d="M142 110 170 45l18 6-25 67z" fill="var(--cover-accent)" opacity=".9" />
        <g fill="var(--cover-accent)"><circle cx="45" cy="183" r="6" /><circle cx="142" cy="110" r="6" /><circle cx="259" cy="65" r="6" /><circle cx="259" cy="182" r="6" /></g>
        <g fill="currentColor" fontFamily="Georgia,serif" fontSize="9" letterSpacing="1"><text x="24" y="207">ASIA</text><text x="239" y="48">EUROPE</text><text x="238" y="205">CAPE ROUTE</text></g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 320 250" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1" opacity=".32">
        <path d="M0 35h320M0 80h320M0 125h320M0 170h320M0 215h320" />
        <path d="M28 0v250M86 0v250M144 0v250M202 0v250M260 0v250" />
      </g>
      <g fill="currentColor" opacity=".35"><path d="M30 190h25v35H30zM76 156h25v69H76zM122 126h25v99h-25zM168 96h25v129h-25z" /></g>
      <path d="M20 176 77 143l48 16 54-67 45 12 72-76" fill="none" stroke="var(--cover-accent)" strokeWidth="4" />
      <g fill="var(--cover-accent)"><circle cx="77" cy="143" r="5" /><circle cx="179" cy="92" r="5" /><circle cx="296" cy="28" r="5" /></g>
      <path d="m286 30 10-2-2 10" fill="none" stroke="var(--cover-accent)" strokeWidth="3" />
      <path d="M205 205h92l-12 17h-67zM231 188h38v16h-38z" fill="currentColor" opacity=".8" />
    </svg>
  );
}

export function IssueCover({ issue, className = "" }: { issue: Pick<IssueListItem, "issueNumber" | "issueLabel" | "volumeLabel" | "title" | "englishTitle" | "coverTheme">; className?: string }) {
  return (
    <div className={`issue-cover cover-${issue.coverTheme} ${className}`} aria-label={`${issue.issueNumber}主题封面：${issue.title}`}>
      <div className="issue-cover-top"><span>港航半月刊</span><span>{issue.volumeLabel ?? "半月汇总"}</span></div>
      <div className="issue-cover-issue"><span>{issue.issueNumber}</span><span>{issue.issueLabel}</span></div>
      <h2>{issue.title.split("，").map((line, index, lines) => <span key={line}>{line}{index < lines.length - 1 ? "，" : ""}</span>)}</h2>
      <p>{issue.englishTitle}</p>
      <div className="issue-cover-art"><CoverArtwork theme={issue.coverTheme} /></div>
      <div className="issue-cover-bottom"><span>PORT & SHIPPING REVIEW</span><span>原创编制</span></div>
    </div>
  );
}

export function IssueCard({ issue, priority = false }: { issue: IssueListItem; priority?: boolean }) {
  return (
    <article className={`issue-card ${priority ? "issue-card-featured" : ""}`}>
      <Link to={`/issues/${issue.slug}`} className="issue-card-cover" aria-label={`阅读${issue.issueNumber}：${issue.title}`}><IssueCover issue={issue} /></Link>
      <div className="issue-card-copy">
        <div className="issue-card-meta"><span>{issue.issueNumber}</span><span>{issue.newsCount} 条动态</span></div>
        <h3><Link to={`/issues/${issue.slug}`}>{issue.title}</Link></h3>
        <p>{issue.summary}</p>
        <div className="issue-card-footer"><span className="issue-card-facts"><span>{issue.sectionCount} 个内容板块</span><IssueViewCount slug={issue.slug} /></span><Link to={`/issues/${issue.slug}`}>查看目录并阅读 <ArrowUpRight aria-hidden="true" size={16} /></Link></div>
      </div>
    </article>
  );
}
