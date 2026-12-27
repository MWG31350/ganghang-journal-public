const code = (import.meta.env.VITE_GOATCOUNTER_CODE || "").trim().toLowerCase();
const validCode = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(code);
const localHosts = new Set(["127.0.0.1", "localhost", "::1"]);

export const analyticsEnabled = Boolean(
  validCode && import.meta.env.PROD && !localHosts.has(window.location.hostname),
);

type GoatCounter = {
  no_onload?: boolean;
  count?: (options: { path: string; title?: string }) => void;
};

declare global {
  interface Window {
    goatcounter?: GoatCounter;
  }
}

let loader: Promise<void> | undefined;

function loadCounterScript(): Promise<void> {
  if (!analyticsEnabled) return Promise.resolve();
  if (window.goatcounter?.count) return Promise.resolve();
  if (loader) return loader;

  window.goatcounter = { ...window.goatcounter, no_onload: true };
  loader = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://gc.zgo.at/count.v5.js";
    script.async = true;
    script.crossOrigin = "anonymous";
    script.integrity = "sha384-atnOLvQb9t+jTSipvd75X2yginT4PjVbqDdlJAmxMm+wYElFmeR6EmLP5bYeoRVQ";
    script.dataset.goatcounter = `https://${code}.goatcounter.com/count`;
    script.addEventListener("load", () => resolve(), { once: true });
    script.addEventListener("error", () => reject(new Error("访问统计脚本加载失败")), { once: true });
    document.head.appendChild(script);
  }).catch((error) => {
    loader = undefined;
    throw error;
  });
  return loader;
}

export async function trackPageView(path: string, isCurrent: () => boolean = () => true): Promise<void> {
  if (!analyticsEnabled || navigator.doNotTrack === "1") return;
  try {
    await loadCounterScript();
    if (isCurrent()) window.goatcounter?.count?.({ path, title: document.title });
  } catch {
    // Analytics must never interrupt reading. A blocked script simply means no hit.
  }
}

export async function fetchIssueViews(slug: string, signal?: AbortSignal): Promise<number | null> {
  if (!analyticsEnabled) return null;
  const path = `/issues/${slug}`;
  const endpoint = `https://${code}.goatcounter.com/counter/${encodeURIComponent(path)}.json`;
  const response = await fetch(endpoint, {
    headers: { Accept: "application/json" },
    credentials: "omit",
    signal,
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`阅读统计请求失败：${response.status}`);
  const data = await response.json() as { count?: unknown };
  if (typeof data.count !== "string" || !data.count.trim()) {
    throw new Error("阅读统计返回格式无效");
  }
  const value = Number(data.count.replace(/[^0-9]/g, ""));
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error("阅读统计数值无效");
  }
  return value;
}
