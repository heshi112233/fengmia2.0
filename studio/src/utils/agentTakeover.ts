import { TEMPLATES } from '../data/templates';
import {
  AspectRatioKey,
  CoverState,
  LayerBounds,
  StudioCommand,
} from '../types/cover';

export interface StudioRuntimeApi {
  version: string;
  name: string;
  getState: () => CoverState;
  getBounds: () => LayerBounds[];
  getTemplates: () => Array<{ id: string; name: string; samples: string[] }>;
  getCapabilities: () => Record<string, unknown>;
  dispatchCommand: (cmd: StudioCommand) => Promise<{
    ok: boolean;
    result?: unknown;
    state?: CoverState;
    bounds?: LayerBounds[];
    error?: string;
  }>;
  setAspectRatio: (ratio: AspectRatioKey) => Promise<unknown>;
  exportImage: (ratio?: AspectRatioKey, format?: 'png' | 'jpeg') => Promise<string>;
}

declare global {
  interface Window {
    __HESHI_STUDIO_API__?: StudioRuntimeApi;
  }
}

const BRIDGE_SETTINGS_KEY = 'heshi_studio_bridge_settings_v1';

export type TakeoverComputeMode = 'cloud-first' | 'local-first';

export interface BridgeSettings {
  enabled: boolean;
  bridgeUrl: string;
  takeoverCode: string;
  requireCode: boolean;
  computeMode: TakeoverComputeMode;
}

export function generateTakeoverCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `HESHI-${suffix}`;
}

export function loadBridgeSettings(): BridgeSettings {
  try {
    const raw = localStorage.getItem(BRIDGE_SETTINGS_KEY);
    if (!raw) {
      const init: BridgeSettings = {
        enabled: true,
        bridgeUrl: 'http://127.0.0.1:5189',
        takeoverCode: generateTakeoverCode(),
        requireCode: true,
        computeMode: 'cloud-first',
      };
      localStorage.setItem(BRIDGE_SETTINGS_KEY, JSON.stringify(init));
      return init;
    }
    const parsed = JSON.parse(raw) as Partial<BridgeSettings>;
    const merged: BridgeSettings = {
      enabled: parsed.enabled ?? true,
      bridgeUrl: parsed.bridgeUrl || 'http://127.0.0.1:5189',
      takeoverCode: parsed.takeoverCode || generateTakeoverCode(),
      requireCode: parsed.requireCode ?? true,
      computeMode: parsed.computeMode || 'cloud-first',
    };
    if (!parsed.takeoverCode || !parsed.computeMode) {
      localStorage.setItem(BRIDGE_SETTINGS_KEY, JSON.stringify(merged));
    }
    return merged;
  } catch {
    return {
      enabled: true,
      bridgeUrl: 'http://127.0.0.1:5189',
      takeoverCode: generateTakeoverCode(),
      requireCode: true,
      computeMode: 'cloud-first',
    };
  }
}

export function saveBridgeSettings(settings: BridgeSettings): void {
  localStorage.setItem(BRIDGE_SETTINGS_KEY, JSON.stringify(settings));
}

export function getStudioCapabilities() {
  return {
    name: '鹤诗的封面制作工坊',
    version: '2.0',
    computeModes: ['cloud-first', 'local-first'],
    aspectRatios: ['3:4', '16:9', '4:3', '9:16'],
    templates: TEMPLATES.map((t) => ({ id: t.id, name: t.name })),
    interactiveElements: [
      'enSubtitle',
      'line1',
      'line2',
      'badge',
      'subject',
      'secondary',
      'card:<id>',
    ],
    imageTargets: [
      'ai-bg',
      'ai-full',
      'subject-cutout',
      'subject',
      'secondary',
      'background',
    ],
    commands: [
      'HANDSHAKE',
      'PATCH_STATE',
      'SET_COVER',
      'SET_TEMPLATE',
      'SET_ASPECT_RATIO',
      'SMART_PARSE_TITLE',
      'ADJUST_ELEMENT',
      'ADD_CARD',
      'UPDATE_CARD',
      'REMOVE_CARD',
      'SET_IMAGE',
      'RESET_LAYOUT',
      'EXPORT_IMAGE',
    ],
  };
}

/**
 * 生成可直接复制发送给任意桌面大模型（Antigravity / GPT / Claude / Cursor / Codex）的接管口令
 */
export function buildTakeoverPrompt(settings: BridgeSettings): string {
  const base = (settings.bridgeUrl || 'http://127.0.0.1:5189').replace(/\/+$/, '');
  const code = settings.takeoverCode || 'HESHI-0000';
  const codeTip = settings.requireCode
    ? `请求必须携带请求头 \`X-Takeover-Code: ${code}\`（或 URL 参数 \`?code=${code}\`）`
    : '当前已关闭口令校验，可直接请求';

  const modeTitle =
    settings.computeMode === 'cloud-first'
      ? '算力模式：桌面端 AI 云端算力为主（Cloud-First）'
      : '算力模式：本地浏览器渲染为主（Local-First）';

  const sopSection =
    settings.computeMode === 'cloud-first'
      ? `二、核心接管原则（云端算力为主，工坊专注落版与多画幅导出）
1. 【云端大脑策划】：用你自身的云端大模型能力，直接将用户主题精炼成小Lin说风格 4~8 字双行爆点标题（line1 + line2）、地道商业英文微标（enSubtitle）、高亮变色词（highlightWords）、追问胶囊（badgeText）及自由数据卡片，不要偷懒仅靠 smartParse 做简单截断。
2. 【云端视觉生图与人像处理】：优先调用你所在桌面端或云端生图/修图算力（如 ChatCut submit_image / Nano Banana / GPT Image / Gemini Image 等），尽量不要消耗用户本机浏览器算力：
   - 推荐「云端大片底图 + 工坊精准中文排版」：握手后可直接参考返回的 currentTemplatePrompt.aiBgPrompt，在云端生成无字无人的高质感电影背景图，通过 SET_IMAGE（target="ai-bg"，支持传 localPath 或公网 remoteUrl）注入工坊底层，由工坊叠放零乱码的可拖拽中文大字；
   - 也可云端整图直出后通过 SET_IMAGE（target="ai-full"）注入；
   - 若在云端完成了人像高精度抠图/精修，直接通过 SET_IMAGE（target="subject-cutout"）注入透明 PNG，无需触发本地浏览器 WASM 抠图。
3. 【工坊精修与多画幅交付】：用 ADJUST_ELEMENT 单独调整每个小标题、胶囊、卡片与人物位置，最后调用 POST /api/export 一键导出 3:4 / 16:9 / 4:3 / 9:16 高清成片。`
      : `二、核心接管原则（本地浏览器渲染为主）
1. 优先使用工坊内置 12 套程序化商业底图与本地浏览器自动人像抠图（SET_IMAGE 中 target="subject" 且 runCutout=true）。
2. 通过 SET_COVER / ADJUST_ELEMENT / ADD_CARD 快速完成标题与卡片微调后导出成片。`;

  return `【鹤诗的封面制作工坊 · AI 接管口令】
口令码：${code}
接管网关：${base}
${modeTitle}

请你立即作为我的封面制作主控操作员，通过上述本地网关接管我面前打开的「鹤诗的封面制作工坊」：

一、第一步：立即握手并读取当前画布与云端提示词骨架
请立刻执行以下握手请求（${codeTip}）：
- PowerShell：
  Invoke-RestMethod -Uri "${base}/api/handshake" -Method Post -Headers @{ "X-Takeover-Code"="${code}" } -ContentType "application/json; charset=utf-8" -Body ([System.Text.Encoding]::UTF8.GetBytes('{"agentName":"你的模型名称"}'))
- curl / bash：
  curl -s -X POST "${base}/api/handshake" -H "X-Takeover-Code: ${code}" -H "Content-Type: application/json" -d '{"agentName":"你的模型名称"}'

若连接被拒绝，请提示我先双击工作台目录下的 start-studio.bat（或运行 node agent-bridge.mjs）并刷新网页保持「AI接管在线」。
握手成功后，请向我汇报当前算力模式、画幅、模板与标题，并询问我接下来要制作什么主题或需要生成什么样的封面。

${sopSection}

三、可用操控接口（全部需带 Header \`X-Takeover-Code: ${code}\`）
1. 下发云端策划好的标题与模板：POST ${base}/api/command
   {"type":"SET_COVER","source":"AI","payload":{"templateId":"T01","aspectRatio":"3:4","line1":"万达","line2":"怎么样了?","enSubtitle":"WHAT HAPPENED TO WANDA","highlightWords":"万达","badgeText":"大佬能撑住吗?"}}
2. 注入云端生成的电影底图 / 整图 / 云端抠好人像：POST ${base}/api/command
   {"type":"SET_IMAGE","source":"AI","payload":{"target":"ai-bg|ai-full|subject-cutout|subject|secondary|background","localPath":"D:/output/bg.png","remoteUrl":"https://...可选公网图床URL，网关会自动代下载转Base64防跨域"}}
3. 独立调节任意小标题、胶囊、卡片或人物：POST ${base}/api/command
   {"type":"ADJUST_ELEMENT","source":"AI","payload":{"layerId":"line1|line2|enSubtitle|badge|subject|secondary|card:<id>","offsetX":0,"offsetY":0,"scale":1.2,"rotate":-3,"color":"#FFE135","bgColor":"#DC2626"}}
4. 添加自由便签/数据/胶囊卡片：POST ${base}/api/command
   {"type":"ADD_CARD","source":"AI","payload":{"text":"暴涨 320%","subText":"核心数据","styleVariant":"stat","offsetX":-180,"offsetY":140}}
5. 导出高清成片并保存到本地磁盘：POST ${base}/api/export
   {"aspectRatio":"3:4","format":"png","savePath":"D:/output/cover.png","omitDataUrl":true}

四、参数速查
- 画幅（aspectRatio）：3:4（1080×1440）、16:9（1920×1080）、4:3（1600×1200）、9:16（1080×1920）
- 12 套模板（templateId）：T01宏观暗金 / T02双人对决 / T03群像牌桌 / T04暴雷红黑 / T05赛博HUD / T06悬疑揭秘 / T07豪放书法 / T08高明度蓝天 / T09暖黄波普 / T10品牌单色 / T11现场纪实 / T12专栏对谈`;
}

export function buildMcpConfigJson(
  studioAbsDir: string,
  settings?: BridgeSettings
): string {
  const cleanDir = studioAbsDir.replace(/\\/g, '/');
  return JSON.stringify(
    {
      mcpServers: {
        'heshi-cover-studio': {
          command: 'node',
          args: [`${cleanDir}/mcp-server.mjs`],
          env: {
            HESHI_BRIDGE_URL: settings?.bridgeUrl || 'http://127.0.0.1:5189',
            HESHI_TAKEOVER_CODE: settings?.takeoverCode || '',
            HESHI_COMPUTE_MODE: settings?.computeMode || 'cloud-first',
          },
        },
      },
    },
    null,
    2
  );
}

export function buildHttpApiGuide(
  bridgeUrl: string,
  code?: string,
  computeMode: TakeoverComputeMode = 'cloud-first'
): string {
  const base = bridgeUrl.replace(/\/+$/, '');
  const codeVal = code || 'HESHI-XXXX';
  return `# 鹤诗的封面制作工坊 · AI 接管接口文档（${
    computeMode === 'cloud-first' ? '桌面端 AI 云端算力为主' : '本地渲染为主'
  }）

所有外部请求需附带请求头：X-Takeover-Code: ${codeVal}

0. 握手接入（返回 currentTemplatePrompt 与 computeMode）：
   POST ${base}/api/handshake
   { "agentName": "GPT" }

1. 查询当前状态与全部元素坐标：
   GET ${base}/api/state

2. 下发云端策划文案、模板与画幅：
   POST ${base}/api/command
   {
     "type": "SET_COVER",
     "source": "GPT",
     "payload": {
       "templateId": "T02",
       "aspectRatio": "3:4",
       "line1": "英伟达",
       "line2": "到底怎么回事?",
       "enSubtitle": "INSIDE THE AI CHIP EMPIRE",
       "highlightWords": "怎么回事?",
       "badgeText": "万亿市值大考"
     }
   }

3. 注入云端生成底图 / 整图 / 云端抠像人像（支持 localPath 或 remoteUrl 服务端防跨域代拉）：
   POST ${base}/api/command
   {
     "type": "SET_IMAGE",
     "payload": { "target": "ai-bg", "remoteUrl": "https://example.com/bg.png" }
   }

4. 单独调节某个小标题 / 卡片 / 人物：
   POST ${base}/api/command
   {
     "type": "ADJUST_ELEMENT",
     "source": "GPT",
     "payload": {
       "layerId": "badge",
       "offsetX": 120,
       "offsetY": -40,
       "scale": 1.25,
       "rotate": -5,
       "bgColor": "#DC2626"
     }
   }

5. 添加自由便签/数据卡片：
   POST ${base}/api/command
   {
     "type": "ADD_CARD",
     "source": "GPT",
     "payload": {
       "text": "算力暴涨 320%",
       "subText": "核心数据",
       "styleVariant": "stat",
       "offsetX": -220,
       "offsetY": 160
     }
   }

6. 导出高清封面并保存到指定路径：
   POST ${base}/api/export
   { "aspectRatio": "16:9", "format": "png", "savePath": "C:/path/to/cover_16x9.png" }`;
}
