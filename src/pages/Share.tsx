import { useEffect, useState } from "react";
import { Check, Copy, Download, Image as ImageIcon, LoaderCircle, Share2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import { PageIntro } from "@/components/Layout";
import { findIssueBySlug, issueCatalog, issues } from "@/data/journal";
import { buildShareText, getIssueShareUrl, isLocalSharePreview, renderShareImage, type ShareFormat } from "@/lib/share";

async function copyText(text: string): Promise<void> {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand("copy");
  textarea.remove();
  if (!copied) throw new Error("复制失败");
}

export default function Share() {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const issue = slug ? findIssueBySlug(slug) : issues.length > 0 ? findIssueBySlug(issues[0].slug) : undefined;
  const [format, setFormat] = useState<ShareFormat>("poster");
  const [retry, setRetry] = useState(0);
  const [image, setImage] = useState<{ key: string; url?: string; error?: string } | null>(null);
  const [copyState, setCopyState] = useState({ key: "", status: "" });
  const [nativeShareState, setNativeShareState] = useState("");

  const shareUrl = issue ? getIssueShareUrl(issue.slug) : "";
  const imageKey = issue ? `${issue.slug}|${format}|${shareUrl}|${retry}` : "";

  useEffect(() => {
    if (!issue) return;
    let active = true;
    renderShareImage(issue, format, shareUrl).then((url) => {
      if (active) setImage({ key: imageKey, url });
    }).catch((error: unknown) => {
      if (active) setImage({ key: imageKey, error: error instanceof Error ? error.message : "图片生成失败，请重试" });
    });
    return () => { active = false; };
  }, [issue, format, shareUrl, imageKey]);

  if (!issue) return <section className="reader-gate site-container"><p className="eyebrow">SHARE</p><h1>没有找到可分享的期号。</h1><p>请从期刊档案选择一期已公开内容。</p><Link className="primary-button" to="/issues">返回期刊档案</Link></section>;

  const currentImage = image?.key === imageKey ? image : null;
  const issueSlug = issue.slug;
  const issueNumber = issue.issueNumber;
  const shareText = buildShareText(issue, shareUrl);
  const copyStatus = copyState.key === issueSlug ? copyState.status : "";
  const fileLabel = format === "poster" ? "分享海报" : "微信卡片";

  async function handleCopy() {
    try {
      await copyText(shareText);
      setCopyState({ key: issueSlug, status: "已复制分享文案和真实链接" });
    } catch {
      setCopyState({ key: issueSlug, status: "复制失败，请手动复制下方链接" });
    }
  }

  async function handleNativeShare() {
    if (!navigator.share) return;
    try {
      await navigator.share({ title: `《港航半月刊》${issueNumber}`, text: shareText, url: shareUrl });
      setNativeShareState("已打开系统分享面板");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setNativeShareState("系统分享暂不可用，请复制文案或保存图片");
    }
  }

  return (
    <>
      <PageIntro eyebrow="WECHAT SHARE / 分享素材" title="把一期研究，清楚地分享出去。" description="选择期号，生成竖版海报或横版微信卡片。图片在您的浏览器本机生成，二维码指向当前网站的真实期号地址，不上传分享者信息。" aside={"1080 × 1440 期号海报\n1200 × 630 微信卡片 · PNG 下载"} />
      <section className="section-block share-section"><div className="site-container share-layout">
        <div className="share-controls">
          <div className="share-control-heading"><span>01</span><div><h2>选择期号</h2><p>标题、导读和关键数字均取自当前公开档案。</p></div></div>
          <label className="share-issue-select">期号<select value={issue.slug} onChange={(event) => navigate(`/share/${event.target.value}`)}>{issueCatalog.map((item) => <option key={item.slug} value={item.slug}>{item.issueNumber}｜{item.title}</option>)}</select></label>
          <div className="share-current-issue"><span>{issue.issueLabel}</span><h3>{issue.title}</h3><p>{issue.summary}</p></div>

          <div className="share-control-heading"><span>02</span><div><h2>选择版式</h2><p>海报适合保存与逐人分享，横版卡片适合聊天窗口展示。</p></div></div>
          <div className="share-format-tabs" role="group" aria-label="分享图片版式"><button type="button" className={format === "poster" ? "active" : ""} aria-pressed={format === "poster"} onClick={() => setFormat("poster")}><ImageIcon aria-hidden="true" size={18} /><span>期号海报<small>1080 × 1440</small></span></button><button type="button" className={format === "card" ? "active" : ""} aria-pressed={format === "card"} onClick={() => setFormat("card")}><Share2 aria-hidden="true" size={18} /><span>微信卡片<small>1200 × 630</small></span></button></div>

          <div className="share-control-heading"><span>03</span><div><h2>保存或复制</h2><p>微信内可长按图片保存，再发送给朋友或朋友圈。</p></div></div>
          {isLocalSharePreview() && <p className="share-local-note">当前为本机预览，二维码也指向本机地址。用于公开分享时，请在正式公开网站上重新生成。</p>}
          <div className="share-actions">
            {currentImage?.url ? <a className="primary-button" href={currentImage.url} download={`港航半月刊_${issue.issueNumber}_${fileLabel}.png`}><Download aria-hidden="true" size={18} />下载{fileLabel}</a> : <button className="primary-button" type="button" disabled><Download aria-hidden="true" size={18} />图片生成中</button>}
            <button className="secondary-button" type="button" onClick={handleCopy}><Copy aria-hidden="true" size={18} />复制分享文案</button>
            {typeof navigator.share === "function" && <button className="underlined-link" type="button" onClick={handleNativeShare}><Share2 aria-hidden="true" size={17} />打开系统分享</button>}
          </div>
          <div className="share-feedback" aria-live="polite">{copyStatus && <p><Check aria-hidden="true" size={16} />{copyStatus}</p>}{nativeShareState && <p>{nativeShareState}</p>}</div>
          <label className="share-url-label">二维码与分享文案使用同一地址<textarea readOnly value={shareUrl} rows={3} onFocus={(event) => event.target.select()} /></label>
        </div>

        <div className={`share-preview share-preview-${format}`}>
          <div className="share-preview-heading"><span>实时预览</span><strong>{format === "poster" ? "1080 × 1440 PNG" : "1200 × 630 PNG"}</strong></div>
          {currentImage?.url ? <img src={currentImage.url} alt={`${issue.issueNumber}${fileLabel}预览，包含期号标题、关键数字和阅读二维码`} /> : currentImage?.error ? <div className="share-render-state"><p>{currentImage.error}</p><button className="secondary-button" type="button" onClick={() => setRetry((value) => value + 1)}>重新生成</button></div> : <div className="share-render-state"><LoaderCircle aria-hidden="true" size={28} /><p>正在排版中文内容并生成二维码…</p></div>}
          <p>生成与下载均在当前浏览器完成；本页不记录谁保存或分享了图片。</p>
        </div>
      </div></section>
      <section className="share-note"><div className="site-container"><strong>使用说明</strong><p>这里生成的是可保存、可转发的图片素材，不会自动发布到微信或朋友圈。微信聊天中的链接缩略卡由微信平台读取，本页不承诺控制其展示样式。</p></div></section>
    </>
  );
}
