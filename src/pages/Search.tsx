import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, Search as SearchIcon, X } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { PageIntro } from "@/components/Layout";
import { issueCatalog } from "@/data/journal";
import { allSearchDocuments, searchFacets, type SearchDocument } from "@/data/research";

const kindLabels = { all: "全部内容", issue: "期号导读", news: "港航动态", section: "正文与数据" } as const;
type KindFilter = keyof typeof KindFilterKey;
const KindFilterKey = { all: true, issue: true, news: true, section: true };

function normalize(value: string): string {
  return value.toLocaleLowerCase().trim();
}

function Highlight({ text, terms }: { text: string; terms: string[] }) {
  if (terms.length === 0) return <>{text}</>;
  const escaped = terms.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).filter(Boolean);
  if (escaped.length === 0) return <>{text}</>;
  const expression = new RegExp(`(${escaped.join("|")})`, "gi");
  return <>{text.split(expression).map((part, index) => terms.some((term) => part.toLocaleLowerCase() === term.toLocaleLowerCase())
    ? <mark key={`${part}-${index}`}>{part}</mark>
    : <span key={`${part}-${index}`}>{part}</span>)}</>;
}

function snippet(document: SearchDocument, terms: string[]): ReactNode {
  const source = document.text;
  const normalized = normalize(source);
  const indexes = terms.map((term) => normalized.indexOf(term)).filter((index) => index >= 0);
  const matchIndex = indexes.length > 0 ? Math.min(...indexes) : -1;
  if (matchIndex < 0) return document.excerpt.slice(0, 230);
  const start = Math.max(0, matchIndex - 62);
  const end = Math.min(source.length, matchIndex + 168);
  return <>{start > 0 ? "…" : ""}<Highlight text={source.slice(start, end)} terms={terms} />{end < source.length ? "…" : ""}</>;
}

export default function Search() {
  const [parameters, setParameters] = useSearchParams();
  const query = parameters.get("q") ?? "";
  const issue = parameters.get("issue") ?? "all";
  const region = parameters.get("region") ?? "all";
  const category = parameters.get("category") ?? "all";
  const rawKind = parameters.get("kind") ?? "all";
  const kind: KindFilter = rawKind in KindFilterKey ? rawKind as KindFilter : "all";
  const terms = useMemo(() => normalize(query).split(/\s+/).filter(Boolean), [query]);

  const results = useMemo(() => {
    return allSearchDocuments.map((document) => {
      const text = normalize(document.text);
      const title = normalize(document.title);
      if (!terms.every((term) => text.includes(term))) return null;
      if (issue !== "all" && document.issueSlug !== issue) return null;
      if (kind !== "all" && document.kind !== kind) return null;
      if (region !== "all" && document.region !== region) return null;
      if (category !== "all" && document.category !== category) return null;
      const score = terms.reduce((total, term) => total + (title.includes(term) ? 8 : 0) + (text.includes(term) ? 2 : 0), 0);
      return { document, score };
    }).filter((result): result is { document: SearchDocument; score: number } => result !== null)
      .sort((a, b) => b.score - a.score || b.document.publishedAt.localeCompare(a.document.publishedAt));
  }, [terms, issue, kind, region, category]);

  const resultKey = `${query}|${issue}|${kind}|${region}|${category}`;
  const [visible, setVisible] = useState({ key: "", count: 24 });
  const visibleCount = visible.key === resultKey ? visible.count : 24;
  const hasFilters = Boolean(query || issue !== "all" || kind !== "all" || region !== "all" || category !== "all");
  const suggestions = ["苏伊士", "深圳港", "绿色甲醇", "SCFI", "301调查"].filter((keyword) =>
    allSearchDocuments.some((document) => document.text.includes(keyword)),
  );

  function updateParameter(name: string, value: string) {
    const next = new URLSearchParams(parameters);
    if (!value || value === "all") next.delete(name);
    else next.set(name, value);
    setParameters(next, { replace: true });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    document.getElementById("search-results")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <>
      <PageIntro
        eyebrow="CROSS-ISSUE SEARCH / 全站检索"
        title="从一条线索，查遍所有期号。"
        description="检索期号导读、港航动态、正文段落、数据表，以及每条动态的依据与影响评估。多个关键词以空格分隔，结果直达原文位置。"
        aside={`${issueCatalog.length} 期公开档案\n${allSearchDocuments.length} 条可检索内容 · 无需注册`}
      />
      <section className="search-workbench">
        <div className="site-container">
          <form className="global-search-form" role="search" onSubmit={submit}>
            <SearchIcon aria-hidden="true" size={28} />
            <label className="sr-only" htmlFor="global-search-input">输入全站检索关键词</label>
            <input id="global-search-input" type="search" value={query} onChange={(event) => updateParameter("q", event.target.value)} placeholder="输入港口、航线、政策、指数或企业名称" autoComplete="off" />
            {query && <button type="button" className="global-search-clear" aria-label="清空关键词" onClick={() => updateParameter("q", "")}><X aria-hidden="true" size={22} /></button>}
            <button className="primary-button" type="submit">检索档案 <ArrowRight aria-hidden="true" size={18} /></button>
          </form>
          {!hasFilters && <div className="search-suggestions"><span>从现有档案开始</span>{suggestions.map((suggestion) => <button type="button" key={suggestion} onClick={() => updateParameter("q", suggestion)}>{suggestion}</button>)}</div>}
        </div>
      </section>

      <section className="section-block search-results-section" id="search-results">
        <div className="site-container search-layout">
          <aside className="search-filters" aria-label="检索筛选">
            <div className="filter-heading"><span>缩小范围</span>{hasFilters && <button type="button" onClick={() => setParameters({}, { replace: true })}>清除全部</button>}</div>
            <label>内容类型<select value={kind} onChange={(event) => updateParameter("kind", event.target.value)}>{Object.entries(kindLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
            <label>期号<select value={issue} onChange={(event) => updateParameter("issue", event.target.value)}><option value="all">全部期号</option>{issueCatalog.map((item) => <option value={item.slug} key={item.slug}>{item.issueNumber}</option>)}</select></label>
            <label>地域<span>仅适用于港航动态</span><select value={region} onChange={(event) => updateParameter("region", event.target.value)}><option value="all">全部地域</option>{searchFacets.regions.map((item) => <option value={item} key={item}>{item}</option>)}</select></label>
            <label>分类<span>仅适用于港航动态</span><select value={category} onChange={(event) => updateParameter("category", event.target.value)}><option value="all">全部分类</option>{searchFacets.categories.map((item) => <option value={item} key={item}>{item}</option>)}</select></label>
            <p>筛选条件会保留在当前网址中，可复制地址分享给同事查看同一组结果。</p>
          </aside>
          <div className="search-results">
            <div className="search-results-heading" aria-live="polite"><div><p className="eyebrow">SEARCH INDEX</p><h2>{hasFilters ? `找到 ${results.length} 条相关内容` : "最新收录内容"}</h2></div><span>{query ? `关键词：${query}` : `共 ${results.length} 条，可直接浏览`}</span></div>
            {results.length > 0 ? <>
              <ol className="search-result-list">
                {results.slice(0, visibleCount).map(({ document }, index) => <li key={document.id}>
                  <span className="search-result-number">{String(index + 1).padStart(3, "0")}</span>
                  <article>
                    <div className="search-result-meta"><span>{kindLabels[document.kind]}</span><span>{document.issueNumber}</span>{document.region && <span>{document.region}</span>}{document.category && <span>{document.category}</span>}</div>
                    <h3><Link to={`/issues/${document.issueSlug}${document.anchor ? `#${document.anchor}` : ""}`}><Highlight text={document.title} terms={terms} /><ArrowRight aria-hidden="true" size={20} /></Link></h3>
                    <p>{snippet(document, terms)}</p>
                    <Link className="search-source-link" to={`/issues/${document.issueSlug}${document.anchor ? `#${document.anchor}` : ""}`}>回到{document.kind === "news" ? "这条动态" : document.kind === "issue" ? "本期导读" : "原文板块"}</Link>
                  </article>
                </li>)}
              </ol>
              {visibleCount < results.length && <button className="secondary-button search-more" type="button" onClick={() => setVisible({ key: resultKey, count: visibleCount + 24 })}>再显示 {Math.min(24, results.length - visibleCount)} 条</button>}
            </> : <div className="search-empty"><SearchIcon aria-hidden="true" size={34} /><h2>没有找到完全匹配的内容</h2><p>可以减少关键词、检查用词，或清除地域与分类筛选后再试。</p><button className="secondary-button" type="button" onClick={() => setParameters({}, { replace: true })}>清除检索条件</button></div>}
          </div>
        </div>
      </section>
    </>
  );
}
