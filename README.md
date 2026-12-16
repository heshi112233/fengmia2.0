# fengmia2.0 · 短视频封面复刻技能与「鹤诗的封面制作工坊」

基于抖音博主「小Lin说」（`lindsay.zou`，1459.5 万粉丝）主页前 **100 张**爆款短视频封面视觉基因拆解打造的 **Agent Skill + 本地双引擎「鹤诗的封面制作工坊」**一体化开源仓库。

只要放入 **人物照片 + 短视频封面标题**，即可一键生成 **`3:4` 竖屏、`16:9` 横屏、`4:3` 横屏（含 B 站 16:9 居中安全带）与 `9:16` 全屏** 四种规格的高清封面。

> **在线工作台公网访问（GitHub Pages）**：https://heshi112233.github.io/fengmia2.0/

---

## 核心特性

1. **12 套细分商业/财经/科技/热梗模板（T01~T12）**
   - 涵盖宏观危机、双人对决、群像牌桌、红黑暴雷、赛博 HUD、悬疑揭秘、豪放书法、高明度蓝天、暖黄波普、品牌单色、现场纪实与专栏对谈。
2. **每个小标题、胶囊与卡片皆可独立交互调节**
   - `L0 英文微标`、`L1 第1行`、`L2 第2行`、`L3 胶囊标签`、`主/副人物` 以及手动添加的 **胶囊/便签/数据卡片**，均支持画布直接点击选中、拖动位置、四角缩放、方向键微调及单独调色/圆角/旋转角度。
3. **桌面 AI 一键口令接管（默认云端算力为主 `cloud-first`）**
   - 内置 **「一键复制接管口令」**（含动态口令码 `HESHI-XXXX` 与云端算力 SOP），接管后优先使用桌面端 AI 云端大模型精炼文案、云端生图/人像抠图并支持 `ai-bg` / `ai-full` / `subject-cutout` 与 `remoteUrl` 服务端防跨域注入，工坊专注零乱码落版与四画幅导出；
   - 底层整合浏览器 JS API（`window.__HESHI_STUDIO_API__`）、带口令校验的本地 HTTP 接管网关（`studio/agent-bridge.mjs`，端口 `5189`）及标准 MCP 服务端（`studio/mcp-server.mjs`）。
4. **四画幅实时自适应与打包导出**
   - 原生支持 `3:4`（`1080×1440`）、`16:9`（`1920×1080`）、`4:3`（`1600×1200`）、`9:16`（`1080×1920`），并支持一键渲染全部 4 种画幅打包为 `.zip`。

---

## 仓库目录结构

```text
fengmia2.0/
├── SKILL.md                          # Agent 主技能指令（12 模板路由与四画幅规范）
├── references/
│   ├── top100-analysis.md            # 「小Lin说」前 100 张封面定量与定性视觉拆解报告
│   └── template-prompts.md           # 12 套模板 AI 电影背景/整图生图提示词配方库
├── data/
│   └── xiaolin_top100.json           # 前 100 条作品清洗数据集（标题/点赞/模板分布）
├── studio/                           # 「鹤诗的封面制作工坊」源码 (Vite + React + TS)
│   ├── src/
│   ├── start-studio.bat              # Windows 一键启动脚本
│   └── package.json
└── README.md
```

---

## 如何在 Antigravity 中安装复用

将本仓库直接克隆到全局技能目录 `~/.gemini/config/skills/fengmia2.0/`：

```powershell
# Windows PowerShell
git clone https://github.com/heshi112233/fengmia2.0.git "$env:USERPROFILE\.gemini\config\skills\fengmia2.0"
```

```bash
# macOS / Linux
git clone https://github.com/heshi112233/fengmia2.0.git ~/.gemini/config/skills/fengmia2.0
```

安装后在任意对话中直接发送类似指令即可自动激活 `fengmia2.0` 技能：

> “用 **fengmia2.0** 技能，用我这张照片和标题‘英伟达暴跌背后到底怎么回事’，帮我生成 3:4 和 16:9 的短视频封面。”

---

## 如何启动「鹤诗的封面制作工坊」

进入仓库内的 `studio/` 目录：

- **Windows 一键启动**：直接双击 `studio/start-studio.bat`
- **命令行启动**：
  ```bash
  cd studio
  npm install
  npm run dev
  ```
启动后会自动弹出浏览器访问 `http://127.0.0.1:5178/` 即可使用（请勿直接双击打开 `index.html`）。
