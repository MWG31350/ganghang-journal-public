import { ArrowDownRight, ArrowRight, BookOpen, CalendarDays, CircleCheck } from "lucide-react";
import { Link } from "react-router";
import { IssueCard, IssueCover } from "@/components/journal/IssueCover";
import { issues } from "@/data/journal";

const sections = [
  { number: "01", title: "港口现场", english: "PORT", text: "关注港口运营、设施与业务现场，保留具体问题与背景。" },
  { number: "02", title: "航运脉络", english: "SHIPPING", text: "梳理航运业务、航线与上下游关系，呈现变化之间的联系。" },
  { number: "03", title: "产业观察", english: "INDUSTRY", text: "从港航实践延伸至相关产业，重视事实、口径与持续跟踪。" },
];

export default function Home() {
  const latest = issues[0];

  return (
    <>
      <section className="home-hero">
        <div className="site-container hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">港口与航运领域的公开研究成果</p>
            <h1>在潮起潮落之间，<br />读懂港航。</h1>
            <p className="hero-subtitle">记录现场，梳理脉络，持续观察。<br />以半月为节奏，将阶段性港航信息整理为可阅读、可检索、可回看的产品。</p>
            <div className="hero-actions">
              <Link className="primary-button" to={latest ? `/issues/${latest.slug}` : "/issues"}>阅读最新一期 <ArrowRight aria-hidden="true" size={18} /></Link>
              <Link className="underlined-link" to="/updates">了解内容更新 <ArrowDownRight aria-hidden="true" size={17} /></Link>
            </div>
            <dl className="hero-facts">
              <div><dt>产品定位</dt><dd>公开成果展示</dd></div>
              <div><dt>阅读方式</dt><dd>无需注册 · 直接阅读</dd></div>
              <div><dt>公开档案</dt><dd>{issues.length} 期完整全文</dd></div>
            </dl>
          </div>
          <div className="cover-stage latest-cover-stage">
            {latest && <><Link to={`/issues/${latest.slug}`} className="latest-cover-link" aria-label={`阅读最新一期：${latest.title}`}><div className="cover-shadow" aria-hidden="true" /><IssueCover issue={latest} /></Link><span className="cover-caption">最新一期 · {latest.issueNumber}<br />{latest.title}</span></>}
          </div>
        </div>
      </section>

      <section className="section-block editorial-section">
        <div className="site-container editorial-grid">
          <div className="section-aside"><p className="eyebrow">办刊方向</p><span>OUR EDITORIAL SCOPE</span></div>
          <div>
            <h2>不只追逐一条快讯，<br />更在意它所处的业务现场。</h2>
            <p className="editorial-lead">《港航半月刊》以原创内容为核心，围绕港口、航运及相关产业组织选题。每期保留统计窗口、数据来源、影响评估与后续跟踪。</p>
            <div className="editorial-list">{sections.map((item) => <article key={item.number}><span>{item.number}</span><div><p>{item.english}</p><h3>{item.title}</h3></div><p>{item.text}</p></article>)}</div>
          </div>
        </div>
      </section>

      <section className="section-block issue-section">
        <div className="site-container">
          <div className="section-heading split-heading"><div><p className="eyebrow">2026 · 期号档案</p><h2>三期已公开，从目录进入全文。</h2></div><Link className="underlined-link" to="/issues">进入期刊档案 <ArrowRight aria-hidden="true" size={17} /></Link></div>
          <div className="issue-archive-grid home-issue-grid">{issues.map((issue) => <IssueCard key={issue.id} issue={issue} />)}</div>
        </div>
      </section>

      <section className="section-block reading-section">
        <div className="site-container reading-grid">
          <div className="reading-heading"><p className="eyebrow">在线阅读</p><h2>为持续阅读，<br />也为随时回看。</h2></div>
          <div className="reading-points">
            <div><BookOpen aria-hidden="true" /><h3>网页即刊物</h3><p>独立封面、完整目录与响应式正文，三期内容无需登录即可阅读。</p></div>
            <div><CalendarDays aria-hidden="true" /><h3>持续归档</h3><p>后续期号经整理核对后进入公开档案，保留清晰的时间与内容脉络。</p></div>
            <div><CircleCheck aria-hidden="true" /><h3>口径可回溯</h3><p>保留数据来源、统计说明和跨期跟踪，不只呈现孤立结论。</p></div>
          </div>
        </div>
      </section>

      <section className="home-cta"><div className="site-container home-cta-inner"><div><p>公开阅读 · 持续归档</p><h2>让阶段性研究，成为可回看的成果。</h2><span>当前为公开成果展示，无需注册，不收集订阅信息。</span></div><Link className="light-button" to="/updates">查看内容更新 <ArrowRight aria-hidden="true" size={18} /></Link></div></section>
    </>
  );
}
