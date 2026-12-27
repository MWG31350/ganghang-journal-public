import { Archive, ArrowRight, FileCheck2, FileText, MessagesSquare, SearchCheck, ShieldCheck } from "lucide-react";
import { Link } from "react-router";
import { PageIntro } from "@/components/Layout";

const updateSteps = [
  { icon: FileText, title: "资料整理", text: "将新一期 DOCX 或 PDF 按统计窗口、板块和动态进行结构化整理，保留原始附件。" },
  { icon: SearchCheck, title: "内容核对", text: "核对期号、动态数量、数据口径、表格跨页衔接和跨期跟踪，区分公开内容与内部编辑材料。" },
  { icon: Archive, title: "公开归档", text: "生成主题封面与完整目录，检查电脑和手机阅读效果后进入期号档案，保留可回看的发布时间。" },
];

export default function Updates() {
  return (
    <>
      <PageIntro eyebrow="CONTENT UPDATES / 内容更新" title="持续归档，也欢迎专业交流。" description="当前网站用于公开展示阶段性港航信息整理与研究成果。后续期号将在整理、核对后进入档案，无需注册或订阅。" aside={"公开全文 · 持续归档\n不设置付费订阅\n不收集个人信息"} />
      <section className="section-block service-section">
        <div className="site-container service-grid">
          <div><p className="eyebrow">后续如何更新</p><h2>从原始刊物，<br />到可回看的网页档案。</h2><p>继续采用“附件整理→内容核对→更新网站”的方式，保持封面、目录、数据表和动态结构一致。</p></div>
          <div className="service-table">{updateSteps.map((step, index) => { const Icon = step.icon; return <div key={step.title}><span>{String(index + 1).padStart(2, "0")}</span><div><Icon aria-hidden="true" size={21} /><h3>{step.title}</h3><p>{step.text}</p></div></div>; })}</div>
        </div>
      </section>
      <section className="section-block rights-section" id="collaboration">
        <div className="site-container"><div className="section-heading"><p className="eyebrow">PROFESSIONAL EXCHANGE / 合作交流</p><h2>围绕真实问题，交流研究方法。</h2><p>当前以专业交流和产品展示为主，不设置商业订阅套餐。</p></div><div className="rights-grid">
          <article><MessagesSquare aria-hidden="true" /><h2>选题与内容</h2><p>围绕港口运行、航运网络、运价变化和产业链观察，交流值得持续跟踪的选题与业务问题。</p></article>
          <article><FileCheck2 aria-hidden="true" /><h2>数据与口径</h2><p>重视官方发布、统计窗口和指标适用范围。发现口径差异或内容修订需要时，应先核实原始出处。</p></article>
          <article><Archive aria-hidden="true" /><h2>成果与产品</h2><p>展示信息整理、结构化编辑和网页产品化能力，为后续港航研究、内部资料展示或专业合作提供参考。</p></article>
        </div></div>
      </section>
      <section className="section-block about-editorial">
        <div className="site-container about-grid"><div><p className="eyebrow">信息公开边界</p><h2>不设置无效入口，<br />不收集不必要的信息。</h2></div><div className="principle-list"><div><ShieldCheck aria-hidden="true" /><p><strong>无需注册</strong>已发布内容直接公开阅读，不提供登录、读者中心或阅读权益状态。</p></div><div><ShieldCheck aria-hidden="true" /><p><strong>没有在线表单</strong>本页不收集姓名、邮箱、单位名称或订阅意向；具体联系渠道在确认后再行公布。</p></div><div><ShieldCheck aria-hidden="true" /><p><strong>不涉及交易</strong>当前不提供单期、半年、全年或机构付费订阅，不展示付款按钮或虚构服务状态。</p></div></div></div>
      </section>
      <section className="home-cta"><div className="site-container home-cta-inner"><div><p>从已公开内容开始</p><h2>先读一份完整的港航观察。</h2><span>三期全文、42 条动态及完整目录均已开放。</span></div><Link className="light-button" to="/issues">进入期号档案 <ArrowRight aria-hidden="true" size={18} /></Link></div></section>
    </>
  );
}
