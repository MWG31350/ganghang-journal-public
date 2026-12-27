import { ArrowRight, BarChart3, Check, CircleAlert, Copyright, Database, ShieldCheck } from "lucide-react";
import { Link } from "react-router";
import { PageIntro } from "@/components/Layout";

export default function About() {
  return (
    <>
      <PageIntro eyebrow="ABOUT THE JOURNAL / 关于刊物" title="把内容做好，也把边界说清。" description="《港航半月刊》是围绕港口、航运与相关产业形成的信息整理和研究成果，当前以公开网页展示阶段性内容、编辑方法与持续观察。" aside={"公开成果 · 半月节奏\n网站直接阅读"} />
      <section className="section-block about-editorial">
        <div className="site-container about-grid"><div><p className="eyebrow">办刊原则</p><h2>事实有出处，判断有边界。</h2></div><div className="principle-list"><div><Check aria-hidden="true" /><p><strong>真实内容再公开</strong>不编造期号、文章、行业数据、发行规模或读者评价。</p></div><div><Check aria-hidden="true" /><p><strong>区分事实与观察</strong>正式内容说明数据来源、统计口径和必要的适用范围，影响评估不替代官方结论。</p></div><div><Check aria-hidden="true" /><p><strong>持续修订与留档</strong>期号、目录和发布日期进入档案，重要修订保留说明，后续事项持续跟踪。</p></div></div></div>
      </section>
      <section className="section-block service-section" id="editorial-method">
        <div className="site-container service-grid"><div><p className="eyebrow">编辑方法</p><h2>从分散信息，<br />到结构化阅读。</h2><p>以半月为观察窗口，把港口数据、航运动态、影响评估和后续跟踪组织成统一内容结构。</p></div><div className="service-table"><div><span>01</span><div><h3>明确统计窗口</h3><p>记录信息覆盖时间与编制日期。窗口外事项、同一事项的后续进展和历史背景分别处理，避免混用时间口径。</p></div></div><div><span>02</span><div><h3>整理事实与依据</h3><p>优先核对官方发布和原始出处，保留吞吐量、运价、航线与运力等关键数据的适用范围。</p></div></div><div><span>03</span><div><h3>区分事实与影响评估</h3><p>每条动态分别呈现摘要、关键数据或政策依据与影响评估，让读者能够回到依据理解判断。</p></div></div><div><span>04</span><div><h3>跨期闭环跟踪</h3><p>对重点事项标记已落实、推进中或继续观察，后续期号回到同一问题，不把半月刊做成孤立的信息堆积。</p></div></div></div></div>
      </section>
      <section className="section-block service-section" id="publication-notes">
        <div className="site-container service-grid"><div><p className="eyebrow">公开成果展示</p><h2>当前定位清晰，<br />功能保持克制。</h2><p>静态公开版专注内容阅读与成果呈现；账号、数据库和收费能力仅作为未来确有需求时的技术储备。</p></div><div className="service-table"><div><span>01</span><div><h3>当前已经提供</h3><p>三期完整公开全文、独立主题封面、期号与文章目录、动态搜索和地域筛选，以及适配手机的网页阅读体验。</p></div></div><div><span>02</span><div><h3>后续持续补充</h3><p>新期号经附件整理、内容核对和双端复验后进入公开档案，同时保留编辑方法、统计口径与必要的修订说明。</p></div></div><div><span>03</span><div><h3>当前明确不提供</h3><p>不设置登录、读者中心、订阅意向表单、付费套餐或阅读权益，不收集办理订阅所需的个人信息。</p></div></div><div><span>04</span><div><h3>非官方网站声明</h3><p>本站用于个人专业研究与信息整理成果展示，不是政府机关官方网站或官方出版物。涉及单位工作成果、署名或标识时，应以完成相应公开审核为前提。</p></div></div></div></div>
      </section>
      <section className="section-block rights-section">
        <div className="site-container rights-grid"><article><Copyright aria-hidden="true" /><h2>原创与版权</h2><p>公开阅读不等于放弃著作权。刊物正文、封面与相关原创内容的权利归属及转载规则，以正式发布时的版权声明为准。</p></article><article><ShieldCheck aria-hidden="true" /><h2>阅读与信息</h2><p>公开内容无需注册即可阅读。网站不设置订阅表单，不要求读者提交姓名、邮箱、单位或备注等个人信息。</p></article><article><Database aria-hidden="true" /><h2>统计口径</h2><p>不同机构、不同窗口和不同指标的数据不直接混用。原刊中的预测与影响评估用于研究交流，数据以官方最终发布为准。</p></article><article><BarChart3 aria-hidden="true" /><h2>访问统计</h2><p>如启用阅读统计，网站会按期号汇总访问次数，并由统计服务处理页面路径、来源页面、大致地域、浏览器、系统、语言与屏幕宽度等信息。阅读人次不等同于实名读者人数，不用于识别个人。</p></article></div>
      </section>
      <section className="about-warning"><div className="site-container"><CircleAlert aria-hidden="true" size={25} /><div><h2>当前为公开阅读与成果展示版</h2><p>不提供付费订阅、订单或阅读权益服务，后续更新仅通过公开期号档案呈现。</p></div><Link className="light-button" to="/updates">查看内容更新 <ArrowRight aria-hidden="true" size={18} /></Link></div></section>
    </>
  );
}
