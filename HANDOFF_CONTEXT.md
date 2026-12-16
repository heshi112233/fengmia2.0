# `fengmia2.0` 全量项目上下文交接手册（跨设备无缝续接版）

本文件沉淀了从 **0 到 1 拆解「小Lin说」前 100 张爆款封面**、搭建 **可复刻技能 `fengmia2.0`** 与 **「鹤诗的封面制作工坊」** 的全部上下文、架构决策、避坑铁律、接口地图及换设备恢复指南。换到任意新电脑时，只需把本文件随仓库/压缩包交给新的 AI 助手，即可 1 分钟接续开发与优化。

---

## 一、项目核心信息与链接

- **技能名称**：`fengmia2.0`
- **工作台名称**：**鹤诗的封面制作工坊**（左侧模板区标题：**商业金融类模板**）
- **GitHub 仓库**：https://github.com/heshi112233/fengmia2.0
- **公网在线工作台（GitHub Pages 自动部署）**：https://heshi112233.github.io/fengmia2.0/
- **主分支**：`main`（已配置 `.github/workflows/deploy-pages.yml`，每次 push 到 `main` 会自动编译 `studio/` 并发布至 GitHub Pages）

---

## 二、核心业务资产：对标博主「小Lin说」前 100 张封面拆解基准

- **对标账号**：`小Lin说`（抖音号 `lindsay.zou`，IP 属地北京，粉丝 `1459.5万`，累计获赞 `7150.7万`，作品总数 `560`）
- **采集样本**：最新前 `100` 条作品（已清洗沉淀于 `./data/xiaolin_top100.json`，含 `3` 条置顶、`6` 条共创、`1` 条图文笔记）
- **互动基线**：平均点赞 `20.61万`，中位数 `14.05万`，最高单条 `151.1万`（《王健林现在怎么样了?》）
- **12 套模板体系（`T01` ~ `T12`）**：
  - `T01` 宏观危机·暗金大片（12%）｜`T02` 巨头博弈·双人对决（9%）｜`T03` 资本风暴·群像牌桌（10%）
  - `T04` 金融暴雷·警示红黑（8%）｜`T05` 赛博科技·霓虹HUD（10%）｜`T06` 商业揭秘·悬疑暗影（8%）
  - `T07` 江湖吃瓜·豪放书法（5%）｜`T08` 财富消费·高明度蓝天（9%）｜`T09` 趣味热梗·暖黄波普（9%）
  - `T10` 品牌深扒·单色聚焦（6%）｜`T11` 实地探访·现场纪实（10%）｜`T12` 大咖对谈·专栏品牌卡（4%）
- **视觉四大铁律**：
  1. **三层文字结构**：`L0 英文微副标`（全大写宽字距）+ `L1 第1行引子` + `L2 第2行爆点核心大词（4~8字）` + `L3 追问/栏目胶囊`；
  2. **黄金双色公式**：纯白 `#FFFFFF` + 高饱和金黄 `#FFE135→#FFB800`（危机类用警示红、科技类用霓虹青）；
  3. **人物光影融合**：主角背光轮廓光（Rim Light）+ 底部柔和渐变融底，浅色衬衫提亮视觉重心；
  4. **四画幅双兼容安全区**：`3:4`（`1080×1440`）、`16:9`（`1920×1080`）、`4:3`（`1600×1200`，内置居中 16:9 安全带）、`9:16`（`1080×1920`）。

---

## 三、已落地的完整功能与核心架构决策（ADR）

### 1. 前端工作台（`studio/`，React 18 + TypeScript + Vite + Tailwind CSS + HTML5 Canvas）
- **12 套商业金融类模板 + 4 画幅实时渲染**：支持一键导出当前图（PNG/JPG）与 **一键全 4 画幅打包 ZIP**（`JSZip`）。
- **全要素画布独立交互（`CanvasStage.tsx` + `ElementInspector.tsx`）**：
  - `L0 英文微标`、`L1 第1行`、`L2 第2行`、`L3 胶囊标签`、`主人物`、`副人物/道具` 以及自由增删的 **胶囊/便签/数据卡片（`cards[]`）**，在画布上均支持独立点击选中、指针拖拽移动、四角手柄等比缩放、中轴磁吸（`<10px`）、方向键微调（`Shift+方向键` 20px）以及右侧独立调色/圆角/边框/旋转角度。
  - 交互选框钳制在画布可视区内（绝不遮挡顶部/底部按钮，且导出时强制隐藏不写入成品图片）。
- **双引擎出图 + 开放三方 API（`aiPromptBuilder.ts` + `RightPanel.tsx`）**：
  - 预置 OpenAI 兼容接口、Google Gemini 原生 REST API、火山方舟/即梦接口、自定义 HTTP Webhook 四种协议，推荐「AI 生成电影底图 + Canvas 精准中文排版」。
- **零硬编码动态硬件自适应引擎（`hardwareProfile.ts` + `backgroundRemoval.ts`）**：
  - 自动探测当前设备的 WebGPU 硬件适配器、WebGL 显卡名称（排除纯软件渲染器）、CPU 线程数与设备内存，自动选配 `GPU · fp16` / `CPU · fp16` / `CPU · quint8`；若 GPU 推理异常自动降级到 `CPU · quint8` 重试，绝不写死任何具体显卡型号。

### 2. 桌面 AI 三层接管架构（默认「桌面端 AI 云端算力为主 `cloud-first`」）
- **层 1 · 浏览器 JS 运行时**：挂载 `window.__HESHI_STUDIO_API__` 与 `postMessage` 通道 `HESHI_STUDIO_AGENT`。
- **层 2 · 本地 HTTP / SSE 接管网关（`studio/agent-bridge.mjs`，端口 `5189`）**：
  - 内置动态口令码 `HESHI-XXXX`（Header `X-Takeover-Code` 校验），支持 `POST /api/handshake`、 `GET /api/health`、`GET /api/state`、`POST /api/command`、`POST /api/export`；
  - 顶栏一键「复制接管口令」，粘贴给任意桌面大模型即可立即握手接管；
  - 默认策略为 `cloud-first`（桌面端 AI 云端算力为主）：云端大模型直接精炼文案与提示词（握手返回 `currentTemplatePrompt.aiBgPrompt`），并在云端生成电影底图（`target="ai-bg"`）、整图（`target="ai-full"`）或抠好透明人像（`target="subject-cutout"`），支持传 `localPath` 或 `remoteUrl`（由 5189 网关服务端代拉转 Base64 防浏览器 Canvas CORS 污染）。
- **层 3 · 标准 MCP 服务端（`studio/mcp-server.mjs`，纯 Node.js stdio JSON-RPC）**：
  - 提供 6 个标准工具：`heshi_get_studio_state`、`heshi_set_cover_content`、`heshi_adjust_element`、`heshi_manage_card`、`heshi_load_local_image`、`heshi_export_cover`。

---

## 四、已踩坑与避坑铁律（后续迭代切勿破坏）

1. **禁止引入阻塞外部 CDN 字体**：早期引入 `fonts.googleapis.com` 导致 19 个 `.woff2` 在本地浏览器阻塞挂起。必须继续使用 [index.html](studio/index.html) 与 [coverRenderer.ts](studio/src/utils/coverRenderer.ts) 中的纯本地离线中文字体栈（微软雅黑 / 苹方 / 黑体 / 行楷 / 宋体）。
2. **必须保持相对路径与优化排除配置**：[vite.config.ts](studio/vite.config.ts) 中的 `base: './'` 是 GitHub Pages 子路径 `/fengmia2.0/` 正常加载的必要条件；`optimizeDeps.exclude: ['@imgly/background-removal']` 是避免 Vite 预打包 ONNX/WASM 报错的关键配置。
3. **Windows 脚本防闪退与防抢跑**：[start-studio.bat](studio/start-studio.bat) 必须使用 `npm.cmd` / `npx.cmd`（避开 PowerShell 执行策略拦截 `.ps1`），并由 `vite --open` 在服务就绪后自动打开浏览器，不能先 `start` 网址再起服务。
4. **网关端口使用 `5189`**：本机 `5179` 端口可能被其他本地服务占用，接管网关统一默认使用 `5189`（可通过环境变量 `HESHI_BRIDGE_PORT` 覆盖）。
5. **严格遵守硬件零硬编码**：严禁在源码中写死诸如 `RTX 3060` 等特定型号，必须通过 `hardwareProfile.ts` 动态探测与匹配。
6. **包版本注意**：`@types/react` / `@types/react-dom` 保持 `^18.3.0`（`^18.3.12` 在 npm registry 不存在）。

---

## 五、仓库目录与核心接口地图

```text
fengmia2.0/
├── HANDOFF_CONTEXT.md                # 本全量上下文交接手册
├── README.md                         # 仓库概览与一键安装使用指南
├── SKILL.md                          # Antigravity 全局技能主指令 (fengmia2.0)
├── .github/workflows/deploy-pages.yml# GitHub Pages 自动构建发布工作流
├── data/xiaolin_top100.json          # 小Lin说前100条封面清洗数据集
├── references/
│   ├── top100-analysis.md            # 100张封面量化拆解报告
│   └── template-prompts.md           # 12套模板AI生图提示词配方库
└── studio/                           # 「鹤诗的封面制作工坊」源码
    ├── agent-bridge.mjs              # 本地 AI 接管 HTTP/SSE 网关 (5189)
    ├── mcp-server.mjs                # 标准 MCP stdio 服务端
    ├── start-studio.bat              # Windows 一键启动 (5189 + 5178)
    ├── vite.config.ts / package.json
    └── src/
        ├── App.tsx                   # 主状态、AI接管命令执行器、心跳同步
        ├── types/cover.ts            # 细粒度图层、自由卡片、AI指令类型
        ├── data/templates.ts         # 12套模板配置与色板
        ├── components/
        │   ├── TopBar.tsx            # 画幅切换、一键复制口令、接管状态、导出
        │   ├── LeftPanel.tsx         # 传图、硬件自适应条、标题、自由卡片、模板库
        │   ├── CanvasStage.tsx       # 全要素画布直接点击、拖拽、四角缩放、磁吸
        │   ├── RightPanel.tsx        # 全局精调 + AI大模型/三方API配置
        │   ├── ElementInspector.tsx  # 逐个小标题/卡片专属调节面板
        │   └── AgentTakeoverModal.tsx# 内置口令卡、云端/本地算力策略开关、日志
        └── utils/
            ├── coverRenderer.ts      # 四画幅高清Canvas渲染与包围盒计算
            ├── hardwareProfile.ts    # 显卡/WebGPU/CPU/内存动态探测与选配
            ├── backgroundRemoval.ts  # 硬件自适应抠图与GPU失败自动降级
            ├── agentTakeover.ts      # 动态口令与云端算力SOP提示词生成
            ├── aiPromptBuilder.ts    # AI Prompt与三方生图API调用器
            └── titleParser.ts        # 本地启发式标题拆行与模板推荐
```

---

## 六、换设备 3 步快速恢复

```powershell
# 1. 克隆仓库到本地技能目录（技能 + 工作台源码一步到位）
git clone https://github.com/heshi112233/fengmia2.0.git "$env:USERPROFILE\.gemini\config\skills\fengmia2.0"

# 2. 进入工作台目录安装依赖并启动（自动拉起 5189 网关 + 5178 工作台并打开浏览器）
cd "$env:USERPROFILE\.gemini\config\skills\fengmia2.0\studio"
.\start-studio.bat
```

---

## 七、后续可优先继续优化的 Roadmap（供下一阶段参考）

1. **撤销 / 重做历史栈（`Ctrl+Z` / `Ctrl+Y`）**：记录 `CoverState` 快照，画布拖歪或误操作可瞬间回退。
2. **项目工程保存与恢复（`.heshi.json`）**：支持导出/导入包含文字、排版、卡片和图片的完整可再编辑工程文件，或 `localStorage` 自动草稿保存。
3. **本地自定义字体上传**：支持用户拖入本地 `.ttf` / `.otf` / `.woff2` 商业授权字体（通过 `FontFace` API 注入 Canvas），进一步还原高级字库效果。
4. **高级图层细节**：文字描边外发光、背景局部模糊/径向色温调节、双人物快速一键互换与人物一键镜像翻转（`flipX`）。

---

## 八、给新设备 AI 助手的「开箱续接提示词」（直接复制发送）

> 你好！这是我之前的项目 **`fengmia2.0`（「鹤诗的封面制作工坊」+ 小Lin说前100张封面技能）**。请先完整阅读仓库根目录的 `HANDOFF_CONTEXT.md` 和 `SKILL.md`，以及 `studio/src/` 目录下的核心文件。
>
> 请特别遵守以下既定原则：
> 1. 全程使用简体中文沟通与编写代码；
> 2. 保持纯本地离线字体栈，绝不引入外部 Google Fonts 等阻塞链接；
> 3. 硬件/显卡加速必须保持动态自适应，绝不写死任何具体显卡型号；
> 4. 桌面 AI 接管保持 `cloud-first`（云端算力为主）与 `5189` 端口口令校验机制；
> 5. 修改 `studio/` 后同步更新 GitHub `main` 分支以便自动发布到 GitHub Pages。
>
> 阅读完成后，请向我汇报你已掌握当前架构，我们准备继续优化下一批功能！
