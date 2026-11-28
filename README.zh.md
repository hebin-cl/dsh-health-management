# 健康管理 · DeepSeek Harness 插件

本地家庭健康记录插件，内置代谢与薄肌两个管理目标。

[![DSH plugin](https://img.shields.io/badge/DSH-plugin-0B0D12?style=flat-square)](https://github.com/topics/dsh-plugin)
[![license](https://img.shields.io/badge/license-MIT-D7FF3F?style=flat-square)](LICENSE)
[![dsh](https://img.shields.io/badge/dsh-%3E%3D0.2.2--rc.1-0B0D12?style=flat-square)](package.json)
[![release v1.5.0](https://img.shields.io/badge/release-v1.5.0-D7FF3F?style=flat-square)](https://github.com/hebin-cl/dsh-health-management/releases)
[![npm](https://img.shields.io/npm/v/dsh-health-management?style=flat-square&color=D7FF3F)](https://www.npmjs.com/package/dsh-health-management)

<p align="center"><img src="https://raw.githubusercontent.com/hebin-cl/dsh-health-management/main/assets/readme-cover.png" alt="健康管理插件封面" width="100%"></p>

记录最多 8 位家庭成员的血压、血糖、血脂、尿酸、体重、腰围、体脂、睡眠、训练等指标。插件内置两个管理目标：**代谢管理**（腰围、血压、空腹血糖、甘油三酯、HDL-C、BMI 等核心指标，按参考区间与目标差距展示）和**薄肌账户**（大练 / 大餐 / 大睡 / 大水四个行为账户，12 周一个赛季）。所有数据只保存在本机，只做记录与描述性统计，不提供诊断、治疗或用药建议。

## 30 秒安装

```sh
# npm
dsh plugin --profile <your-profile> add dsh-health-management
# GitHub 源码
dsh plugin --profile <your-profile> add github:hebin-cl/dsh-health-management
# Release tarball
dsh plugin --profile <your-profile> add https://github.com/hebin-cl/dsh-health-management/releases/latest/download/dsh-health-management.tgz
```

需要 DeepSeek Harness `>=0.2.2-rc.1 <0.3.0` 与 Node 22+；安装后刷新 Web UI。

<p align="center"><img src="https://raw.githubusercontent.com/hebin-cl/dsh-health-management/main/assets/screenshots/01-overview.png" width="360"></p>

薄肌账户概览：四个行为账户、本周对账单与体成分对账单。

> 仅做记录与描述性统计；不提供诊断、治疗、用药、训练计划、食谱或补剂建议；参考区间为人群参考值，不等于个人目标值。

## 1.6.3 更新

- **品牌标记回到文字**：卡片右下角的 logo 贴片与面板顶栏的 logo 已回滚，结算卡恢复「杭州自衍智能科技有限公司」文字角标，顶栏只保留文字标题。卡片继续是纯自包含 SVG（不内嵌二进制），`/api/dsh-health/logo` 路由一并移除。

## 1.6.1 更新

- **只加一句话建议**：今日饮食卡片保留原有的热量 / 蛋白 / 餐数，只多一行——早/午/晚餐缺哪一餐就先提示补录；三餐齐全就给一句基于膳食指南的提示。没有分数、没有清单。
- **分组由拍照识别，不用你填**：餐食照片估算会同时标注这一餐包含《中国居民膳食指南（2022）》的哪几组；标注显示在你本来就确认的估算区块里，点保存才随记录写入。手填分组已移除。
- **什么都没识别到也给建议**：没拍照、或识别不到组时，那一行就是一句公开参考提示（如蔬菜 300–500 g、奶 300–500 g），依然不含食谱、补剂或热量目标。
- **面板与工具同一实现**：`health_diet_review` 返回同一句话与结构化覆盖计数，逻辑只在 `lib/diet.js` 一处。

## 1.5.1 更新

- **直接分享（服务端生成分享链接）**：结算面板新增「直接分享」。点击后由 Host 用**同一张已按隐私选项过滤的卡片**生成分享链接与卡片文案，再按当前环境选择真正的分享面：微信内由 Host 完成 `wx.config` 签名后走公众号 JS-SDK 分享卡片；其他环境走 `navigator.share`；都没有时才复制文案。不发朋友圈、不写相册，也不声称「已发送给好友」——微信没有服务端代替用户发消息的接口。
- **凭据缺失时诚实降级**：没有公众号凭据时为 `sandbox` 模式，绝不产出签名，面板会明说并降级。凭据来自 `DSH_HEALTH_WECHAT_APPID` / `DSH_HEALTH_WECHAT_SECRET`（或本机 `wechat-share.json`），AppSecret 不会回传浏览器，`access_token` / `jsapi_ticket` 缓存到过期。
- **保留原有导出**：下载 PNG、SVG 降级、复制文案与系统**文件**分享全部保留；直接分享只是新增链接卡片路径。

## 1.5.0 更新

- **日报 / 周报 / 赛季结算图片**：复用现有四账户、近 7 天对账与 12 周赛季 / 复查周期数据，本地生成统一深色荧光绿风格的 SVG，并在浏览器内导出 PNG。每张图片右下角带低对比度「杭州自衍智能科技有限公司」角标。

- **核心体成分趋势**：薄肌赛季结算默认展示体脂率、BMI、体重、骨骼肌量与腰围的基线和最新值，并用独立的小型趋势线显示周期内变化；橙色为基线、绿色为最新，只观察、不计分，可关闭。
- **两套竖版母版**：3:4（1080×1440）与 9:16（1080×1920）分别排版；未结束赛季只显示预览 / 记录回顾，不声称已经完结。
- **隐私默认最少**：真实姓名永不进入图片或文案；昵称、今日行为数值和敏感指标分别控制。薄肌赛季结算默认展示体脂率、BMI 等基线与最新值，便于说明周期变化，也可在预览前关闭；图片与复制文案使用同一组选项。
- **分享能力**：支持预览、重新生成、下载 PNG、SVG 降级、复制文案、浏览器支持时的系统文件分享，以及由 Host 生成分享链接的「直接分享」。微信 / 抖音的朋友圈与发布仍为保存后由用户手动确认，不自动发布，也不把下载当作写入手机相册。
- **分享入口**：顶部「分享」、周报弹窗「生成分享图片」与原有赛季分享入口均进入同一面板。

## 1.4.1 更新

- **快捷卡片重点指标**：单击「小肌霸」直接看当前成员最近的重点指标，不必进入面板。薄肌成员：体重 / 体脂率 / 骨骼肌量 / 腰围；代谢成员：近 7 天血压均值 + 空腹血糖 / 腰围 / 甘油三酯 / HDL-C。只展示最近值与参考区间，不是诊断。
- **按目标提醒**：薄肌目标在水和大练之间轮换提醒；代谢目标按测 / 吃 / 动 / 睡提醒。提醒只使用记录计数、目标代码和最近饮水/训练时间，不读取具体指标值。
- **薄肌账户与菜单整理**：账户统一为大练 / 大餐 / 大睡 / 大水；移除一级「饮食」Tab，点击「大餐」打开饮食管理（今日/近 7 天汇总、餐次、记一餐）。
- **默认形象**：默认名称「小肌霸」，默认使用上传的人像，插件图标也使用同一人像；名称和形象仍可自定义。
- **报告 AI 解读**：在「档案 → 资料」上传 PNG / JPEG / WebP 或 `.txt` 报告后，点「AI 解读」并选择支持图片的模型。结果只解释报告自身的数值与参考区间，标注本次使用的 provider/model，并固定展示「不是诊断、请以医生实际诊断为准」的免责声明。处方直接拒绝；PDF 提示先截图/拍照；解读不会写入测量记录或疾病标签。解读模型与热量估算模型分开保存。
- **体成分对账单**：增加录入快捷按钮、列头、读取时派生 BMI，单次记录不再显示假的 0 变化。

## 1.4.0 更新

- **健康浮标「小肌霸」**：Web 面板上可拖动的健康浮标，配有独立的 DSH 设置页——名称、内置形象或上传图片、显示/隐藏、大小、保存位置、提醒间隔、免打扰时段、气泡时长与桌面通知。它只读取聚合计数（今日记录数、进行中的目标），不对任何数值做评价；设置存于 `float.json`，同一台机器上的所有 DSH Web 窗口共享。
- **饮食照片**：记录早餐/午餐/晚餐/加餐并附照片；可由支持图片的模型给出 kcal、蛋白质与菜品建议，**用户确认前不会写入**；估算路由可选自动或固定某个 provider/model。
- **代谢管理重设计（代谢对账簿）**：行为账户（测/吃/动/睡）按笔数计入，指标对账单只做观察（腰围、血压、空腹血糖、TG、HDL-C 等），12 周复盘周期、周对账与可复制的就诊摘要；指标不做诊断式评分。
- 成员新增身高（体重+身高可推导 BMI）与 `unknown` 风险等级。

**1.3.2 回顾**

- 记录中带有当前版本不认识的指标代码时按代码展示，不再整页失败；旧 kind 照片保留在存储中、从照片墙隐藏。
- 数据与存储格式均无变化。

**1.3.1 回顾**

- 面板路由先经宿主自带的请求闸门（Host/Origin 校验 + 浏览器登录）再响应；被拒绝的请求返回宿主同款 401/403，且不返回数据。

**1.3.0 回顾**

- 主 Tab 收敛为 **概览 / 赛季 / 档案 / 发现**。
- **赛季**独立成版块：赛季 Hero、W4/W8/W12、周对账、分享卡、小队入口。
- **档案**统一承载趋势、照片与病历资料。
- **发现**接入杭州余杭区场馆试点（10 个场馆）；另有本地小队 MVP（邀请制，只在本机）。

小队与场馆为 MVP/试点能力，在界面中有标注。

## 功能

- **家庭成员**：最多 8 位；参考区间分性别，LDL-C 可按风险分层；可填身高用于推导 BMI。
- **默认「我」**：打开即展示「我」；只有用户主动添加成员后，才出现其他成员。
- **指标**：血压、心率、空腹/餐后血糖、糖化血红蛋白、血脂、尿酸、体重、BMI、腰围、体脂率、骨骼肌量、蛋白质、热量（kcal）、饮水、睡眠、力量训练时长。
- **管理目标**：`metabolic`（代谢综合征管理，含 12 周复盘与可复制就诊摘要）与 `lean_muscle`（薄肌管理）。
- **薄肌账户**：大练/大餐/大睡/大水四账户；每日存入；7×4 周对账；W4/W8/W12 检查点；赛季结算；开启新赛季不删历史。
- **体成分对账单**：体脂/体重/骨骼肌/腰围显示参考区间与赛季基线 delta，**不计分、不排名、不评分**。
- **照片**：每日一拍、照片墙、两张对比、赛季对比；只存本机。
- **饮食**：早餐/午餐/晚餐/加餐记录，可附照片与模型估算的 kcal/蛋白质；确认前不落库。
- **健康浮标「小肌霸」**：可拖动，名称/形象/大小/位置/提醒间隔/免打扰/通知均可在设置中调整。
- **健康档案**：病历、处方、检验报告、影像等；疾病标签与管理目标语义分离。
- **结算分享**：日报 / 周报 / 赛季或复查周期支持 3:4 与 9:16 竖版图片预览、PNG 下载、SVG 降级、文案复制和可用的系统文件分享；真实姓名与敏感指标默认不进入图片。
- **Agent 工具**：`health_record`、`health_query`、`health_stats`、`health_goal_*`、`health_goal_review`、`health_goal_start_season`、`health_condition_*`、`health_document_*`、`health_member_*`、`health_metrics`、`health_diagnose`。
- **深色仪表盘**：hero 与下方内容统一为石墨/荧光绿视觉；代谢视图保持克制。

## 安装

需要 **DeepSeek Harness `>=0.2.2-rc.1 <0.3.0`** 与 Node.js 22+。安装命令在页首；安装后刷新 Web UI，若宿主提示需要重启，按提示重启。

### 在 DSH 插件市场里找到它

插件已收录在精选目录 [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) 的 **tools** 分类下——在 **dshmarket / 发现（Discover）** 里搜索 `dsh-health-management` 或 `health management` 即可。

如果宿主访问不到该目录，也可以把本仓库自带的 format-1 索引加到 **Plugins → 发现 → 索引源（Index sources）**：

```text
https://raw.githubusercontent.com/hebin-cl/dsh-health-management/main/index.json
```

`index.json` 目前钉在 v1.3.0 的发布提交上；打新 tag 后用 `node scripts/build-market-index.mjs --owner hebin-cl --source git` 重新生成。

## 快速开始

1. 在侧边栏打开「健康管理」。
2. 添加成员（或使用内置的「我」）。
3. 设定目标：代谢综合征管理 / 薄肌管理。
4. 薄肌：用「今日存入」记练/吃/睡/水，用「每日一拍」留证据，用「本周对账单」看 7×4 格；到「赛季」看 W4/W8/W12、分享卡和小队。
5. 用「档案」看趋势/照片/病历资料；用「发现」看余杭区场馆与后续服务。
6. 顶栏「目标」用于激活/暂停目标与个人目标值；薄肌概览不重复展示目标卡。

## 数据与隐私

- 数据默认存放在工作目录下的 `.dsh-health/`（或配置的 `dataDir`）：`members.json`、`records.json`、`conditions.json`、`documents.json`、`goals.json`、`photos.json` 与 `photos/<memberId>/`。
- 照片由同源路由读取，校验 JPEG/PNG/WebP，不上传云端；删除照片会同时删除文件与元数据。
- 无统计、无遥测、无外部网络请求；面板只访问本机同源 Host 接口。
- 本地小队 MVP 写入同目录 `community.json`，不离开本机；邀请码复制使用本机 Windows 剪贴板桥接。
- 场馆为杭州余杭区试点，来自公开来源（来源日期见卡片），不是实时订场 API。
- 备份 `.dsh-health/` 即可保存数据；删除成员会级联删除其记录、目标、照片与档案。

## 安全边界

- 不诊断、不推断疾病、不调药/停药/改剂量、不给治疗方案。
- 薄肌目标只做行为、参考区间与趋势的记录和展示；不生成个性化训练计划、动作/组数、食谱或补剂建议，不承诺效果。
- 体成分只观察：不评分、不排名、不身体羞辱、不与他人比较。
- 管理目标表示意愿，不是诊断；疾病标签是独立事实，绝不从数值自动推断。
- 孕期、进食障碍、合并疾病等特殊人群请咨询医生或注册营养师。

## 开发

无构建步骤。Host 侧为 ESM（`index.js` + `lib/`），Web 侧为浏览器模块 `client.js`，通过 DSH module loader 加载。

```sh
npm test          # node test/smoke.mjs
npm run check     # 所有源文件 node --check + smoke
```

smoke 使用临时目录，不触碰真实 `.dsh-health/` 数据。

## 上架到 DSH 插件市场

- 已向精选目录 [`awesome-dsh-plugin`](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) 提交 PR
  [#15394](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/15394)，
  条目文件为 [`market/hebin-cl__dsh-health-management.yml`](market/hebin-cl__dsh-health-management.yml)，
  PR 描述见 [`market/PR-BODY.md`](market/PR-BODY.md)；合并后可在 **dshmarket / Discover** 搜索并一键安装。
- 收录要求：仓库声明 `dsh.bundle`、带 `dsh-plugin` topic、创建满 1 天；一个 PR 最多 3 条；描述必须与代码一致；
  `icon:` 只能是 GitHub 托管位图，`tarball:` 用不带版本号的文件名；截图由本仓库的
  [`screenshots.json`](screenshots.json) 声明。npm 可选，本次未发布。
- 原生 Discover 索引：仓库已包含 `index.json`（指向 `v1.3.0` 标签提交），在 **Plugins → Discover → Index sources**
  添加 `https://raw.githubusercontent.com/hebin-cl/dsh-health-management/main/index.json` 即可；重写历史或发新 tag 后运行
  `node scripts/build-market-index.mjs --owner hebin-cl --source git` 重新生成。

## 许可

源代码采用 MIT。主视觉图片与截图中可能包含第三方或用户提供的素材，再分发/商用前请阅读 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
