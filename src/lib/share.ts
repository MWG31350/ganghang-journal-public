import { toDataURL } from "qrcode";
import type { IssueContent } from "@contracts/journal-content";

export type ShareFormat = "poster" | "card";

type Palette = { background: string; ink: string; accent: string; paper: string };

const palettes: Record<IssueContent["coverTheme"], Palette> = {
  green: { background: "#173f3b", ink: "#102d3b", accent: "#71844d", paper: "#f4f1e9" },
  routes: { background: "#163346", ink: "#102d3b", accent: "#a33b2b", paper: "#f4f1e9" },
  momentum: { background: "#482f35", ink: "#102d3b", accent: "#a33b2b", paper: "#f4f1e9" },
};

export function getIssueShareUrl(slug: string): string {
  return `${window.location.origin}${window.location.pathname}#/issues/${encodeURIComponent(slug)}`;
}

export function isLocalSharePreview(): boolean {
  return ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);
}

export function buildShareText(issue: IssueContent, url: string): string {
  return `《港航半月刊》${issue.issueNumber}｜${issue.title}\n${issue.summary}\n在线阅读：${url}`;
}

function wrapText(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const paragraphs = text.replace(/\s+/g, " ").trim().split("\n");
  const lines: string[] = [];
  let current = "";
  let truncated = false;

  outer: for (const paragraph of paragraphs) {
    for (const character of paragraph) {
      const candidate = current + character;
      if (current && context.measureText(candidate).width > maxWidth) {
        lines.push(current);
        current = character;
        if (lines.length === maxLines) {
          truncated = true;
          break outer;
        }
      } else {
        current = candidate;
      }
    }
  }
  if (!truncated && current && lines.length < maxLines) lines.push(current);
  if (truncated && lines.length > 0) {
    let last = lines[lines.length - 1];
    while (last && context.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
    lines[lines.length - 1] = `${last}…`;
  }
  return lines;
}

function drawLines(
  context: CanvasRenderingContext2D,
  lines: string[],
  x: number,
  y: number,
  lineHeight: number,
): number {
  lines.forEach((line, index) => context.fillText(line, x, y + index * lineHeight));
  return y + Math.max(0, lines.length - 1) * lineHeight;
}

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("二维码图片载入失败"));
    image.src = source;
  });
}

function drawStats(
  context: CanvasRenderingContext2D,
  issue: IssueContent,
  x: number,
  y: number,
  width: number,
  compact: boolean,
) {
  const stats = issue.stats.slice(0, 3);
  const columnWidth = width / Math.max(stats.length, 1);
  stats.forEach((stat, index) => {
    const left = x + index * columnWidth;
    context.fillStyle = "#102d3b";
    context.font = `700 ${compact ? 32 : 44}px "Noto Serif CJK SC", "Songti SC", serif`;
    context.fillText(stat.value, left, y, columnWidth - 22);
    context.fillStyle = "#6c7779";
    context.font = `400 ${compact ? 16 : 20}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    drawLines(context, wrapText(context, stat.label, columnWidth - 22, compact ? 2 : 3), left, y + (compact ? 32 : 42), compact ? 24 : 30);
  });
}

async function drawPoster(
  context: CanvasRenderingContext2D,
  issue: IssueContent,
  qrImage: HTMLImageElement,
  url: string,
  palette: Palette,
) {
  const width = 1080;
  const height = 1440;
  context.fillStyle = palette.paper;
  context.fillRect(0, 0, width, height);
  context.fillStyle = palette.background;
  context.fillRect(0, 0, width, 218);
  context.fillStyle = "#f4f1e9";
  context.font = '700 36px "Noto Serif CJK SC", "Songti SC", serif';
  context.fillText("港航半月刊", 72, 88);
  context.font = '400 18px Georgia, serif';
  context.fillText("PORT & SHIPPING REVIEW", 72, 126);
  context.font = '400 23px "PingFang SC", "Microsoft YaHei", sans-serif';
  context.fillText(issue.issueLabel, 72, 182);
  context.textAlign = "right";
  context.fillText("公开研究档案", 1008, 88);
  context.textAlign = "left";

  context.fillStyle = palette.accent;
  context.fillRect(72, 270, 52, 6);
  context.fillStyle = palette.ink;
  context.font = '700 64px "Noto Serif CJK SC", "Songti SC", serif';
  const titleLines = wrapText(context, issue.title, 920, 3);
  const titleBottom = drawLines(context, titleLines, 72, 356, 84);

  context.fillStyle = "#31464f";
  context.font = '400 29px "PingFang SC", "Microsoft YaHei", sans-serif';
  drawLines(context, wrapText(context, issue.summary, 920, 4), 72, titleBottom + 78, 48);

  context.strokeStyle = "#d5d3ca";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(72, 790);
  context.lineTo(1008, 790);
  context.stroke();
  drawStats(context, issue, 72, 864, 920, false);

  context.fillStyle = "#6c7779";
  context.font = '400 21px "PingFang SC", "Microsoft YaHei", sans-serif';
  drawLines(context, wrapText(context, `统计窗口：${issue.window} ｜ 编制日期：${issue.compiledAt}`, 920, 2), 72, 1034, 34);

  context.fillStyle = palette.background;
  context.fillRect(0, 1120, width, 320);
  context.fillStyle = "#f4f1e9";
  context.font = '700 30px "Noto Serif CJK SC", "Songti SC", serif';
  context.fillText("每一期，都保留可回看的依据。", 72, 1202);
  context.font = '400 21px "PingFang SC", "Microsoft YaHei", sans-serif';
  context.fillStyle = "#d5ddda";
  context.fillText("公开全文 · 无需注册 · 数据以官方最终发布为准", 72, 1250);
  context.font = '400 17px "PingFang SC", "Microsoft YaHei", sans-serif';
  drawLines(context, wrapText(context, url, 650, 2), 72, 1332, 28);
  context.drawImage(qrImage, 804, 1172, 196, 196);
  context.fillStyle = "#f4f1e9";
  context.font = '400 17px "PingFang SC", "Microsoft YaHei", sans-serif';
  context.textAlign = "center";
  context.fillText("扫码阅读本期全文", 902, 1404);
  context.textAlign = "left";
}

async function drawCard(
  context: CanvasRenderingContext2D,
  issue: IssueContent,
  qrImage: HTMLImageElement,
  palette: Palette,
) {
  const width = 1200;
  const height = 630;
  context.fillStyle = palette.paper;
  context.fillRect(0, 0, width, height);
  context.fillStyle = palette.background;
  context.fillRect(0, 0, 20, height);
  context.fillStyle = palette.ink;
  context.font = '700 30px "Noto Serif CJK SC", "Songti SC", serif';
  context.fillText("港航半月刊", 64, 68);
  context.fillStyle = palette.accent;
  context.font = '600 18px "PingFang SC", "Microsoft YaHei", sans-serif';
  context.fillText(`${issue.issueLabel} · 公开全文`, 64, 112);
  context.fillStyle = palette.ink;
  context.font = '700 50px "Noto Serif CJK SC", "Songti SC", serif';
  const titleBottom = drawLines(context, wrapText(context, issue.title, 820, 3), 64, 190, 64);
  context.fillStyle = "#31464f";
  context.font = '400 23px "PingFang SC", "Microsoft YaHei", sans-serif';
  drawLines(context, wrapText(context, issue.summary, 820, 2), 64, titleBottom + 48, 36);
  drawStats(context, issue, 64, 488, 820, true);
  context.strokeStyle = "#d5d3ca";
  context.beginPath();
  context.moveTo(910, 64);
  context.lineTo(910, 566);
  context.stroke();
  context.drawImage(qrImage, 948, 158, 196, 196);
  context.fillStyle = palette.ink;
  context.font = '600 20px "PingFang SC", "Microsoft YaHei", sans-serif';
  context.textAlign = "center";
  context.fillText("微信扫码阅读", 1046, 394);
  context.font = '400 16px "PingFang SC", "Microsoft YaHei", sans-serif';
  drawLines(context, wrapText(context, issue.compiledAt, 196, 1), 1046, 432, 24);
  context.textAlign = "left";
  context.fillStyle = "#6c7779";
  context.font = '400 15px "PingFang SC", "Microsoft YaHei", sans-serif';
  context.fillText("原创研究 · 公开阅读 · 持续归档", 64, 590);
}

export async function renderShareImage(
  issue: IssueContent,
  format: ShareFormat,
  url: string,
): Promise<string> {
  const canvas = document.createElement("canvas");
  canvas.width = format === "poster" ? 1080 : 1200;
  canvas.height = format === "poster" ? 1440 : 630;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("当前浏览器无法创建图片画布");
  await document.fonts.ready;
  const qrSource = await toDataURL(url, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 240,
    color: { dark: "#102d3b", light: "#faf9f5" },
  });
  const qrImage = await loadImage(qrSource);
  const palette = palettes[issue.coverTheme];
  if (format === "poster") await drawPoster(context, issue, qrImage, url, palette);
  else await drawCard(context, issue, qrImage, palette);
  return canvas.toDataURL("image/png");
}
