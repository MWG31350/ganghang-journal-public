"use strict";

const token = document.querySelector('meta[name="local-token"]').content;
const byId = (id) => document.getElementById(id);
const fileInput = byId("file-input");
const dropzone = byId("dropzone");
const review = byId("review");
const form = byId("metadata-form");
const publishButton = byId("publish");
const restartButton = byId("restart");
const state = {
  issue: null,
  warnings: [],
  filename: "",
  slugs: [],
  operation: "",
  dirty: false,
};

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function showMessage(text, type = "error") {
  const box = byId("message");
  box.textContent = text;
  box.className = type === "success" ? "success" : "";
  box.hidden = !text;
}

function clearPublishResult() {
  const result = byId("publish-result");
  result.hidden = true;
  result.className = "";
  result.replaceChildren();
}

function setOperation(operation) {
  state.operation = operation;
  const analyzing = operation === "analyze";
  const publishing = operation === "publish";
  byId("busy").hidden = !analyzing;
  fileInput.disabled = Boolean(operation);
  restartButton.disabled = Boolean(operation);
  byId("download").disabled = Boolean(operation);
  publishButton.disabled = Boolean(operation);
  publishButton.textContent = publishing ? "正在检查并构建，请稍候…" : "检查并更新本地网站";
  dropzone.setAttribute("aria-busy", String(analyzing));
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      ...options,
      headers: { "X-Local-Token": token, ...(options.headers || {}) },
    });
  } catch {
    throw new Error("无法连接本机更新服务。请确认启动工具的命令窗口仍然打开，然后刷新本页。 ");
  }
  const text = await response.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || "本机服务返回了无法识别的结果" };
  }
  if (!response.ok) throw new Error(data.error || `操作失败（HTTP ${response.status}）`);
  return data;
}

async function refreshStatus() {
  try {
    const status = await request("/api/status");
    state.slugs = Array.isArray(status.slugs) ? status.slugs : [];
    byId("catalog-status").textContent = `本地档案：${status.issues} 期 · ${status.news} 条公开动态`;
    byId("node-status").textContent = status.nodeReady
      ? "Node.js 与网站依赖已就绪"
      : "网站依赖未就绪：请通过启动脚本完成首次安装";
    syncDuplicate();
    return status;
  } catch (error) {
    byId("catalog-status").textContent = "本地档案状态读取失败";
    showMessage(error.message);
    return null;
  }
}

function validateFile(file) {
  if (!file) return "没有读取到文件，请重新选择。";
  const name = file.name.toLowerCase();
  if (!name.endsWith(".docx") && !name.endsWith(".pdf")) {
    return "仅支持 DOCX 和 PDF。旧版 DOC 请先用 Word 另存为 DOCX。";
  }
  if (file.size <= 0) return "文件为空，请检查原稿。";
  if (file.size > 40 * 1024 * 1024) return "文件超过 40 MiB，请压缩图片或拆分后再试。";
  return "";
}

async function analyze(file) {
  const problem = validateFile(file);
  if (problem) {
    showMessage(problem);
    return;
  }
  setOperation("analyze");
  showMessage("");
  clearPublishResult();
  const data = new FormData();
  data.append("file", file, file.name);
  try {
    const result = await request("/api/analyze", { method: "POST", body: data });
    if (!result.issue || !Array.isArray(result.issue.sections)) {
      throw new Error("没有生成有效的期号内容，请检查原稿结构。 ");
    }
    state.issue = result.issue;
    state.warnings = Array.isArray(result.warnings) ? result.warnings : [];
    state.filename = result.filename || file.name;
    state.dirty = false;
    fillMetadata();
    renderReview();
    review.hidden = false;
    byId("catalog-status").textContent = `已解析：${state.filename}`;
    requestAnimationFrame(() => review.scrollIntoView({ behavior: "smooth", block: "start" }));
  } catch (error) {
    review.hidden = true;
    state.issue = null;
    showMessage(error.message);
  } finally {
    setOperation("");
    fileInput.value = "";
  }
}

function fillMetadata() {
  const issue = state.issue;
  for (const field of ["issueNumber", "slug", "title", "summary", "coverTheme", "englishTitle", "issueLabel", "window", "compiledAt"]) {
    const control = form.elements.namedItem(field);
    if (control) control.value = issue[field] || "";
  }
  form.elements.namedItem("publishDate").value = String(issue.publishedAt || "").slice(0, 10);
  byId("review-title").textContent = issue.title || issue.issueNumber;
  byId("section-count").textContent = `${issue.sections.length} 个`;
  byId("news-count").textContent = `${countNews(issue.sections)} 条`;
  byId("filename").textContent = state.filename;
  for (const id of ["check-data", "check-public", "check-layout", "allow-replace"]) byId(id).checked = false;
  syncDuplicate();
}

function countNews(sections) {
  return sections.reduce((total, section) => total + (section.blocks || []).reduce((subtotal, block) => {
    return subtotal + (block.type === "news" && Array.isArray(block.items) ? block.items.length : 0);
  }, 0), 0);
}

function syncDuplicate() {
  if (!state.issue) return;
  const duplicate = state.slugs.includes(state.issue.slug);
  byId("replace-wrap").hidden = !duplicate;
  if (!duplicate) byId("allow-replace").checked = false;
}

function renderWarnings() {
  const box = byId("warnings");
  box.replaceChildren();
  box.append(element("strong", "", "自动检查提示"));
  if (!state.warnings.length) {
    box.append(element("p", "", "未发现自动预警。自动解析不等于内容无误，仍需逐项核对原稿与公开边界。"));
    return;
  }
  const list = element("ul");
  for (const warning of state.warnings) list.append(element("li", "", warning));
  box.append(list);
}

function renderReview() {
  renderWarnings();
  const introBox = byId("intro-preview");
  introBox.replaceChildren();
  if (Array.isArray(state.issue.intro) && state.issue.intro.length) {
    const wrapper = element("div", "intro-copy");
    wrapper.append(element("h4", "", "本期导读"));
    for (const paragraph of state.issue.intro) wrapper.append(element("p", "", paragraph));
    introBox.append(wrapper);
  }

  const sectionsBox = byId("sections-preview");
  sectionsBox.replaceChildren();
  const toolbar = element("div", "preview-toolbar");
  toolbar.append(element("span", "", `共 ${state.issue.sections.length} 个公开板块、${countNews(state.issue.sections)} 条动态`));
  const toggle = element("button", "text-button", "展开全部动态");
  toggle.type = "button";
  toggle.id = "toggle-news";
  toggle.addEventListener("click", () => {
    const items = [...sectionsBox.querySelectorAll("details.news-item")];
    const shouldOpen = items.some((item) => !item.open);
    items.forEach((item) => { item.open = shouldOpen; });
    toggle.textContent = shouldOpen ? "收起全部动态" : "展开全部动态";
  });
  toolbar.append(toggle);
  sectionsBox.append(toolbar);

  state.issue.sections.forEach((section) => sectionsBox.append(renderSection(section)));
  const details = [...sectionsBox.querySelectorAll("details.news-item")];
  if (details[0]) details[0].open = true;
  if (!details.length) toggle.disabled = true;
}

function renderSection(section) {
  const wrapper = element("section", "preview-section");
  wrapper.id = `review-${section.id}`;
  wrapper.append(element("h3", "", section.title));
  if (section.description) wrapper.append(element("p", "section-description", section.description));
  for (const block of section.blocks || []) {
    if (block.type === "paragraph") {
      wrapper.append(element("p", "preview-paragraph", block.text));
    } else if (block.type === "heading") {
      wrapper.append(element("h4", "preview-subheading", block.text));
    } else if (block.type === "list") {
      const list = element("ol", "preview-list");
      (block.items || []).forEach((item) => list.append(element("li", "", item)));
      wrapper.append(list);
    } else if (block.type === "table") {
      wrapper.append(renderTable(block, section.title));
    } else if (block.type === "news") {
      (block.items || []).forEach((item) => wrapper.append(renderNews(item)));
    }
  }
  return wrapper;
}

function renderTable(block, sectionTitle) {
  const scroll = element("div", "table-scroll");
  scroll.tabIndex = 0;
  scroll.setAttribute("role", "region");
  scroll.setAttribute("aria-label", `${sectionTitle}数据表，可横向滚动`);
  const table = element("table");
  const head = element("thead");
  const headerRow = element("tr");
  (block.headers || []).forEach((header) => {
    const cell = element("th", "", header);
    cell.scope = "col";
    headerRow.append(cell);
  });
  head.append(headerRow);
  table.append(head);
  const body = element("tbody");
  (block.rows || []).forEach((row) => {
    const tr = element("tr");
    row.forEach((value) => tr.append(element("td", "", value)));
    body.append(tr);
  });
  table.append(body);
  scroll.append(table);
  return scroll;
}

function renderNews(item) {
  const details = element("details", "news-item");
  details.id = `review-${item.id}`;
  const summary = element("summary");
  summary.append(element("span", "news-number", String(item.number).padStart(2, "0")));
  const heading = element("span");
  heading.append(element("small", "news-meta", `${item.region} · ${item.category}`));
  heading.append(element("strong", "news-title", item.title));
  summary.append(heading);
  summary.append(element("span", "disclosure", "展开／收起"));
  details.append(summary);

  const body = element("div", "news-detail");
  const list = element("dl");
  const fields = [["核心摘要", item.summary], ["关键数据或政策依据", item.evidence], ["影响评估", item.impact]];
  for (const [label, value] of fields) {
    const row = element("div");
    row.append(element("dt", "", label));
    row.append(element("dd", "", value));
    list.append(row);
  }
  body.append(list);
  details.append(body);
  return details;
}

function syncMetadataField(target) {
  if (!state.issue || !target.name) return;
  if (target.name === "publishDate") {
    state.issue.publishedAt = target.value ? `${target.value}T08:00:00.000Z` : "";
  } else {
    state.issue[target.name] = target.value;
  }
  if (target.name === "slug") syncDuplicate();
  if (target.name === "title") byId("review-title").textContent = target.value || state.issue.issueNumber;
  state.dirty = true;
  clearPublishResult();
}

function validateBeforePublish() {
  if (!state.issue) return false;
  if (!form.reportValidity()) return false;
  const missing = ["check-data", "check-public", "check-layout"].find((id) => !byId(id).checked);
  if (missing) {
    showMessage("请先完成三项发布前核对，再更新本地网站。 ");
    byId(missing).focus();
    byId(missing).scrollIntoView({ behavior: "smooth", block: "center" });
    return false;
  }
  if (!byId("replace-wrap").hidden && !byId("allow-replace").checked) {
    showMessage("该 slug 已存在。若确实要替换同期内容，请勾选替换确认；否则请修改 slug。 ");
    byId("allow-replace").focus();
    return false;
  }
  return true;
}

function downloadIssue() {
  if (!state.issue || !form.reportValidity()) return;
  const content = JSON.stringify(state.issue, null, 2) + "\n";
  const url = URL.createObjectURL(new Blob([content], { type: "application/json;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${state.issue.slug || "new-issue"}-核对.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showMessage("核对 JSON 已下载。此操作只下载文件，尚未更新网站。", "success");
}

async function publish() {
  showMessage("");
  clearPublishResult();
  if (!validateBeforePublish()) return;
  setOperation("publish");
  const slug = state.issue.slug;
  try {
    const result = await request("/api/publish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ issue: state.issue, allowReplace: byId("allow-replace").checked }),
    });
    state.dirty = false;
    if (!state.slugs.includes(slug)) state.slugs.push(slug);
    const box = byId("publish-result");
    box.replaceChildren();
    box.append(element("strong", "", "本地网站更新成功"));
    box.append(element("p", "", `当前档案共 ${result.issues} 期，本期 ${result.news} 条动态。内容检查、TypeScript 检查和静态构建均已通过。`));
    box.append(element("p", "", "下一步：打开本地成品预览核对，再到 GitHub Desktop 填写 Summary、Commit 并 Push。工具没有自动提交或发布。"));
    const link = element("a", "", "打开本期本地成品预览 →");
    link.href = result.preview;
    link.target = "_blank";
    link.rel = "noreferrer";
    box.append(link);
    box.hidden = false;
    box.scrollIntoView({ behavior: "smooth", block: "center" });
    await refreshStatus();
  } catch (error) {
    const box = byId("publish-result");
    box.replaceChildren();
    box.className = "error";
    box.append(element("strong", "", "本次更新未完成"));
    box.append(element("p", "", error.message));
    box.append(element("p", "", "若是在写入档案后的自动检查中失败，工具已恢复更新前的 issues.json。请按提示修正后重试；不要跳过检查直接发布。"));
    box.hidden = false;
    box.scrollIntoView({ behavior: "smooth", block: "center" });
  } finally {
    setOperation("");
  }
}

function restart() {
  if (state.operation) return;
  state.issue = null;
  state.warnings = [];
  state.filename = "";
  state.dirty = false;
  review.hidden = true;
  fileInput.value = "";
  clearPublishResult();
  showMessage("");
  refreshStatus();
  byId("upload-panel").scrollIntoView({ behavior: "smooth", block: "start" });
}

fileInput.addEventListener("change", () => analyze(fileInput.files[0]));
form.addEventListener("input", (event) => syncMetadataField(event.target));
form.addEventListener("change", (event) => syncMetadataField(event.target));
publishButton.addEventListener("click", publish);
byId("download").addEventListener("click", downloadIssue);
restartButton.addEventListener("click", restart);

for (const eventName of ["dragenter", "dragover"]) {
  dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    if (!state.operation) dropzone.classList.add("dragging");
  });
}
for (const eventName of ["dragleave", "drop"]) {
  dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.remove("dragging");
  });
}
dropzone.addEventListener("drop", (event) => {
  if (!state.operation) analyze(event.dataTransfer.files[0]);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && dropzone.classList.contains("dragging")) dropzone.classList.remove("dragging");
});

refreshStatus();
