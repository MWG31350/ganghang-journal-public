import { useMemo, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import type { IssueBlock, NewsItem } from "@contracts/journal-content";

export function DataTable({ block }: { block: Extract<IssueBlock, { type: "table" }> }) {
  return (
    <div className="data-table-wrap" role="region" aria-label={block.caption || "数据表"} tabIndex={0}>
      <table className="data-table">
        {block.caption && <caption>{block.caption}</caption>}
        <thead><tr>{block.headers.map((header) => <th scope="col" key={header}>{header}</th>)}</tr></thead>
        <tbody>{block.rows.map((row, rowIndex) => <tr key={`${row[0]}-${rowIndex}`}>{row.map((cell, index) => <td key={`${index}-${cell.slice(0, 12)}`} data-label={block.headers[index]}>{cell || "—"}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function NewsArticle({ item, expandAll }: { item: NewsItem; expandAll: boolean }) {
  return (
    <article className="news-article" id={item.id}>
      <div className="news-article-top"><span className="news-number">{String(item.number).padStart(2, "0")}</span><div><span>{item.region}</span><span>{item.category}</span></div></div>
      <h3>{item.title}</h3>
      <p className="news-summary">{item.summary}</p>
      <details className="news-details" open={expandAll}>
        <summary>数据依据与影响评估 <ChevronDown aria-hidden="true" size={17} /></summary>
        <div className="news-details-body"><div><h4>关键数据或政策依据</h4><p>{item.evidence}</p></div><div><h4>影响评估</h4><p>{item.impact}</p></div></div>
      </details>
    </article>
  );
}

export function NewsBrowser({ items }: { items: NewsItem[] }) {
  const [region, setRegion] = useState("全部");
  const [query, setQuery] = useState("");
  const [expandAll, setExpandAll] = useState(false);
  const regions = useMemo(() => ["全部", ...Array.from(new Set(items.map((item) => item.region)))], [items]);
  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return items.filter((item) => (region === "全部" || item.region === region) && (!keyword || `${item.title}${item.summary}${item.category}`.toLowerCase().includes(keyword)));
  }, [items, query, region]);

  return (
    <div className="news-browser">
      <div className="news-tools">
        <div className="news-regions" role="group" aria-label="按地域筛选">{regions.map((item) => <button type="button" key={item} className={region === item ? "active" : ""} aria-pressed={region === item} onClick={() => setRegion(item)}>{item}</button>)}</div>
        <label className="news-search"><Search aria-hidden="true" size={16} /><span className="sr-only">搜索本期动态</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索标题或内容" />{query && <button type="button" aria-label="清空搜索" onClick={() => setQuery("")}><X aria-hidden="true" size={15} /></button>}</label>
      </div>
      <div className="news-results-bar"><span>显示 {filtered.length} / {items.length} 条</span><button type="button" onClick={() => setExpandAll((value) => !value)}>{expandAll ? "收起全部详情" : "展开全部详情"}</button></div>
      {filtered.length > 0 ? <div className="news-list">{filtered.map((item) => <NewsArticle key={item.id} item={item} expandAll={expandAll} />)}</div> : <div className="news-empty"><h3>没有符合条件的动态</h3><p>请更换地域或搜索词。</p><button className="secondary-button" type="button" onClick={() => { setRegion("全部"); setQuery(""); }}>清除筛选</button></div>}
    </div>
  );
}

export function ContentBlock({ block }: { block: IssueBlock }) {
  if (block.type === "paragraph") return <p className={block.note ? "content-note" : "content-paragraph"}>{block.text}</p>;
  if (block.type === "heading") return <h3 className="content-subheading">{block.text}</h3>;
  if (block.type === "table") return <DataTable block={block} />;
  if (block.type === "news") return <NewsBrowser items={block.items} />;
  return <ol className="content-list">{block.items.map((item, index) => <li key={`${index}-${item.slice(0, 20)}`}><span>{String(index + 1).padStart(2, "0")}</span><p>{item}</p></li>)}</ol>;
}
