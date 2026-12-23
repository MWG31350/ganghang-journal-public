# 港航半月刊 · 静态公开阅读版

《港航半月刊》公开成果展示网站。当前主产品用于展示阶段性港航信息整理与研究成果，提供三期完整公开全文、独立主题封面、完整目录、动态检索和统计口径说明。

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
- 关于刊物、编辑方法、统计口径、公开边界与版权说明。
- 后续期号档案、内容更新流程与合作交流说明。
- HashRouter 静态路由、SEO 描述和基础 PWA 支持。

## 技术栈

React 19、TypeScript、Vite、Tailwind CSS、React Router。期号内容直接从 `contracts/content/issues.json` 读取，构建后全部是 HTML、CSS、JavaScript 和静态资源，**不需要 Node.js 生产服务器、PHP、MySQL 或环境密钥**。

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
src/data/journal.ts            本地期号读取与列表统计
src/pages/                     首页、档案、全文、更新和关于页面
.github/workflows/             自动检查与 GitHub Pages 发布
docs/                          发布、内容维护与安全说明
.env.example                   可选部署子路径示例，不含秘密
```

## 内容更新

公开内容以 `contracts/content/issues.json` 为准。新增期号后执行：

```bash
npm run check:content
npm run check
npm run build
```

内容校验会检查期号 slug、板块和动态标识、必填字段、封面主题及内部编辑板块是否误公开。原始 DOCX／PDF 放在已被 Git 忽略的 `imports/`，不要上传 GitHub。

`scripts/import_issues.py` 是当前三份原始附件的专用导入脚本，不是网站自助上传后台。可选依赖：

```bash
python3 -m pip install -r scripts/requirements.txt
python3 scripts/import_issues.py
```

脚本会覆盖 `contracts/content/issues.json`，后续新期号若结构变化，需要调整脚本或人工核对 JSON。详细流程见 [内容维护说明](docs/CONTENT.md)。

## GitHub Pages 免费发布

项目已经包含 `.github/workflows/deploy-pages.yml`，会根据仓库名自动设置静态资源子路径并发布 `dist/`。操作步骤见 [GitHub Pages 发布说明](docs/GITHUB_PAGES.md)。

发布成功后，项目仓库地址通常为：

```text
https://你的GitHub用户名.github.io/仓库名/
```

以后推送到静态公开仓库的 `main` 分支即可自动更新。GitHub Free 的 Pages 使用公开仓库；现有全栈版继续保留在原私有仓库，不改为公开。GitHub Pages 只承担静态公开阅读；未来如确需登录、数据库和真实支付，再启用独立保存的全栈备用版本。

## 文档

- [GitHub Pages 发布说明](docs/GITHUB_PAGES.md)
- [内容维护说明](docs/CONTENT.md)
- [安全检查说明](docs/SECURITY.md)

保存预览或推送源码不等于已经启用 GitHub Pages；需要按发布说明完成一次 Pages 设置并确认自动部署成功。
