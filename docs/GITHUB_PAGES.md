# GitHub Pages 免费发布说明

## 1. 采用“两个仓库”的安全结构

- **现有 `Ganghang-journal` 私有仓库**：继续保存全栈备用版本，不要删除，也不要改成公开。
- **新建 `ganghang-journal-public` 公开仓库**：只放当前静态公开阅读版，用于 GitHub Pages 免费发布。

GitHub 官方规则：GitHub Free 可以从**公开仓库**使用 Pages；从私有仓库使用 Pages 需要 GitHub Pro、Team 或 Enterprise。这里选择公开静态仓库，因此无需为该功能付费。官方说明：<https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages>

> 公开仓库中的源码和提交历史都可被访问者看到。当前静态包只应包含允许公开的期刊内容和代码，不应包含原始内部附件、环境密钥、用户数据或全栈数据库备份。

## 2. 用 GitHub Desktop 创建静态公开仓库

1. 打开 GitHub Desktop，选择 **File → New repository**。
2. Name 填写 `ganghang-journal-public`。
3. Local path 可保持 `C:\Users\1\Documents\GitHub`。
4. Description 可填写“《港航半月刊》静态公开阅读版”。
5. 不勾选 **Initialize this repository with a README**；Git ignore 和 License 保持 None。
6. 创建后点击 **Repository → Show in Explorer**。
7. 解压静态源码包，将其中全部文件和文件夹复制到新建的本地仓库根目录，确保 `package.json`、`src`、`contracts` 等直接位于根目录。
8. 回到 GitHub Desktop，检查变更文件，不应出现 `.env`、用户数据、数据库备份、`node_modules` 或 `dist`。
9. Summary 填写“静态公开阅读版首版”，点击 **Commit to main**。
10. 点击 **Publish repository**。
11. **不要勾选 Keep this code private**，因为免费 Pages 需要公开仓库；确认静态内容可以公开后再点击 Publish。

现有全栈私有仓库和本地目录不需要替换或删除。

## 3. 启用 Pages

在新建的 `ganghang-journal-public` 仓库网页中：

1. 打开 **Settings → Pages**。
2. 在 **Build and deployment / Source** 中选择 **GitHub Actions**，不要选择“Deploy from a branch”。
3. 保存后打开 **Actions** 页面。
4. 找到 **Deploy public journal to GitHub Pages** 工作流。
5. 等待构建和部署两个任务都成功；必要时可点击 **Run workflow** 手动运行。

成功后地址为：

```text
https://你的GitHub用户名.github.io/ganghang-journal-public/
```

项目使用 HashRouter，发布工作流会按仓库名自动设置资源子路径，不需要购买云服务器、MySQL 或付费 SSL。

## 4. 验证发布结果

至少检查：

- 首页能显示三期封面，不是空白页。
- 三期全文、42 条动态和目录锚点均可打开。
- 动态搜索、地域筛选和展开／收起有效。
- 全站跨期检索能返回真实内容，结果可跳转到对应期号和动态锚点。
- 时间线节点均来自原刊跟踪板块，专题页不显示空专题。
- 分享卡片和海报可在浏览器生成、下载，二维码指向当前公开网站的对应期号地址。
- 手机封面、数据表和四项研究工具没有横向溢出。
- 桌面导航包含首页、期刊档案、跨期检索、事项时间线、专题成果和关于刊物；移动导航另含在线试读、分享素材与内容更新。
- 页面没有登录、读者中心、付款、订阅意向或阅读权益入口。
- 浏览器控制台无错误，静态资源没有 404。
- 刷新 `#/issues/2026-12-early` 等 HashRouter 地址仍可阅读。

## 5. 后续更新

每次新期号发布：

1. 双击 `启动期刊更新工具.bat`，拖入 DOCX 或文字型 PDF。
2. 核对并编辑期号信息，展开全文检查动态、表格、公开边界和跨页续行。
3. 点击“检查并更新本地网站”，由工具更新 `contracts/content/issues.json` 并执行内容检查、TypeScript 检查和静态构建。
4. 打开本地成品预览，核对封面、目录、全文、搜索、筛选、时间线、专题和分享素材。
5. 用 GitHub Desktop 在静态公开仓库填写 Summary，人工 Commit 并 Push。
6. 等 Actions 显示成功后，再检查公开网址。

逐步安装与操作见 [本地期刊更新工具详细说明](LOCAL_UPDATER.md)。公开仓库只接收最终审核后的公开 JSON 和工具源码，不上传原始附件或内部编辑稿。

## 6. 回滚

如果新发布内容有误：

- 在 GitHub Desktop 的 History 中找到上一个正常提交；
- 创建修复提交或按正常代码审核流程回退；
- 推送后让 Pages 重新部署；
- 不要通过删除全栈私有仓库或公开历史敏感文件来处理普通排版问题。
