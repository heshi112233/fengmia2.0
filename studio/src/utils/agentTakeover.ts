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

export interface BridgeSettings {
  enabled: boolean;
  bridgeUrl: string;
  takeoverCode: string;
  requireCode: boolean;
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
    };
    if (!parsed.takeoverCode) {
      localStorage.setItem(BRIDGE_SETTINGS_KEY, JSON.stringify(merged));
    }
    return merged;
  } catch {
    return {
      enabled: true,
      bridgeUrl: 'http://127.0.0.1:5189',
      takeoverCode: generateTakeoverCode(),
      requireCode: true,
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

  return `【鹤诗的封面制作工坊 · AI 接管口令】
口令码：${code}
接管网关：${base}

请你立即作为我的封面制作操作员，通过上述本地网关直接接管我面前打开的「鹤诗的封面制作工坊」：

一、第一步：立即握手并读取当前画布状态
请立刻执行以下握手请求（${codeTip}）：
- PowerShell：
  Invoke-RestMethod -Uri "${base}/api/handshake" -Method Post -Headers @{ "X-Takeover-Code"="${code}" } -ContentType "application/json; charset=utf-8" -Body ([System.Text.Encoding]::UTF8.GetBytes('{"agentName":"你的模型名称"}'))
- curl / bash：
  curl -s -X POST "${base}/api/handshake" -H "X-Takeover-Code: ${code}" -H "Content-Type: application/json" -d '{"agentName":"你的模型名称"}'

若连接被拒绝，请提示我先双击工作台目录下的 start-studio.bat（或运行 node agent-bridge.mjs）并刷新网页保持「AI接管在线」。
握手成功后，请向我汇报当前画幅、模板、标题与要素列表，并询问我接下来要制作什么封面或修改哪一项。

二、可用操控接口（全部需带 Header \`X-Takeover-Code: ${code}\`）
1. 修改封面/换模板/切画幅：POST ${base}/api/command
   {"type":"SET_COVER","source":"AI","payload":{"rawTitle":"标题","smartParse":true,"templateId":"T01","aspectRatio":"3:4"}}
   （可选手动精写 line1 / line2 / enSubtitle / badgeText / highlightWords / fontStyle）
2. 独立调节任意小标题、胶囊、卡片或人物：POST ${base}/api/command
   {"type":"ADJUST_ELEMENT","source":"AI","payload":{"layerId":"line1|line2|enSubtitle|badge|subject|secondary|card:<id>","offsetX":0,"offsetY":0,"scale":1.2,"rotate":-3,"color":"#FFE135","bgColor":"#DC2626"}}
3. 添加/修改/删除自由卡片：POST ${base}/api/command
   {"type":"ADD_CARD","source":"AI","payload":{"text":"暴涨 320%","subText":"核心数据","styleVariant":"stat","offsetX":-180,"offsetY":140}}
4. 从本地路径直接注入人物/大佬/背景图片：POST ${base}/api/command
   {"type":"SET_IMAGE","source":"AI","payload":{"target":"subject|secondary|background","localPath":"D:/photos/me.jpg","runCutout":true}}
5. 导出高清成片并保存到本地磁盘：POST ${base}/api/export
   {"aspectRatio":"3:4","format":"png","savePath":"D:/output/cover.png","omitDataUrl":true}

三、参数速查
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
          },
        },
      },
    },
    null,
    2
  );
}

export function buildHttpApiGuide(bridgeUrl: string, code?: string): string {
  const base = bridgeUrl.replace(/\/+$/, '');
  const codeVal = code || 'HESHI-XXXX';
  return `# 鹤诗的封面制作工坊 · AI 接管接口文档

所有外部请求需附带请求头：X-Takeover-Code: ${codeVal}

0. 握手接入：
   POST ${base}/api/handshake
   { "agentName": "GPT" }

1. 查询当前状态与全部元素坐标：
   GET ${base}/api/state

2. 一键设置封面内容与模板：
   POST ${base}/api/command
   {
     "type": "SET_COVER",
     "source": "GPT",
     "payload": {
       "rawTitle": "英伟达暴跌背后到底怎么回事？",
       "smartParse": true,
       "aspectRatio": "3:4"
     }
   }

3. 单独调节某个小标题 / 卡片 / 人物：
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

4. 添加自由便签/数据卡片：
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

5. 注入本地图片路径（主人物/副人物/背景）：
   POST ${base}/api/command
   {
     "type": "SET_IMAGE",
     "payload": { "target": "subject", "localPath": "C:/path/to/photo.jpg", "runCutout": true }
   }

6. 导出高清封面并保存到指定路径：
   POST ${base}/api/export
   { "aspectRatio": "16:9", "format": "png", "savePath": "C:/path/to/cover_16x9.png" }`;
}
