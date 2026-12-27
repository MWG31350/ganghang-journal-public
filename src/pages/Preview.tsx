import { ArrowRight, BookOpen, LockOpen } from "lucide-react";
import { Link } from "react-router";
import { PageIntro } from "@/components/Layout";
import { IssueCard } from "@/components/journal/IssueCover";
import { issues } from "@/data/journal";

export default function Preview() {
  return (
    <>
      <PageIntro eyebrow="ONLINE READING / 在线阅读" title="从三期真实内容开始读起。" description="选择期号，先查看完整目录，再进入数据、动态与跟踪事项。当前三期均开放全文，无需登录。" aside={"3 期公开全文\n支持手机与电脑阅读\n不提供网盘下载"} />
      <section className="section-block reading-library">
        <div className="site-container">
          <div className="open-reading-note"><LockOpen aria-hidden="true" size={24} /><div><h2>公开全文阅读</h2><p>当前网站以公开成果展示为定位，所有已发布期号均可直接阅读，无需注册、登录或提供个人信息。</p></div></div>
          <div className="issue-archive-grid">{issues.map((issue) => <IssueCard key={issue.id} issue={issue} />)}</div>
        </div>
      </section>
      <section className="section-block reading-guide">
        <div className="site-container reading-guide-grid"><div><p className="eyebrow">HOW TO READ</p><h2>先读趋势，再核口径。</h2></div><div><article><span>01</span><BookOpen aria-hidden="true" /><h3>本期导读与关键数字</h3><p>先用导读和三项关键指标建立整体认识，再进入各板块。</p></article><article><span>02</span><BookOpen aria-hidden="true" /><h3>目录直达具体动态</h3><p>目录不仅列出章节，也列出本期每一条港航动态。</p></article><article><span>03</span><BookOpen aria-hidden="true" /><h3>展开依据与影响评估</h3><p>区分原刊事实、政策依据与影响判断，数据以官方最终发布为准。</p></article></div></div>
      </section>
      <section className="home-cta"><div className="site-container home-cta-inner"><div><p>持续跟踪 · 公开归档</p><h2>后续内容，将在核对后进入期号档案。</h2><span>浏览更新流程与产品交流方向，无需登记个人信息。</span></div><Link className="light-button" to="/updates">了解内容更新 <ArrowRight aria-hidden="true" size={18} /></Link></div></section>
    </>
  );
}
