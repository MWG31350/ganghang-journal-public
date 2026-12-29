import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router";

const desktopNavItems = [
  { to: "/", label: "首页" },
  { to: "/issues", label: "期刊档案" },
  { to: "/search", label: "跨期检索" },
  { to: "/timeline", label: "事项时间线" },
  { to: "/topics", label: "专题成果" },
  { to: "/about", label: "关于刊物" },
];

const navItems = [
  ...desktopNavItems.slice(0, 5),
  { to: "/preview", label: "在线试读" },
  { to: "/share", label: "分享素材" },
  { to: "/updates", label: "内容更新" },
  desktopNavItems[5],
];

const seo: Record<string, { title: string; description: string }> = {
  "/": {
    title: "港航半月刊｜港口与航运领域的独立专业读物",
    description: "《港航半月刊》已上线三期完整公开内容，提供独立主题封面、期号目录、在线阅读与阅读统计。",
  },
  "/issues": {
    title: "期刊档案｜港航半月刊",
    description: "浏览《港航半月刊》2026年11月上、11月下与12月上期号，查看主题封面、完整目录并在线阅读。",
  },
  "/search": {
    title: "全站跨期检索｜港航半月刊",
    description: "跨期检索《港航半月刊》的期号导读、港航动态、正文数据、政策依据与影响评估，并直达原文。",
  },
  "/timeline": {
    title: "重点事项跨期时间线｜港航半月刊",
    description: "按原刊口径查看重点跟踪事项的落实情况、后续节点与真实原文出处。",
  },
  "/topics": {
    title: "专题成果｜港航半月刊",
    description: "按深圳港生产、国际航运网络、绿色航运、运价市场与供应链风险自动归档真实公开动态。",
  },
  "/share": {
    title: "微信分享卡片与期号海报｜港航半月刊",
    description: "在浏览器本机生成《港航半月刊》微信分享卡片和期号海报，二维码指向真实公开期号地址。",
  },
  "/preview": {
    title: "在线试读｜港航半月刊",
    description: "在线阅读《港航半月刊》三期公开全文，使用期号目录、地域筛选与动态详情。",
  },
  "/updates": {
    title: "内容更新｜港航半月刊",
    description: "了解《港航半月刊》后续期号归档流程、编辑核对方式与专业交流方向。",
  },
  "/about": {
    title: "关于刊物｜港航半月刊",
    description: "了解《港航半月刊》的产品定位、编辑方法、统计口径与公开使用边界。",
  },
};

export function RouteEffects() {
  const location = useLocation();
  useEffect(() => {
    const meta = seo[location.pathname] ?? (location.pathname.startsWith("/issues/") ? {
      title: "期号阅读｜港航半月刊",
      description: "阅读《港航半月刊》正式期号。",
    } : location.pathname.startsWith("/topics/") ? {
      title: "专题归档｜港航半月刊",
      description: "查看专题下的真实期号、港航动态、数据依据与影响评估。",
    } : location.pathname.startsWith("/share/") ? {
      title: "生成期号分享素材｜港航半月刊",
      description: "生成带有真实期号二维码的微信卡片和分享海报。",
    } : {
      title: "页面未找到｜港航半月刊",
      description: "返回《港航半月刊》继续浏览。",
    });
    document.title = meta.title;
    let description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!description) {
      description = document.createElement("meta");
      description.name = "description";
      document.head.appendChild(description);
    }
    description.content = meta.description;
    if (location.hash) {
      window.setTimeout(() => document.getElementById(location.hash.slice(1))?.scrollIntoView(), 0);
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [location.pathname, location.hash]);
  return null;
}

export function Header() {
  const location = useLocation();
  const routeKey = `${location.pathname}${location.search}`;
  const [drawer, setDrawer] = useState({ open: false, routeKey });
  const open = drawer.open && drawer.routeKey === routeKey;
  const setOpen = (value: boolean) => setDrawer({ open: value, routeKey });
  const closeRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDrawer({ open: false, routeKey });
        menuRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, routeKey]);

  return (
    <>
      <a className="skip-link" href={`#${location.pathname}#main-content`}>跳到主要内容</a>
      <div className="publication-bar">
        <div className="site-container publication-bar-inner">
          <span>港口 · 航运 · 产业观察</span>
          <span>每半月一期 · 网站在线阅读</span>
        </div>
      </div>
      <header className="site-header">
        <div className="site-container header-inner">
          <Link to="/" className="brand" aria-label="港航半月刊首页">
            <span className="brand-seal" aria-hidden="true">港</span>
            <span className="brand-type"><strong>港航半月刊</strong><small>PORT & SHIPPING REVIEW</small></span>
          </Link>
          <nav className="desktop-nav" aria-label="主导航">
            {desktopNavItems.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.to === "/"}>{item.label}</NavLink>
            ))}
          </nav>
          <div className="header-actions">
            <button ref={menuRef} type="button" className="menu-button" aria-label="打开导航菜单" aria-expanded={open} aria-controls="mobile-navigation" onClick={() => setOpen(true)}>
              <Menu aria-hidden="true" size={24} />
            </button>
          </div>
        </div>
      </header>
      {open && (
        <div className="drawer-layer" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}>
          <div className="mobile-drawer" id="mobile-navigation" role="dialog" aria-modal="true" aria-label="网站导航">
            <div className="drawer-heading">
              <span>港航半月刊</span>
              <button ref={closeRef} type="button" className="menu-button" aria-label="关闭导航菜单" onClick={() => setOpen(false)}><X aria-hidden="true" size={24} /></button>
            </div>
            <nav aria-label="移动端主导航">
              {navItems.map((item) => <NavLink key={item.to} to={item.to} end={item.to === "/"}><span>{item.label}</span><ArrowRight aria-hidden="true" size={18} /></NavLink>)}
            </nav>
            <p>公开成果展示 · 无需注册 · 不收集订阅信息</p>
          </div>
        </div>
      )}
    </>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-container footer-grid">
        <div className="footer-intro">
          <p className="footer-kicker">PORT & SHIPPING REVIEW</p>
          <h2>港航半月刊</h2>
          <p>以半月为节奏，持续记录港口、航运与相关产业。</p>
        </div>
        <div><h3>阅读</h3><Link to="/issues">期刊档案</Link><Link to="/preview">公开全文</Link><Link to="/about#editorial-method">编辑方法</Link></div>
        <div><h3>研究工具</h3><Link to="/search">全站跨期检索</Link><Link to="/timeline">重点事项时间线</Link><Link to="/topics">专题成果</Link><Link to="/share">分享卡片与海报</Link></div>
        <div className="footer-status"><span>当前定位</span><strong>公开研究成果展示</strong><p>无需注册，不设置订阅表单，不收集姓名、邮箱等个人信息。</p><Link to="/updates">内容更新与合作交流</Link></div>
      </div>
      <div className="site-container footer-bottom"><span>© 2026 港航半月刊</span><span>原创研究 · 公开阅读 · 持续归档</span></div>
    </footer>
  );
}

export function PageShell({ children }: { children: ReactNode }) {
  return <><Header /><main id="main-content">{children}</main><Footer /></>;
}

export function PageIntro({ eyebrow, title, description, aside }: { eyebrow: string; title: string; description: string; aside?: string }) {
  return (
    <section className="page-intro">
      <div className="site-container page-intro-grid">
        <div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="page-description">{description}</p></div>
        {aside && <p className="page-intro-aside">{aside}</p>}
      </div>
    </section>
  );
}
