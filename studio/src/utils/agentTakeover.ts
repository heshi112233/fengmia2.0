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
}

export function loadBridgeSettings(): BridgeSettings {
  try {
    const raw = localStorage.getItem(BRIDGE_SETTINGS_KEY);
    if (!raw) return { enabled: true, bridgeUrl: 'http://127.0.0.1:5189' };
    return {
      enabled: true,
      bridgeUrl: 'http://127.0.0.1:5189',
      ...JSON.parse(raw),
    };
  } catch {
    return { enabled: true, bridgeUrl: 'http://127.0.0.1:5189' };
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

export function buildMcpConfigJson(studioAbsDir: string): string {
  const cleanDir = studioAbsDir.replace(/\\/g, '/');
  return JSON.stringify(
    {
      mcpServers: {
        'heshi-cover-studio': {
          command: 'node',
          args: [`${cleanDir}/mcp-server.mjs`],
          env: {
            HESHI_BRIDGE_URL: 'http://127.0.0.1:5189',
          },
        },
      },
    },
    null,
    2
  );
}

export function buildHttpApiGuide(bridgeUrl: string): string {
  const base = bridgeUrl.replace(/\/+$/, '');
  return `# 鹤诗的封面制作工坊 · AI 接管接口文档

你可以通过以下本地 HTTP 接口直接实时操控用户面前的封面工作台：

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
