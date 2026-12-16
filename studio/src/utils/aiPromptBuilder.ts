import { TEMPLATE_MAP } from '../data/templates';
import {
  ASPECT_RATIOS,
  AiProviderConfig,
  AspectRatioKey,
  CoverState,
} from '../types/cover';

const STORAGE_KEY = 'xiaolin_cover_studio_ai_config_v1';

export const DEFAULT_AI_CONFIG: AiProviderConfig = {
  provider: 'openai-compatible',
  baseUrl: 'https://api.openai.com/v1',
  apiKey: '',
  model: 'gpt-image-1',
  customHeadersJson: '{\n  "Content-Type": "application/json"\n}',
  customBodyTemplate: JSON.stringify(
    {
      prompt: '{{prompt}}',
      aspect_ratio: '{{aspectRatio}}',
      width: '{{width}}',
      height: '{{height}}',
    },
    null,
    2
  ),
  customResponsePath: 'data.0.url',
};

export function loadAiConfig(): AiProviderConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_AI_CONFIG;
    return { ...DEFAULT_AI_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_AI_CONFIG;
  }
}

export function saveAiConfig(cfg: AiProviderConfig): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
}

export function clearAiConfigKey(): AiProviderConfig {
  const next = { ...loadAiConfig(), apiKey: '' };
  saveAiConfig(next);
  return next;
}

function getRatioPromptClause(ratio: AspectRatioKey): string {
  switch (ratio) {
    case '3:4':
      return 'vertical 3:4 aspect ratio poster composition, top 42% clean dark negative space reserved for bold Chinese headline typography, bottom 58% subject focal zone';
    case '16:9':
      return 'widescreen 16:9 cinematic thumbnail composition, left 55% clean negative space for bold typography, right 45% subject focal zone';
    case '4:3':
      return '4:3 cover composition with all key focal elements inside the vertically centered 16:9 safe band, clean top and bottom bleed';
    case '9:16':
      return 'tall 9:16 vertical mobile poster, 12% top margin and 18% bottom margin clear, upper-middle title space, lower-middle focal zone';
  }
}

export function buildAiPrompt(
  state: CoverState,
  mode: 'ai-bg' | 'ai-full'
): string {
  const tpl = TEMPLATE_MAP[state.templateId];
  const ratioClause = getRatioPromptClause(state.aspectRatio);
  const titleHint = `${state.line1} ${state.line2}`.trim();

  if (mode === 'ai-bg') {
    return `${tpl.aiBgPrompt}, visual mood inspired by topic "${titleHint}", ${ratioClause}, ultra sharp 8k, no text, no letters, no watermark, no faces`;
  }

  return `${tpl.aiFullPrompt} "${titleHint}", tiny uppercase English subtitle "${state.enSubtitle}", ${
    state.showBadge && state.badgeText ? `accent badge tag "${state.badgeText}", ` : ''
  }${ratioClause}, preserve exact identity of the reference person photo if supplied, crisp studio lighting, no watermark`;
}

export function buildSkillRecipeText(
  state: CoverState,
  mode: 'ai-bg' | 'ai-full'
): string {
  const spec = ASPECT_RATIOS[state.aspectRatio];
  const tpl = TEMPLATE_MAP[state.templateId];
  return [
    `请使用 fengmia2.0 技能制作「小Lin说」同款封面：`,
    `- 模板：${tpl.id} ${tpl.name}`,
    `- 画幅：${spec.key} (${spec.subLabel})`,
    `- L0 英文微标：${state.enSubtitle}`,
    `- L1+L2 主标题：${state.line1} / ${state.line2}（高亮词：${state.highlightWords || '无'}）`,
    `- L3 胶囊标：${state.showBadge ? state.badgeText : '隐藏'}`,
    `- 模式：${mode === 'ai-bg' ? '仅生成电影大片底图（无字无人）' : '人物参考融合整图生成'}`,
    `- Prompt：\n${buildAiPrompt(state, mode)}`,
  ].join('\n');
}

function getByDotPath(obj: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, key) => {
    if (acc && typeof acc === 'object' && key in acc) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

async function urlToBase64NoPrefix(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result as string;
        const comma = dataUrl.indexOf(',');
        resolve(comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function mapOpenAiSize(ratio: AspectRatioKey): string {
  switch (ratio) {
    case '16:9':
      return '1536x1024';
    case '3:4':
    case '9:16':
      return '1024x1536';
    case '4:3':
    default:
      return '1024x1024';
  }
}

export async function callThirdPartyImageApi(
  config: AiProviderConfig,
  prompt: string,
  state: CoverState,
  mode: 'ai-bg' | 'ai-full'
): Promise<string> {
  const spec = ASPECT_RATIOS[state.aspectRatio];
  const base = config.baseUrl.replace(/\/+$/, '');

  if (!base) {
    throw new Error('请先填写接口 Base URL / 端点地址。');
  }
  if (config.provider !== 'custom-webhook' && !config.apiKey.trim()) {
    throw new Error('请先填写 API Key（密钥仅保存在您本地浏览器中）。');
  }

  try {
    if (config.provider === 'openai-compatible' || config.provider === 'volcengine-jimeng') {
      const endpoint = base.endsWith('/images/generations')
        ? base
        : `${base}/images/generations`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: config.model.trim() || 'gpt-image-1',
          prompt,
          n: 1,
          size:
            config.provider === 'volcengine-jimeng'
              ? `${spec.width}x${spec.height}`
              : mapOpenAiSize(state.aspectRatio),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message || json?.message || `HTTP ${res.status}`);
      }
      const item = json?.data?.[0];
      if (item?.b64_json) {
        return `data:image/png;base64,${item.b64_json}`;
      }
      if (item?.url) {
        return item.url;
      }
      throw new Error('接口返回成功但未包含 data[0].url 或 b64_json 字段。');
    }

    if (config.provider === 'gemini') {
      const modelId = config.model.trim() || 'gemini-2.5-flash-image';
      const endpoint = `${base}/models/${modelId}:generateContent?key=${encodeURIComponent(
        config.apiKey.trim()
      )}`;
      const parts: Array<Record<string, unknown>> = [{ text: prompt }];
      if (mode === 'ai-full' && state.subjectOriginalUrl) {
        const b64 = await urlToBase64NoPrefix(state.subjectOriginalUrl);
        if (b64) {
          parts.push({ inlineData: { mimeType: 'image/png', data: b64 } });
        }
      }
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            responseModalities: ['IMAGE'],
            imageConfig: { aspectRatio: state.aspectRatio },
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message || `HTTP ${res.status}`);
      }
      const outParts = json?.candidates?.[0]?.content?.parts || [];
      for (const p of outParts) {
        const inline = p.inlineData || p.inline_data;
        if (inline?.data) {
          return `data:${inline.mimeType || inline.mime_type || 'image/png'};base64,${inline.data}`;
        }
      }
      throw new Error('Gemini 响应中未找到生成的图像 inlineData。');
    }

    // custom-webhook
    const headers = config.customHeadersJson.trim()
      ? JSON.parse(config.customHeadersJson)
      : { 'Content-Type': 'application/json' };
    if (config.apiKey.trim() && !headers.Authorization) {
      headers.Authorization = `Bearer ${config.apiKey.trim()}`;
    }

    const subjB64 =
      mode === 'ai-full' && state.subjectOriginalUrl
        ? (await urlToBase64NoPrefix(state.subjectOriginalUrl)) || ''
        : '';

    const renderedBody = config.customBodyTemplate
      .replace(/\{\{prompt\}\}/g, prompt.replace(/"/g, '\\"'))
      .replace(/\{\{aspectRatio\}\}/g, state.aspectRatio)
      .replace(/\{\{width\}\}/g, String(spec.width))
      .replace(/\{\{height\}\}/g, String(spec.height))
      .replace(/\{\{subjectBase64\}\}/g, subjB64);

    const res = await fetch(base, {
      method: 'POST',
      headers,
      body: renderedBody,
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.error?.message || json?.message || `HTTP ${res.status}`);
    }
    const val = getByDotPath(json, config.customResponsePath.trim() || 'data.0.url');
    if (typeof val === 'string' && val.length > 0) {
      return val.startsWith('http') || val.startsWith('data:')
        ? val
        : `data:image/png;base64,${val}`;
    }
    throw new Error(`未在响应路径 "${config.customResponsePath}" 找到图片 URL 或 Base64。`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) {
      throw new Error(
        '请求被浏览器 CORS 跨域策略拦截或网络不可达。建议使用支持浏览器跨域的中转端点/本地代理，或点击下方「复制 Skill 配方」直接在对话里出图。'
      );
    }
    throw err;
  }
}
