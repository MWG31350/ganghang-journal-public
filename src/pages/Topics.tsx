import { ArrowLeft, ArrowRight, BookOpen, ChevronDown } from "lucide-react";
import { Link, useParams } from "react-router";
import { PageIntro } from "@/components/Layout";
import { findTopicArchive, topicArchives } from "@/data/research";

export default function Topics() {
  const totalEntries = topicArchives.reduce((total, topic) => total + topic.entries.length, 0);
  return (
    <>
      <PageIntro eyebrow="RESEARCH TOPICS / 专题成果" title="把分散的动态，归档成研究线索。" description="专题由公开期号中的真实动态自动归档。每条内容保留原期号、数据依据与影响评估，新期发布后会按同一规则自动补充。" aside={`${topicArchives.length} 个有内容专题\n${totalEntries} 条次专题收录 · 可回到原文`} />
      <section className="section-block topics-section">
        <div className="site-container">
          <div className="archive-toolbar"><span>按研究问题持续归档</span><span>空专题不展示</span></div>
          <div className="topic-index-list">{topicArchives.map((topic, index) => <article className="topic-index-row" key={topic.id}>
            <span className="topic-index-number">{String(index + 1).padStart(2, "0")}</span>
            <div className="topic-index-copy"><p>{topic.englishTitle}</p><h2><Link to={`/topics/${topic.id}`}>{topic.title}</Link></h2><p>{topic.description}</p></div>
            <div className="topic-index-facts"><span>{topic.entries.length} 条动态</span><span>{topic.issues.length} 期相关期号</span><Link to={`/topics/${topic.id}`} aria-label={`进入专题：${topic.title}`}><ArrowRight aria-hidden="true" size={22} /></Link></div>
          </article>)}</div>
          <div className="topics-method"><BookOpen aria-hidden="true" size={24} /><div><h2>同一动态可进入多个专题</h2><p>例如绿色甲醇加注既关系绿色航运，也关系深圳港枢纽能力。专题统计采用“条次”口径，不代表去重后的动态总数。</p></div></div>
        </div>
      </section>
    </>
  );
}

export function TopicDetail() {
  const { topicId = "" } = useParams();
  const topic = findTopicArchive(topicId);
  if (!topic) return <section className="reader-gate site-container"><p className="eyebrow">TOPIC NOT FOUND</p><h1>这个专题暂无公开内容。</h1><p>专题只会在归档到真实动态后出现。</p><Link className="primary-button" to="/topics"><ArrowLeft aria-hidden="true" size={18} />返回专题成果</Link></section>;

  const topicIndex = topicArchives.findIndex((item) => item.id === topic.id) + 1;
  return (
    <>
      <section className="topic-detail-hero"><div className="site-container"><Link className="topic-back" to="/topics"><ArrowLeft aria-hidden="true" size={16} />全部专题</Link><div className="topic-detail-heading"><span>{String(topicIndex).padStart(2, "0")}</span><div><p className="eyebrow">{topic.englishTitle}</p><h1>{topic.title}</h1><p>{topic.description}</p></div></div><dl><div><dt>收录动态</dt><dd>{topic.entries.length} 条</dd></div><div><dt>相关期号</dt><dd>{topic.issues.length} 期</dd></div><div><dt>归档方式</dt><dd>公开内容自动匹配</dd></div></dl></div></section>
      <section className="topic-related-issues"><div className="site-container"><h2>相关期号</h2><div>{topic.issues.map((issue) => <Link to={`/issues/${issue.slug}`} key={issue.slug}><span>{issue.issueNumber}</span><strong>{issue.title}</strong><ArrowRight aria-hidden="true" size={18} /></Link>)}</div></div></section>
      <section className="section-block topic-entries-section"><div className="site-container"><div className="section-heading split-heading"><div><p className="eyebrow">ARCHIVED NEWS</p><h2>按原期号保留每条依据。</h2></div><Link className="underlined-link" to={`/search?q=${encodeURIComponent(topic.keywords[0])}`}>在跨期检索中继续查找 <ArrowRight aria-hidden="true" size={17} /></Link></div>
        <div className="topic-entry-list">{topic.entries.map(({ item, issue }) => <article key={`${issue.slug}-${item.id}`} id={`${issue.slug}-${item.id}`}>
          <div className="topic-entry-meta"><span>{String(item.number).padStart(2, "0")}</span><div><Link to={`/issues/${issue.slug}`}>{issue.issueNumber}</Link><span>{item.region} · {item.category}</span></div></div>
          <div className="topic-entry-body"><h3><Link to={`/issues/${issue.slug}#${item.id}`}>{item.title}</Link></h3><p>{item.summary}</p><details><summary>数据依据与影响评估 <ChevronDown aria-hidden="true" size={17} /></summary><div><section><h4>关键数据或政策依据</h4><p>{item.evidence}</p></section><section><h4>影响评估</h4><p>{item.impact}</p></section></div></details></div>
          <Link className="topic-entry-source" to={`/issues/${issue.slug}#${item.id}`} aria-label={`阅读原刊动态：${item.title}`}><ArrowRight aria-hidden="true" size={21} /></Link>
        </article>)}</div>
      </div></section>
    </>
  );
}
