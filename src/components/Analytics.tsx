import { useEffect, useState } from "react";
import { Eye } from "lucide-react";
import { useLocation } from "react-router";
import { analyticsEnabled, fetchIssueViews, trackPageView } from "@/lib/analytics";

export function AnalyticsTracker() {
  const location = useLocation();

  useEffect(() => {
    let active = true;
    const path = location.pathname;
    void trackPageView(path, () => active);
    return () => {
      active = false;
    };
  }, [location.pathname]);

  return null;
}

type ViewState =
  | { status: "loading" | "empty" | "unavailable" }
  | { status: "ready"; count: number };

export function IssueViewCount({ slug, variant = "card" }: { slug: string; variant?: "card" | "detail" }) {
  const [result, setResult] = useState<{ slug: string; state: ViewState } | null>(null);
  const state: ViewState = result?.slug === slug ? result.state : { status: "loading" };

  useEffect(() => {
    if (!analyticsEnabled) return;
    const controller = new AbortController();
    fetchIssueViews(slug, controller.signal).then((count) => {
      setResult({ slug, state: count === null ? { status: "empty" } : { status: "ready", count } });
    }).catch((error: unknown) => {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setResult({ slug, state: { status: "unavailable" } });
    });
    return () => controller.abort();
  }, [slug]);

  if (!analyticsEnabled) return null;
  const label = state.status === "ready"
    ? `${state.count.toLocaleString("zh-CN")} 人次阅读`
    : state.status === "loading"
      ? "阅读统计加载中…"
      : state.status === "empty"
        ? "暂无阅读统计"
        : "阅读统计暂不可用";

  return (
    <span
      className={`issue-view-count issue-view-count-${variant}`}
      aria-live="polite"
      title="累计访问计数，用于观察阅读热度，不等同于去重后的实际读者人数"
    >
      <Eye aria-hidden="true" size={14} />
      {label}
    </span>
  );
}
