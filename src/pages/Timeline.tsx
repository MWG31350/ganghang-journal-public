import { useState } from "react";
import { ArrowRight, ArrowUpDown, Search, X } from "lucide-react";
import { Link } from "react-router";
import { PageIntro } from "@/components/Layout";
import { topicDefinitions } from "@/data/research";
import { timelineItems, type TimelineItem, type TimelineStatus } from "@/data/timeline";

const statuses: TimelineStatus[] = ["已闭环", "已落实", "推进中", "未发布", "持续跟踪", "待跟踪", "原刊记录"];
const trackedIssueCount = new Set(timelineItems.map((item) => item.issue.slug)).size;

export default function Timeline() {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("all");
  const [status, setStatus] = useState("all");
  const [order, setOrder] = useState<"asc" | "desc">("asc");

  const availableTopics = topicDefinitions.filter((definition) => timelineItems.some((item) => item.topicIds.includes(definition.id)));
  const keyword = query.trim().toLocaleLowerCase();
  const filtered = timelineItems.filter((item) => {
    if (keyword && !`${item.title} ${item.text}`.toLocaleLowerCase().includes(keyword)) return false;
    if (topic !== "all" && !item.topicIds.includes(topic)) return false;
    if (status !== "all" && item.status !== status) return false;
    return true;
  }).sort((a, b) => {
    const dateOrder = a.issue.publishedAt.localeCompare(b.issue.publishedAt);
    if (dateOrder !== 0) return order === "asc" ? dateOrder : -dateOrder;
    const kindOrder = a.kind === b.kind ? 0 : a.kind === "follow-up" ? -1 : 1;
    return order === "asc" ? kindOrder : -kindOrder;
  });

  const map = new Map<string, TimelineItem[]>();
  filtered.forEach((item) => map.set(item.issue.slug, [...(map.get(item.issue.slug) ?? []), item]));
  const groups = Array.from(map.entries());

  function clearFilters() {
    setQuery("");
    setTopic("all");
    setStatus("all");
  }

  return (
    <>
      <PageIntro eyebrow="ISSUE TIMELINE / 跨期时间线" title="重点事项，按期追踪。" description="逐条汇集原刊“上期重点跟踪事项落实情况”与“下期重点跟踪”，保留原刊表述、状态和原文入口，不补写尚未公开的进展。" aside={`${timelineItems.length} 个原刊事项节点\n${trackedIssueCount} 个期号 · 原刊口径`} />
      <section className="timeline-method"><div className="site-container"><strong>归档口径</strong><p>这里不是预测时间线，也不自动合并名称相近的事项。“已闭环”“推进中”“未发布”等状态均从原刊文字提取；新期发布后将自动追加新节点。</p></div></section>
      <section className="section-block timeline-section">
        <div className="site-container">
          <div className="timeline-toolbar">
            <label className="timeline-search"><Search aria-hidden="true" size={18} /><span className="sr-only">搜索时间线事项</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索事项、港口或政策" />{query && <button type="button" aria-label="清空时间线搜索" onClick={() => setQuery("")}><X aria-hidden="true" size={16} /></button>}</label>
            <label><span>专题</span><select value={topic} onChange={(event) => setTopic(event.target.value)}><option value="all">全部专题</option>{availableTopics.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
            <label><span>状态</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">全部状态</option>{statuses.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
            <button className="timeline-order" type="button" onClick={() => setOrder((value) => value === "asc" ? "desc" : "asc")}><ArrowUpDown aria-hidden="true" size={17} />{order === "asc" ? "时间正序" : "时间倒序"}</button>
          </div>
          <div className="timeline-result-bar" aria-live="polite"><span>显示 {filtered.length} / {timelineItems.length} 个节点</span>{(query || topic !== "all" || status !== "all") && <button type="button" onClick={clearFilters}>清除筛选</button>}</div>

          {groups.length > 0 ? <div className="timeline-groups">{groups.map(([slug, items]) => {
            const issue = items[0].issue;
            return <section className="timeline-issue" key={slug}>
              <header><div><span>{issue.compiledAt}</span><strong>{issue.issueNumber}</strong></div><div><h2>{issue.title}</h2><Link to={`/issues/${issue.slug}`}>阅读本期全文 <ArrowRight aria-hidden="true" size={16} /></Link></div></header>
              <div className="timeline-nodes">{items.map((item) => <article className="timeline-node" key={item.id}>
                <span className="timeline-dot" aria-hidden="true" />
                <div className="timeline-node-label"><span>{item.kind === "follow-up" ? "落实情况" : "下期跟踪"}</span><strong data-status={item.status}>{item.status}</strong></div>
                <div className="timeline-node-body"><h3>{item.title}</h3><p>{item.text}</p><div>{item.topicIds.map((id) => <span key={id}>{topicDefinitions.find((definition) => definition.id === id)?.title}</span>)}</div></div>
                <Link className="timeline-source" to={`/issues/${issue.slug}#${item.anchor}`}>查看原刊出处 <ArrowRight aria-hidden="true" size={15} /></Link>
              </article>)}</div>
            </section>;
          })}</div> : <div className="search-empty"><Search aria-hidden="true" size={34} /><h2>没有符合条件的事项节点</h2><p>可清除专题、状态或关键词后重新查看。</p><button className="secondary-button" type="button" onClick={clearFilters}>清除筛选</button></div>}
        </div>
      </section>
    </>
  );
}
