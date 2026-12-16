# 小Lin说封面工坊（xiaolin-cover-studio）

基于抖音博主「小Lin说」主页前 100 张爆款封面视觉拆解打造的双引擎、四画幅短视频封面工作台。

## 快速启动

1. Windows 用户直接双击 `start-studio.bat`，或在目录终端执行：
   ```bash
   npm install
   npm run dev
   ```
2. 浏览器访问 `http://localhost:5178`。

## 两步极速出图

1. **放入人物照片**：支持本地 AI 自动人像抠图（`@imgly/background-removal`），也支持切换“实拍整图模式”或额外叠加大佬头像/产品道具。
2. **输入封面标题**：点击「智能拆行 + 配英文微标 + 推荐模板」，自动匹配最贴近的 `T01~T12` 模板，一键切换 `3:4`、`16:9`、`4:3`、`9:16` 四大画幅并支持 **一键打包下载全 4 画幅 ZIP**。

## 开放三方生图 API 接口

在右侧「AI大片 & 三方API」面板支持接入：
- **OpenAI 兼容接口**（`/v1/images/generations`）
- **Google Gemini 原生图像 REST API**（支持自动附带参考人像）
- **火山方舟 / 即梦图像兼容接口**
- **自定义 HTTP Webhook**（支持自定义 Headers、Body 占位符与响应路径解析）
