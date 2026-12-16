import React, { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Image as ImageIcon,
  KeyRound,
  Sliders,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import {
  AiProviderConfig,
  AiProviderType,
  BackgroundMode,
  CoverState,
  FontStyleType,
  InteractiveLayerId,
} from '../types/cover';
import { ElementInspector } from './ElementInspector';
import {
  buildAiPrompt,
  buildSkillRecipeText,
  callThirdPartyImageApi,
  clearAiConfigKey,
  loadAiConfig,
  saveAiConfig,
} from '../utils/aiPromptBuilder';

interface RightPanelProps {
  state: CoverState;
  selectedLayer: InteractiveLayerId | null;
  onSelectLayer: (layer: InteractiveLayerId | null) => void;
  onUpdate: (patch: Partial<CoverState>) => void;
  onUploadCustomBg: (file: File) => void;
}

const PROVIDER_PRESETS: Record<
  AiProviderType,
  { label: string; defaultUrl: string; defaultModel: string; hint: string }
> = {
  'openai-compatible': {
    label: 'OpenAI 兼容接口 (/images/generations)',
    defaultUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-image-1',
    hint: '兼容 OpenAI 官方及支持 /v1/images/generations 的各类中转聚合站',
  },
  gemini: {
    label: 'Google Gemini 原生图像 REST API',
    defaultUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-2.5-flash-image',
    hint: '整图模式会自动附带您的主人物照片作为参考图传入',
  },
  'volcengine-jimeng': {
    label: '火山方舟 / 即梦图像兼容接口',
    defaultUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    defaultModel: 'doubao-seedream-3-0-t2i',
    hint: '填入火山方舟 Endpoint/Model ID 与 API Key',
  },
  'custom-webhook': {
    label: '自定义 HTTP Webhook / 三方生图接口',
    defaultUrl: 'https://your-api-endpoint.example.com/generate',
    defaultModel: '',
    hint: '支持自定义 Headers、Body 模板变量与响应 JSON 路径提取',
  },
};

export const RightPanel: React.FC<RightPanelProps> = ({
  state,
  selectedLayer,
  onSelectLayer,
  onUpdate,
  onUploadCustomBg,
}) => {
  const [tab, setTab] = useState<'style' | 'ai'>('style');
  const bgInputRef = useRef<HTMLInputElement>(null);

  const [aiMode, setAiMode] = useState<'ai-bg' | 'ai-full'>('ai-bg');
  const [aiCfg, setAiCfg] = useState<AiProviderConfig>(() => loadAiConfig());
  const [customPrompt, setCustomPrompt] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiStatus, setAiStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [copiedKey, setCopiedKey] = useState<'prompt' | 'recipe' | null>(null);

  const effectivePrompt = customPrompt.trim() || buildAiPrompt(state, aiMode);

  const updateAiCfg = (patch: Partial<AiProviderConfig>) => {
    const next = { ...aiCfg, ...patch };
    setAiCfg(next);
    saveAiConfig(next);
  };

  const handleCopy = async (kind: 'prompt' | 'recipe') => {
    const text =
      kind === 'prompt' ? effectivePrompt : buildSkillRecipeText(state, aiMode);
    await navigator.clipboard.writeText(text);
    setCopiedKey(kind);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleRunAiApi = async () => {
    setIsGenerating(true);
    setAiStatus(null);
    try {
      const resultUrl = await callThirdPartyImageApi(
        aiCfg,
        effectivePrompt,
        state,
        aiMode
      );
      onUpdate({
        aiGeneratedUrl: resultUrl,
        bgMode: aiMode,
      });
      setAiStatus({
        type: 'ok',
        text:
          aiMode === 'ai-bg'
            ? 'AI 电影底图已生成并自动叠加高清中文标题！'
            : 'AI 整图大片已生成并应用到画布！',
      });
    } catch (err) {
      setAiStatus({
        type: 'err',
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <aside className="w-[330px] shrink-0 border-l border-zinc-800 bg-zinc-900/60 flex flex-col overflow-hidden">
      {/* 顶部 Tab 切换 */}
      <div className="p-2 border-b border-zinc-800 grid grid-cols-2 gap-1.5 bg-zinc-950/60">
        <button
          onClick={() => setTab('style')}
          className={`py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            tab === 'style'
              ? 'bg-zinc-800 text-amber-300 shadow'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>本地秒出精调</span>
        </button>
        <button
          onClick={() => setTab('ai')}
          className={`py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            tab === 'ai'
              ? 'bg-gradient-to-r from-amber-400/20 to-orange-500/20 text-amber-300 border border-amber-400/40'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>AI大片 & 三方API</span>
        </button>
      </div>

      {/* 内容区 */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
        {tab === 'style' ? (
          <>
            <ElementInspector
              state={state}
              selectedLayer={selectedLayer}
              onSelectLayer={onSelectLayer}
              onUpdate={onUpdate}
            />

            {/* 字体与标题精调 */}
            <section className="space-y-3">
              <h3 className="text-xs font-bold text-zinc-300">字体与标题版式</h3>

              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['heavy-sans', '特粗黑体'],
                    ['brush', '豪放书法'],
                    ['editorial-serif', '杂志衬线'],
                  ] as Array<[FontStyleType, string]>
                ).map(([id, label]) => (
                  <button
                    key={id}
                    onClick={() => onUpdate({ fontStyle: id })}
                    className={`py-1.5 rounded-lg text-xs border transition ${
                      state.fontStyle === id
                        ? 'bg-amber-400 text-zinc-950 font-bold border-amber-400'
                        : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-600'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="space-y-2 text-[11px] text-zinc-400">
                <label className="flex justify-between">
                  <span>标题字号倍率</span>
                  <span className="text-zinc-200 font-mono">
                    {state.titleScale.toFixed(2)}×
                  </span>
                </label>
                <input
                  type="range"
                  min={0.45}
                  max={2.0}
                  step={0.02}
                  value={state.titleScale}
                  onChange={(e) => onUpdate({ titleScale: parseFloat(e.target.value) })}
                  className="w-full accent-amber-400"
                />

                <label className="flex justify-between">
                  <span>倾斜动势角度</span>
                  <span className="text-zinc-200 font-mono">{state.tiltDeg}°</span>
                </label>
                <input
                  type="range"
                  min={-10}
                  max={6}
                  step={1}
                  value={state.tiltDeg}
                  onChange={(e) => onUpdate({ tiltDeg: parseInt(e.target.value, 10) })}
                  className="w-full accent-amber-400"
                />

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="flex justify-between mb-1">
                      <span>左右偏移</span>
                      <span className="text-zinc-200 font-mono">{state.titleOffsetX}px</span>
                    </label>
                    <input
                      type="range"
                      min={-450}
                      max={450}
                      step={5}
                      value={state.titleOffsetX}
                      onChange={(e) =>
                        onUpdate({ titleOffsetX: parseInt(e.target.value, 10) })
                      }
                      className="w-full accent-amber-400"
                    />
                  </div>
                  <div>
                    <label className="flex justify-between mb-1">
                      <span>上下偏移</span>
                      <span className="text-zinc-200 font-mono">{state.titleOffsetY}px</span>
                    </label>
                    <input
                      type="range"
                      min={-450}
                      max={450}
                      step={5}
                      value={state.titleOffsetY}
                      onChange={(e) =>
                        onUpdate({ titleOffsetY: parseInt(e.target.value, 10) })
                      }
                      className="w-full accent-amber-400"
                    />
                  </div>
                </div>
              </div>

              {/* 双色与显示开关 */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                <label className="flex items-center gap-1.5 text-[11px] text-zinc-300 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 cursor-pointer">
                  <input
                    type="color"
                    value={state.primaryColor}
                    onChange={(e) => onUpdate({ primaryColor: e.target.value })}
                    className="w-4 h-4 rounded bg-transparent border-0 cursor-pointer"
                  />
                  <span>主字</span>
                </label>
                <label className="flex items-center gap-1.5 text-[11px] text-zinc-300 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 cursor-pointer">
                  <input
                    type="color"
                    value={state.highlightTop}
                    onChange={(e) => onUpdate({ highlightTop: e.target.value })}
                    className="w-4 h-4 rounded bg-transparent border-0 cursor-pointer"
                  />
                  <span>高亮</span>
                </label>
                <label className="flex items-center gap-1.5 text-[11px] text-zinc-300 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 cursor-pointer">
                  <input
                    type="color"
                    value={state.badgeBg}
                    onChange={(e) => onUpdate({ badgeBg: e.target.value })}
                    className="w-4 h-4 rounded bg-transparent border-0 cursor-pointer"
                  />
                  <span>胶囊</span>
                </label>
              </div>

              <div className="flex gap-3 text-xs text-zinc-300 pt-1">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={state.showEnSubtitle}
                    onChange={(e) => onUpdate({ showEnSubtitle: e.target.checked })}
                    className="accent-amber-400"
                  />
                  <span>英文微标</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={state.showBadge}
                    onChange={(e) => onUpdate({ showBadge: e.target.checked })}
                    className="accent-amber-400"
                  />
                  <span>追问胶囊</span>
                </label>
              </div>
            </section>

            <div className="border-t border-zinc-800" />

            {/* 人物光影与位置 */}
            <section className="space-y-2.5 text-[11px] text-zinc-400">
              <h3 className="text-xs font-bold text-zinc-300">人物位置与轮廓背光</h3>

              <label className="flex justify-between">
                <span>人物大小缩放</span>
                <span className="text-zinc-200 font-mono">
                  {state.subjectScale.toFixed(2)}×
                </span>
              </label>
              <input
                type="range"
                min={0.35}
                max={2.4}
                step={0.02}
                value={state.subjectScale}
                onChange={(e) => onUpdate({ subjectScale: parseFloat(e.target.value) })}
                className="w-full accent-amber-400"
              />

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="flex justify-between mb-1">
                    <span>左右偏移</span>
                    <span className="text-zinc-200">{state.subjectOffsetX}</span>
                  </label>
                  <input
                    type="range"
                    min={-500}
                    max={500}
                    step={5}
                    value={state.subjectOffsetX}
                    onChange={(e) =>
                      onUpdate({ subjectOffsetX: parseInt(e.target.value, 10) })
                    }
                    className="w-full accent-amber-400"
                  />
                </div>
                <div>
                  <label className="flex justify-between mb-1">
                    <span>上下偏移</span>
                    <span className="text-zinc-200">{state.subjectOffsetY}</span>
                  </label>
                  <input
                    type="range"
                    min={-500}
                    max={500}
                    step={5}
                    value={state.subjectOffsetY}
                    onChange={(e) =>
                      onUpdate({ subjectOffsetY: parseInt(e.target.value, 10) })
                    }
                    className="w-full accent-amber-400"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-1.5 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={state.rimLightEnabled}
                    onChange={(e) => onUpdate({ rimLightEnabled: e.target.checked })}
                    className="accent-amber-400"
                  />
                  <span>人物轮廓背光</span>
                </label>
                <input
                  type="color"
                  value={state.rimLightColor}
                  onChange={(e) => onUpdate({ rimLightColor: e.target.value })}
                  className="w-6 h-5 rounded bg-transparent border-0 cursor-pointer"
                />
              </div>

              <label className="flex justify-between">
                <span>人物提亮</span>
                <span className="text-zinc-200 font-mono">
                  {Math.round(state.subjectBrightness * 100)}%
                </span>
              </label>
              <input
                type="range"
                min={0.8}
                max={1.3}
                step={0.02}
                value={state.subjectBrightness}
                onChange={(e) =>
                  onUpdate({ subjectBrightness: parseFloat(e.target.value) })
                }
                className="w-full accent-amber-400"
              />

              <label className="flex justify-between">
                <span>底部融底渐变</span>
                <span className="text-zinc-200 font-mono">
                  {Math.round(state.bottomFadeStrength * 100)}%
                </span>
              </label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={state.bottomFadeStrength}
                onChange={(e) =>
                  onUpdate({ bottomFadeStrength: parseFloat(e.target.value) })
                }
                className="w-full accent-amber-400"
              />

              {state.secondaryUrl && (
                <div className="mt-2 p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2">
                  <div className="text-xs font-semibold text-zinc-300">
                    副人物 / 道具调节
                  </div>
                  <label className="flex justify-between">
                    <span>缩放 / 水平位移</span>
                    <span>
                      {state.secondaryScale.toFixed(2)}× / {state.secondaryOffsetX}px
                    </span>
                  </label>
                  <input
                    type="range"
                    min={0.3}
                    max={2.2}
                    step={0.02}
                    value={state.secondaryScale}
                    onChange={(e) =>
                      onUpdate({ secondaryScale: parseFloat(e.target.value) })
                    }
                    className="w-full accent-amber-400"
                  />
                  <input
                    type="range"
                    min={-500}
                    max={500}
                    step={5}
                    value={state.secondaryOffsetX}
                    onChange={(e) =>
                      onUpdate({ secondaryOffsetX: parseInt(e.target.value, 10) })
                    }
                    className="w-full accent-amber-400"
                  />
                  <label className="flex items-center gap-1.5 text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={state.secondaryDesaturate}
                      onChange={(e) =>
                        onUpdate({ secondaryDesaturate: e.target.checked })
                      }
                      className="accent-amber-400"
                    />
                    <span>大佬电影暗调压低饱和</span>
                  </label>
                </div>
              )}
            </section>

            <div className="border-t border-zinc-800" />

            {/* 背景底图模式 */}
            <section className="space-y-2.5 text-[11px] text-zinc-400 pb-4">
              <h3 className="text-xs font-bold text-zinc-300">背景模式与氛围</h3>

              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['procedural', '模板内置'],
                    ['custom', '自定义图'],
                    ['ai-bg', 'AI底图'],
                  ] as Array<[BackgroundMode, string]>
                ).map(([m, lbl]) => (
                  <button
                    key={m}
                    onClick={() => onUpdate({ bgMode: m })}
                    className={`py-1.5 rounded-lg text-xs border transition ${
                      state.bgMode === m
                        ? 'bg-zinc-200 text-zinc-950 font-bold border-zinc-200'
                        : 'bg-zinc-950 text-zinc-300 border-zinc-800'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <input
                ref={bgInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onUploadCustomBg(f);
                  e.target.value = '';
                }}
              />
              <button
                onClick={() => bgInputRef.current?.click()}
                className="w-full py-1.5 px-2.5 rounded-lg text-xs bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 flex items-center justify-center gap-1.5"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>{state.customBgUrl ? '更换自定义背景图' : '上传新闻/实拍背景图'}</span>
              </button>

              <label className="flex justify-between">
                <span>背景压暗（提字对比度）</span>
                <span className="text-zinc-200 font-mono">
                  {Math.round(state.bgDimStrength * 100)}%
                </span>
              </label>
              <input
                type="range"
                min={0}
                max={0.85}
                step={0.05}
                value={state.bgDimStrength}
                onChange={(e) => onUpdate({ bgDimStrength: parseFloat(e.target.value) })}
                className="w-full accent-amber-400"
              />

              <label className="flex items-center gap-1.5 text-xs text-zinc-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={state.bgDecorPattern}
                  onChange={(e) => onUpdate({ bgDecorPattern: e.target.checked })}
                  className="accent-amber-400"
                />
                <span>绘制模板商业装饰纹理（K线/经纬/HUD）</span>
              </label>
            </section>
          </>
        ) : (
          /* AI 大片 & 三方 API 面板 */
          <div className="space-y-4 pb-4">
            <div className="p-2.5 rounded-xl bg-amber-400/10 border border-amber-400/25 text-[11px] text-amber-200 leading-relaxed">
              <strong>双引擎说明：</strong>推荐使用「AI 电影背景 + Canvas 精准中文排版」，既拥有电影级实景质感，又保证中文字体 100% 锐利不乱码。
            </div>

            {/* 生成模式 */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-300 block">生成方式</label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => setAiMode('ai-bg')}
                  className={`py-2 px-2 rounded-lg text-xs border transition ${
                    aiMode === 'ai-bg'
                      ? 'bg-amber-400 text-zinc-950 font-bold border-amber-400'
                      : 'bg-zinc-950 text-zinc-300 border-zinc-800'
                  }`}
                >
                  AI 大片底图（推荐）
                </button>
                <button
                  onClick={() => setAiMode('ai-full')}
                  className={`py-2 px-2 rounded-lg text-xs border transition ${
                    aiMode === 'ai-full'
                      ? 'bg-amber-400 text-zinc-950 font-bold border-amber-400'
                      : 'bg-zinc-950 text-zinc-300 border-zinc-800'
                  }`}
                >
                  AI 人物整图重绘
                </button>
              </div>
            </div>

            {/* 三方 API 协议选择 */}
            <div className="space-y-2.5 p-3 rounded-xl bg-zinc-950 border border-zinc-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-200 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                  三方生图 API 接口配置
                </span>
                {aiCfg.apiKey && (
                  <button
                    onClick={() => setAiCfg(clearAiConfigKey())}
                    className="text-[11px] text-zinc-500 hover:text-rose-400 flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" /> 清空密钥
                  </button>
                )}
              </div>

              <div>
                <label className="text-[11px] text-zinc-400 block mb-1">接口协议</label>
                <select
                  value={aiCfg.provider}
                  onChange={(e) => {
                    const p = e.target.value as AiProviderType;
                    const preset = PROVIDER_PRESETS[p];
                    updateAiCfg({
                      provider: p,
                      baseUrl: preset.defaultUrl,
                      model: preset.defaultModel,
                    });
                  }}
                  className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-amber-400"
                >
                  {Object.entries(PROVIDER_PRESETS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-zinc-500 mt-1">
                  {PROVIDER_PRESETS[aiCfg.provider].hint}
                </p>
              </div>

              <div>
                <label className="text-[11px] text-zinc-400 block mb-1">
                  Base URL / 接口地址
                </label>
                <input
                  type="text"
                  value={aiCfg.baseUrl}
                  onChange={(e) => updateAiCfg({ baseUrl: e.target.value })}
                  className="w-full rounded-lg bg-zinc-900 border border-zinc-800 focus:border-amber-400 px-2.5 py-1.5 text-xs text-zinc-200 font-mono focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] text-zinc-400 block mb-1">
                  API Key（仅存本机浏览器）
                </label>
                <input
                  type="password"
                  value={aiCfg.apiKey}
                  onChange={(e) => updateAiCfg({ apiKey: e.target.value })}
                  placeholder="sk-... 或 AIza..."
                  className="w-full rounded-lg bg-zinc-900 border border-zinc-800 focus:border-amber-400 px-2.5 py-1.5 text-xs text-zinc-200 font-mono focus:outline-none"
                />
              </div>

              {aiCfg.provider !== 'custom-webhook' ? (
                <div>
                  <label className="text-[11px] text-zinc-400 block mb-1">模型名称</label>
                  <input
                    type="text"
                    value={aiCfg.model}
                    onChange={(e) => updateAiCfg({ model: e.target.value })}
                    className="w-full rounded-lg bg-zinc-900 border border-zinc-800 focus:border-amber-400 px-2.5 py-1.5 text-xs text-zinc-200 font-mono focus:outline-none"
                  />
                </div>
              ) : (
                <div className="space-y-2 pt-1">
                  <div>
                    <label className="text-[11px] text-zinc-400 block mb-1">
                      自定义 Headers (JSON)
                    </label>
                    <textarea
                      rows={2}
                      value={aiCfg.customHeadersJson}
                      onChange={(e) => updateAiCfg({ customHeadersJson: e.target.value })}
                      className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2 py-1 text-[11px] font-mono text-zinc-200"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-zinc-400 block mb-1">
                      请求体模板（可用 {'{{prompt}}'} {'{{aspectRatio}}'} {'{{width}}'}）
                    </label>
                    <textarea
                      rows={4}
                      value={aiCfg.customBodyTemplate}
                      onChange={(e) => updateAiCfg({ customBodyTemplate: e.target.value })}
                      className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2 py-1 text-[11px] font-mono text-zinc-200"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-zinc-400 block mb-1">
                      返回图片字段路径（点分路径）
                    </label>
                    <input
                      type="text"
                      value={aiCfg.customResponsePath}
                      onChange={(e) => updateAiCfg({ customResponsePath: e.target.value })}
                      className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1 text-[11px] font-mono text-zinc-200"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* 实时 Prompt 预览与一键调用 */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-zinc-300">
                  自动生成生图提示词 (Prompt)
                </label>
                {customPrompt && (
                  <button
                    onClick={() => setCustomPrompt('')}
                    className="text-[11px] text-amber-400 hover:underline"
                  >
                    恢复自动同步
                  </button>
                )}
              </div>
              <textarea
                rows={4}
                value={effectivePrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 focus:border-amber-400 p-2.5 text-[11px] text-zinc-300 leading-relaxed focus:outline-none"
              />

              <button
                onClick={handleRunAiApi}
                disabled={isGenerating}
                className="w-full py-2.5 px-3 rounded-xl text-xs font-bold bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-105 text-zinc-950 flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/20 disabled:opacity-50"
              >
                <Wand2 className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
                <span>{isGenerating ? '正在调用三方接口生图...' : '立即调用三方 API 生成'}</span>
              </button>

              {aiStatus && (
                <div
                  className={`p-2.5 rounded-xl text-[11px] leading-relaxed border ${
                    aiStatus.type === 'ok'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  }`}
                >
                  {aiStatus.text}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={() => handleCopy('prompt')}
                  className="py-1.5 px-2 rounded-lg text-[11px] bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 flex items-center justify-center gap-1"
                >
                  {copiedKey === 'prompt' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>复制 Prompt</span>
                </button>
                <button
                  onClick={() => handleCopy('recipe')}
                  className="py-1.5 px-2 rounded-lg text-[11px] bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 flex items-center justify-center gap-1"
                >
                  {copiedKey === 'recipe' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>复制 Skill 配方</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
