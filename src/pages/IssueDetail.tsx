import { useEffect } from "react";
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, List, LockOpen, Share2 } from "lucide-react";
import { Link, useParams } from "react-router";
import type { IssueContent } from "@contracts/journal-content";
import { ContentBlock } from "@/components/journal/ContentBlocks";
import { IssueViewCount } from "@/components/Analytics";
import { IssueCover } from "@/components/journal/IssueCover";
import { findIssueBySlug, issues } from "@/data/journal";

function IssueDirectory({ issue }: { issue: IssueContent }) {
  return (
    <section className="issue-directory" id="directory" aria-labelledby="directory-title">
      <div className="issue-directory-heading"><List aria-hidden="true" size={22} /><div><p>CONTENTS</p><h2 id="directory-title">本期目录</h2></div><span>{issue.sections.length} 个板块</span></div>
      <div className="directory-sections">
        {issue.sections.map((section, index) => {
          const news = section.blocks.find((block) => block.type === "news");
          return (
            <section key={section.id} className={news ? "directory-section directory-section-news" : "directory-section"}>
              <a href={`#/issues/${issue.slug}#${section.id}`} className="directory-section-link"><span>{String(index + 1).padStart(2, "0")}</span><div><h3>{section.title}</h3>{section.description && <p>{section.description}</p>}</div><ArrowRight aria-hidden="true" size={17} /></a>
              {news && <ol className="directory-news-list">{news.items.map((item) => <li key={item.id}><a href={`#/issues/${issue.slug}#${item.id}`}><span>{String(item.number).padStart(2, "0")}</span><span>{item.title}</span><small>{item.region}</small></a></li>)}</ol>}
            </section>
          );
        })}
      </div>
    </section>
  );
}

export default function IssueDetail() {
  const { slug = "" } = useParams();
  const issue = findIssueBySlug(slug);

  useEffect(() => {
    if (!issue) return;
    document.title = `${issue.issueNumber}：${issue.title}｜港航半月刊`;
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (description) description.content = issue.summary;
  }, [issue]);

  if (!issue) return <section className="reader-gate site-container"><p className="eyebrow">ISSUE NOT FOUND</p><h1>没有找到这一期。</h1><p>期号可能尚未发布，或地址已经调整。</p><Link className="primary-button" to="/issues"><ArrowLeft aria-hidden="true" size={18} />返回期刊档案</Link></section>;

  const currentIndex = issues.findIndex((item) => item.slug === issue.slug);
  const newer = currentIndex > 0 ? issues[currentIndex - 1] : undefined;
  const older = currentIndex >= 0 ? issues[currentIndex + 1] : undefined;

  return (
    <article className="issue-page">
      <header className={`issue-hero issue-hero-${issue.coverTheme}`}>
        <div className="site-container issue-hero-grid">
          <div className="issue-hero-copy"><Link to="/issues" className="issue-back"><ArrowLeft aria-hidden="true" size={15} />期刊档案</Link><p className="eyebrow">{issue.issueLabel}{issue.volumeLabel ? ` · ${issue.volumeLabel}` : ""}</p><h1>{issue.title.split("，").map((line, index, lines) => <span key={line}>{line}{index < lines.length - 1 ? "，" : ""}</span>)}</h1><p className="issue-hero-summary">{issue.summary}</p><div className="issue-access-line"><div className="issue-public-badge"><LockOpen aria-hidden="true" size={16} />本期公开全文</div><IssueViewCount slug={issue.slug} variant="detail" /><Link className="issue-share-link" to={`/share/${issue.slug}`}><Share2 aria-hidden="true" size={15} />分享本期</Link></div><dl className="issue-meta"><div><CalendarDays aria-hidden="true" size={15} /><dt>统计窗口</dt><dd>{issue.window}</dd></div><div><BookOpen aria-hidden="true" size={15} /><dt>编制日期</dt><dd>{issue.compiledAt}</dd></div></dl></div>
          <IssueCover issue={issue} className="issue-hero-cover" />
        </div>
      </header>

      <div className="site-container issue-stat-grid">{issue.stats.map((stat) => <div key={stat.label}><strong>{stat.value}</strong><span>{stat.label}</span></div>)}</div>

      <div className="site-container issue-intro-grid"><div><p className="eyebrow">EDITORIAL NOTE</p><h2>本期导读</h2></div><div>{issue.intro.map((text) => <p key={text}>{text}</p>)}</div></div>

      <div className="site-container"><IssueDirectory issue={issue} /></div>

      <div className="site-container issue-reading-layout">
        <aside className="issue-toc"><span>本期目录</span><a href={`#/issues/${issue.slug}#directory`}>目录总览</a>{issue.sections.map((section) => <a href={`#/issues/${issue.slug}#${section.id}`} key={section.id}>{section.title}</a>)}<Link to={`/share/${issue.slug}`}>生成分享海报</Link><Link to="/issues">全部期号</Link></aside>
        <div className="issue-content">
          {issue.sections.map((section, index) => <section className="issue-content-section" id={section.id} key={section.id}><header><span>{String(index + 1).padStart(2, "0")}</span><div><h2>{section.title}</h2>{section.description && <p>{section.description}</p>}</div></header>{section.blocks.map((block, blockIndex) => <ContentBlock block={block} key={`${section.id}-${blockIndex}`} />)}</section>)}
          <footer className="issue-source-note"><strong>阅读说明</strong><p>本页根据原始刊物文件进行网页化排版，保留原刊的数据口径与判断。相关内容用于专业研究与信息交流，数据以官方最终发布为准。</p></footer>
        </div>
      </div>

      <nav className="site-container issue-pagination" aria-label="相邻期号">
        {older ? <Link to={`/issues/${older.slug}`}><ArrowLeft aria-hidden="true" size={18} /><span><small>较早一期 · {older.issueNumber}</small><strong>{older.title}</strong></span></Link> : <span />}
        {newer ? <Link to={`/issues/${newer.slug}`} className="newer"><span><small>较新一期 · {newer.issueNumber}</small><strong>{newer.title}</strong></span><ArrowRight aria-hidden="true" size={18} /></Link> : <Link to="/issues" className="newer"><span><small>已是最新一期</small><strong>返回期刊档案</strong></span><ArrowRight aria-hidden="true" size={18} /></Link>}
      </nav>
    </article>
  );
}
