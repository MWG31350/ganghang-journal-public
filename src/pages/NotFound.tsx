import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";

export default function NotFound() {
  return (
    <section className="reader-gate site-container">
      <p className="eyebrow">404 / 页面未找到</p>
      <h1>这一页不在本期目录里。</h1>
      <p>页面地址可能已调整，返回首页继续浏览。</p>
      <Link className="primary-button" to="/"><ArrowLeft aria-hidden="true" size={18} />返回首页</Link>
    </section>
  );
}
