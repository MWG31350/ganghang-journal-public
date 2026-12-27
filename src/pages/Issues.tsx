import { PageIntro } from "@/components/Layout";
import { IssueCard } from "@/components/journal/IssueCover";
import { issues } from "@/data/journal";

export default function Issues() {
  return (
    <>
      <PageIntro eyebrow="ISSUE ARCHIVE / 期号档案" title="三期内容，三种观察切面。" description="从绿色续航到复航分化，再到年末高位运行。每期均设独立主题封面、完整目录与网页阅读版本。" aside={"2026年11月上—12月上\n3 期已发布 · 当前公开全文"} />
      <section className="section-block archive-page">
        <div className="site-container">
          <div className="archive-toolbar"><span>2026 · 全部期号</span><span>{issues.length} 期已发布</span></div>
          <div className="issue-archive-grid">{issues.map((issue, index) => <IssueCard key={issue.id} issue={issue} priority={index === 0} />)}</div>
        </div>
      </section>
    </>
  );
}
