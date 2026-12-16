# 鹤诗的封面制作工坊

基于抖音博主「小Lin说」主页前 100 张爆款封面视觉拆解打造的双引擎、四画幅短视频封面工作台（对应技能 `fengmia2.0`）。支持 **每一个小标题、胶囊、自由卡片独立点击拖拽缩放** 与 **桌面 AI 模型接管接口**。

## 快速启动

1. Windows 用户直接双击 `start-studio.bat`（会同时在后台启动 5189 AI 接管网关与 5178 工作台并自动打开浏览器）。
2. 或手动执行：
   ```bash
   npm install
   node agent-bridge.mjs   # 可选：启动本地 AI 接管网关 (5189)
   npm run dev             # 启动前端工作台 (5178)
   ```

## 画布交互与卡片调节

- **全要素独立可控**：画布中的 `L0 英文微标`、`L1 第1行标题`、`L2 第2行标题`、`L3 胶囊标签`、`主人物`、`副人物` 以及手动添加的 **胶囊/便签/数据卡片**，均支持直接点击选中、拖动位置、拉四角缩放、键盘方向键微调及右侧专属配色/圆角/旋转角度调节。

## 桌面 AI 接管接口（支持 Antigravity / GPT / Claude / 本地脚本）

点击工作台顶部 **「AI接管」** 按钮可查看连接状态、复制标准配置与操作日志：

1. **标准 MCP Server（`mcp-server.mjs`）**：适合 Antigravity / Claude Desktop / Cursor 直接以工具方式操控工作台、读写本地照片与导出高清图片。
2. **本地 HTTP REST 网关（`agent-bridge.mjs`，端口 `5189`）**：
   - `GET http://127.0.0.1:5189/api/state` — 读取当前画布状态与所有要素坐标
   - `POST http://127.0.0.1:5189/api/command` — 下发 `SET_COVER` / `ADJUST_ELEMENT` / `ADD_CARD` / `SET_IMAGE` 等指令
   - `POST http://127.0.0.1:5189/api/export` — 渲染指定画幅并保存到本地路径
3. **浏览器 JS API**：暴露于 `window.__HESHI_STUDIO_API__`，并支持 `postMessage` 通道 `HESHI_STUDIO_AGENT`。
