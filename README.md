# 港航半月刊 · 静态公开阅读版

《港航半月刊》公开成果展示网站。当前主产品用于展示阶段性港航信息整理与研究成果，提供三期完整公开全文、独立主题封面、完整目录、全站跨期检索、重点事项时间线、专题归档和分享素材生成。

## 当前定位

- 公开成果展示，不是付费订阅平台。
- 已发布内容直接阅读，无需注册或登录。
- 不设置读者中心、订阅意向、订单或阅读权益。
- 不收集姓名、邮箱、单位等不必要的个人信息。
- 不展示单期、半年、全年或机构付费套餐。
- 内容更新页仅说明后续归档流程与专业交流方向，不提供无效表单或虚构联系方式。
- 本站不是政府机关官方网站或官方出版物；涉及单位工作成果、署名或标识时，应先完成相应公开审核。

Node.js 后端、MySQL、Kimi OAuth 和订单预留结构已移至单独的**全栈备用版本**，不属于当前静态主产品。

## 功能

- 2026 年 11 月上、11 月下、12 月上三期完整公开全文，共 42 条动态。
- 每期独立主题封面、关键数字、导读、章节目录和动态直达链接。
- 动态地域筛选、关键词搜索、批量展开；数据表适配桌面和手机。
- 全站跨期检索：覆盖期号导读、动态、正文、表格、数据依据与影响评估，支持期号、类型、地域和分类筛选。
- 重点事项跨期时间线：从原刊 `follow-up`、`next` 板块逐条生成，保留原刊状态与真实原文入口，不推断未公开进展。
- 专题成果页：按真实公开动态自动归档深圳港生产、国际航运网络、绿色航运、运价市场、政策与供应链风险，空专题不展示。
- 微信分享卡片与期号海报：浏览器本机生成 1200×630 横版卡片和 1080×1440 竖版海报，二维码使用当前网站真实期号地址。
- 关于刊物、编辑方法、统计口径、公开边界与版权说明。
- 可选的逐期阅读统计：后台趋势、期号累计阅读人次，默认关闭且不要求读者登录。
- 后续期号档案、内容更新流程与合作交流说明。
- HashRouter 静态路由、SEO 描述和基础 PWA 支持。

## 技术栈

React 19、TypeScript、Vite、Tailwind CSS、React Router。二维码由本地打包的 `qrcode` 依赖生成，不请求第三方二维码接口。期号内容直接从 `contracts/content/issues.json` 读取，构建后全部是 HTML、CSS、JavaScript 和静态资源，**不需要 Node.js 生产服务器、PHP、MySQL 或环境密钥**。

## 本地运行

要求 Node.js 20.19+，建议 Node.js 22 LTS。

```bash
npm ci
npm run dev
```

开发地址为 `http://localhost:3000`。常用检查：

```bash
npm run check:content
npm run check
npm run lint
npm run build
npm run check:source
npm audit --omit=dev --audit-level=high
```

构建产物位于 `dist/`，可部署到 GitHub Pages 或任何静态网站托管服务。

## 目录结构

```text
contracts/content/issues.json  公开期号内容
contracts/journal-content.ts   内容类型
public/                        图标、PWA 和静态回退页
scripts/                       附件导入、内容校验与源码安全检查
updater/                       本机 DOCX／PDF 解析、核对页面与发布服务
启动期刊更新工具.bat            Windows 一键检查环境并启动本地工具
src/data/journal.ts            本地期号读取与列表统计
src/data/research.ts           跨期检索、动态索引与专题归档
src/data/timeline.ts           原刊重点事项时间线派生
src/lib/share.ts               本机二维码、微信卡片和海报生成
src/pages/                     首页、档案、全文、研究工具和关于页面
.github/workflows/             自动检查与 GitHub Pages 发布
docs/                          发布、内容维护与安全说明
.env.example                   可选部署子路径示例，不含秘密
```

## 内容更新（推荐：本地期刊更新工具）

Windows 用户直接双击项目根目录的 **`启动期刊更新工具.bat`**。首次运行会检查 Python、Node.js 并按已有清单安装依赖，随后自动打开 `http://127.0.0.1:8765/`。

在浏览器中拖入 DOCX 或文字型 PDF，即可进行：

1. 自动识别期号、公开板块、七列动态、数据表和跨页续行；
2. 编辑标题、摘要、slug、英文刊头、封面主题、统计窗口和发布日期；
3. 展开全文，人工核对动态数量、数据口径、公开边界和跨页内容；
4. 更新 `contracts/content/issues.json`，自动执行内容检查、TypeScript 检查和静态构建；
5. 打开本地成品预览，再由用户在 GitHub Desktop 中 Commit、Push。

工具只监听本机，原稿不会上传外部服务，也不会自动提交或发布。扫描版 PDF 必须先可靠 OCR。完整安装和逐步操作见 **[本地期刊更新工具详细说明](docs/LOCAL_UPDATER.md)**。

公开内容以 `contracts/content/issues.json` 为准。内容校验会检查期号 slug、板块和动态标识、必填字段、封面主题及内部编辑板块是否误公开。原始 DOCX／PDF 不要上传 GitHub。

`scripts/import_issues.py` 仅保留为当前三份原始附件的专用初始化脚本，不是后续期号的推荐更新方式，也不是公网上传后台。通用维护口径见 [内容维护说明](docs/CONTENT.md)。

## 可选：逐期阅读统计

项目支持 GoatCounter 访问统计。配置站点代码后，可按期号查看 `/issues/期号slug` 的访问趋势，并在首页、档案卡片和期号正文显示累计阅读人次；未配置时不加载统计脚本，也不发送统计数据。

阅读人次是访问口径，不等于实名去重人数，且可能受广告拦截、会话规则和公开计数缓存影响。启用步骤、公开计数开关和验收方法见 [逐期阅读统计说明](docs/ANALYTICS.md)。

## GitHub Pages 免费发布

项目已经包含 `.github/workflows/deploy-pages.yml`，会根据仓库名自动设置静态资源子路径并发布 `dist/`。操作步骤见 [GitHub Pages 发布说明](docs/GITHUB_PAGES.md)。

发布成功后，项目仓库地址通常为：

```text
https://你的GitHub用户名.github.io/仓库名/
```

以后推送到静态公开仓库的 `main` 分支即可自动更新。GitHub Free 的 Pages 使用公开仓库；现有全栈版继续保留在原私有仓库，不改为公开。GitHub Pages 只承担静态公开阅读；未来如确需登录、数据库和真实支付，再启用独立保存的全栈备用版本。

## 文档

- [逐期阅读统计说明](docs/ANALYTICS.md)
- [本地期刊更新工具详细说明](docs/LOCAL_UPDATER.md)
- [GitHub Pages 发布说明](docs/GITHUB_PAGES.md)
- [内容维护说明](docs/CONTENT.md)
- [安全检查说明](docs/SECURITY.md)

保存预览或推送源码不等于已经启用 GitHub Pages；需要按发布说明完成一次 Pages 设置并确认自动部署成功。
