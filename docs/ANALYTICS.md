# 每一期阅读统计：启用与使用说明

当前静态公开版支持可选的 GoatCounter 阅读统计。配置后，读者打开期号正文时按期号记录访问，你可以：

- 在 GoatCounter 后台查看每一期的访问趋势、来源页面和总体访问情况；
- 在网站首页、期刊档案卡片和期号正文页查看该期累计阅读人次；
- 继续保持 GitHub Pages 静态公开阅读，不购买云服务器、不启用 MySQL、不要求读者登录。

统计功能默认关闭。未填写站点代码时，不加载统计脚本、不发送访问数据，也不显示阅读统计区域。

## 一、先理解“阅读人次”不是“实际人数”

本功能采用“访问／visit”口径：

- 同一读者在一次会话中刷新页面，或离开后很快返回同一期，通常不会反复增加访问数；
- 同一读者更换设备、浏览器、网络，或隔一段时间再次访问，可能再次计入；
- 禁用 JavaScript、广告拦截、隐私浏览器、网络异常和统计服务不可用，都可能导致部分访问未被记录；
- 不把每一次展开动态、点击目录或页面内锚点跳转重复计算为新一次期号访问。

因此，“阅读人次”适合比较各期阅读热度和观察趋势，不能当作实名去重人数、发行证明或审计数据。网站不会把尚无数据或请求失败显示为“0 人阅读”。

## 二、注册并创建统计站点

1. 打开 <https://www.goatcounter.com/>。
2. 选择 `Sign up`，按页面要求注册。统计服务需要站长的邮箱用于账号登录和通知；读者不需要提交邮箱。
3. 创建一个站点代码，例如 `ganghang-journal`。创建后地址类似：

   ```text
   https://ganghang-journal.goatcounter.com/
   ```

4. 这里的 `ganghang-journal` 就是要填写的站点代码，不要填写整个网址，也不要填写斜杠。
5. 打开该站点的 `Settings`，找到并启用 **Allow adding visitor counts on your website**。该开关默认关闭，不启用时网站无法读取各期公开计数。
6. 保持 `Settings → Data collection → Sessions` 的会话统计开启，避免同一次阅读中的刷新反复增加访问数。

GoatCounter.com 当前提供合理公共使用量下的免费托管服务。它属于第三方统计服务，网站可访问性依赖其服务和读者网络；以后如有自有服务器，也可以迁移为自托管。

## 三、在 GitHub 仓库填写站点代码

站点代码会出现在公开网页的统计请求中，**不是密码，也不是 API 密钥**，因此使用 GitHub 的公开构建变量即可。

1. 打开 `ganghang-journal-public` 仓库网页。
2. 进入 `Settings → Secrets and variables → Actions`。
3. 选择 **Variables** 标签，不要误放到 Secrets。
4. 点击 **New repository variable**。
5. 填写：

   ```text
   Name:  VITE_GOATCOUNTER_CODE
   Value: 你的 GoatCounter 站点代码
   ```

   例如站点地址为 `https://ganghang-journal.goatcounter.com/`，Value 只填：

   ```text
   ganghang-journal
   ```

6. 保存变量。

不要将 GoatCounter 后台密码、登录 cookie、API token 写入变量、源码或 `.env.example`。本功能读取公开计数不需要 API token。

## 四、让配置进入公开网站

新变量只会在下一次构建时生效。任选一种方式：

### 方式 A：随新期号一起发布

1. 用本地期刊更新工具完成新期号更新。
2. 在 GitHub Desktop 中填写 Summary、Commit、Push。
3. GitHub Actions 构建时自动读取变量。

### 方式 B：不新增期号，立即重新部署

1. 打开仓库 `Actions`。
2. 选择 **Deploy public journal to GitHub Pages**。
3. 点击 **Run workflow**，选择 `main` 后运行。
4. 等待 build 和 deploy 均成功。

如果网站源码尚未包含本次统计功能，应先把新版源码提交并推送，再运行工作流。

## 五、正式验收

1. 打开公开网站，进入任意一期，例如：

   ```text
   #/issues/2026-12-early
   ```

2. 等待约 10 秒，再打开你的 `站点代码.goatcounter.com` 后台。
3. 在页面统计中查找：

   ```text
   /issues/2026-12-early
   ```

4. 另外两期分别对应：

   ```text
   /issues/2026-11-early
   /issues/2026-11-late
   ```

5. 返回公开网站，期号正文应显示“人次阅读”；首页和期刊档案卡片也会显示对应计数。
6. 新访问在后台通常很快出现，但公开计数接口可能缓存最长约 4 小时，因此网页数字不一定立即增加，这不代表统计失败。
7. 某期从未产生数据时显示“暂无阅读统计”；统计接口被拦截或暂时不可用时显示“阅读统计暂不可用”，均不伪造为 0。

## 六、避免自己的测试访问影响数据

可采用以下方式：

- 在 GoatCounter 的 `Settings → Tracking` 中配置需要忽略的 IP；
- 按 GoatCounter 官方提供的 `#toggle-goatcounter` 方法，让自己的浏览器停止发送统计；
- 测试时保留正常的浏览行为，但不要把阅读人次当成精确人数反复刷新验证。

本地 `localhost`、`127.0.0.1` 和本地期刊更新工具预览默认不发送访问统计。统计功能只在生产构建且配置有效站点代码时启用。

## 七、隐私与公开边界

启用后，读者浏览器会向 GoatCounter 统计端点发起请求。统计服务用于形成汇总报表的信息包括页面路径、来源页面、大致地域、浏览器、系统、语言和屏幕宽度等。GoatCounter 默认以聚合形式保存统计，并会在内存中短期处理 IP 与 User-Agent 以识别会话；这不是实名读者系统。

本站仍不设置读者账号，不收集姓名、邮箱、单位等订阅信息。关于刊物页面已公开说明访问统计的存在和口径。若你的单位另有公开审核、统计服务或跨境数据要求，应先按相应制度评估后再启用。

## 八、如何关闭

1. 在 GitHub 仓库 `Settings → Secrets and variables → Actions → Variables` 中删除 `VITE_GOATCOUNTER_CODE`，或将其值清空。
2. 重新运行 Pages 工作流。
3. 新构建完成后，网站不再加载统计脚本、不再发送新访问，也不再显示阅读人次。
4. 已经存在的历史统计数据仍保留在 GoatCounter 后台，可在该服务中导出或按其账号设置删除。

关闭统计不需要删除期刊内容，也不需要启用全栈备用版。
