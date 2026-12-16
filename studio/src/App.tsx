import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AgentTakeoverModal } from './components/AgentTakeoverModal';
import { CanvasStage } from './components/CanvasStage';
import { LeftPanel } from './components/LeftPanel';
import { RightPanel } from './components/RightPanel';
import { TopBar } from './components/TopBar';
import { TEMPLATES, TEMPLATE_MAP } from './data/templates';
import {
  AgentLogItem,
  AspectRatioKey,
  CardStyleVariant,
  CoverCard,
  CoverState,
  ElementTransform,
  InteractiveLayerId,
  LayerBounds,
  StudioCommand,
  TemplateConfig,
  TemplateId,
} from './types/cover';
import {
  BridgeSettings,
  buildTakeoverPrompt,
  getStudioCapabilities,
  loadBridgeSettings,
  saveBridgeSettings,
} from './utils/agentTakeover';
import { buildAiPrompt } from './utils/aiPromptBuilder';
import {
  RemovalProgress,
  runLocalBackgroundRemoval,
} from './utils/backgroundRemoval';
import {
  HardwarePreference,
  HardwareProfile,
  detectHardwareProfile,
  loadHardwarePreference,
  saveHardwarePreference,
} from './utils/hardwareProfile';
import {
  exportAllRatiosZip,
  exportSingleCover,
  renderCoverToDataUrl,
} from './utils/coverRenderer';
import { parseTitleSmart } from './utils/titleParser';

const ZERO_TF: ElementTransform = { offsetX: 0, offsetY: 0, scale: 1, rotate: 0 };

function createInitialState(): CoverState {
  const t = TEMPLATES[0];
  return {
    aspectRatio: '3:4',
    templateId: t.id,
    showSafeZones: false,
    layoutFlip: false,

    rawTitleInput: t.demoRawTitle,
    line1: t.demoLine1,
    line2: t.demoLine2,
    enSubtitle: t.demoEnSubtitle,
    highlightWords: t.demoHighlightWords,
    badgeText: t.demoBadgeText,
    showBadge: true,
    showEnSubtitle: true,

    fontStyle: t.defaultFontStyle,
    titleScale: 1,
    tiltDeg: t.defaultTiltDeg,
    titleOffsetX: 0,
    titleOffsetY: 0,
    primaryColor: t.primaryColor,
    highlightTop: t.highlightTop,
    highlightBottom: t.highlightBottom,
    strokeColor: t.strokeColor,
    strokeWidth: 8,
    badgeBg: t.badgeBg,
    badgeTextColor: t.badgeTextColor,

    enSubtitleTransform: { ...ZERO_TF },
    enSubtitleColor: '',
    line1Transform: { ...ZERO_TF },
    line1Color: '',
    line2Transform: { ...ZERO_TF },
    line2Color: '',
    badgeTransform: { ...ZERO_TF },
    badgeBorderRadius: 12,
    badgeBorderColor: 'transparent',

    cards: [],

    subjectOriginalUrl: null,
    subjectCutoutUrl: null,
    useCutout: t.defaultUseCutout,
    subjectScale: 1,
    subjectOffsetX: 0,
    subjectOffsetY: 0,
    subjectBrightness: 1.04,
    subjectContrast: 1.05,
    rimLightEnabled: true,
    rimLightColor: t.rimLightColor,
    rimLightStrength: 22,
    bottomFadeStrength: 0.45,

    secondaryUrl: null,
    secondaryScale: 1,
    secondaryOffsetX: 0,
    secondaryOffsetY: 0,
    secondaryDesaturate: true,
    secondaryOpacity: 0.92,

    bgMode: 'procedural',
    customBgUrl: null,
    aiGeneratedUrl: null,
    bgBaseColor: t.bgBaseColor,
    bgAccentColor: t.bgAccentColor,
    bgDimStrength: 0.15,
    bgVignetteStrength: 0.55,
    bgDecorPattern: true,
    bgSeed: 1,
  };
}

export function App() {
  const [state, setState] = useState<CoverState>(createInitialState);
  const [selectedLayer, setSelectedLayer] = useState<InteractiveLayerId | null>(null);
  const [boundsList, setBoundsList] = useState<LayerBounds[]>([]);
  const [cutoutProgress, setCutoutProgress] = useState<RemovalProgress | null>(null);
  const [exportFormat, setExportFormat] = useState<'png' | 'jpeg'>('png');
  const [isExporting, setIsExporting] = useState(false);

  // AI 接管状态
  const [bridgeSettings, setBridgeSettings] = useState<BridgeSettings>(() =>
    loadBridgeSettings()
  );
  const [bridgeConnected, setBridgeConnected] = useState(false);
  const [activeAgentName, setActiveAgentName] = useState('');
  const [takeoverModalOpen, setTakeoverModalOpen] = useState(false);
  const [agentLogs, setAgentLogs] = useState<AgentLogItem[]>([]);
  const [hardwarePref, setHardwarePref] = useState<HardwarePreference>(() =>
    loadHardwarePreference()
  );
  const [hardwareProfile, setHardwareProfile] = useState<HardwareProfile | null>(null);

  const stateRef = useRef(state);
  const boundsRef = useRef(boundsList);
  const hardwareRef = useRef(hardwareProfile);
  const hardwarePrefRef = useRef(hardwarePref);
  stateRef.current = state;
  boundsRef.current = boundsList;
  hardwareRef.current = hardwareProfile;
  hardwarePrefRef.current = hardwarePref;

  useEffect(() => {
    let active = true;
    detectHardwareProfile(hardwarePref).then((profile) => {
      if (active) setHardwareProfile(profile);
    });
    return () => {
      active = false;
    };
  }, [hardwarePref]);

  const pushAgentLog = useCallback(
    (source: string, summary: string, ok = true) => {
      const now = new Date();
      const time = now.toTimeString().slice(0, 8);
      setAgentLogs((prev) => [
        {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          time,
          source,
          summary,
          ok,
        },
        ...prev.slice(0, 29),
      ]);
    },
    []
  );

  const updateFields = useCallback((patch: Partial<CoverState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  }, []);

  const applyTemplateToState = (
    prev: CoverState,
    tpl: TemplateConfig,
    keepUserText = true
  ): CoverState => {
    const isUserDefaultText = TEMPLATES.some(
      (x) => x.demoRawTitle === prev.rawTitleInput
    );
    const useDemoText = !keepUserText || isUserDefaultText;
    return {
      ...prev,
      templateId: tpl.id,
      fontStyle: tpl.defaultFontStyle,
      tiltDeg: tpl.defaultTiltDeg,
      useCutout: tpl.defaultUseCutout,
      primaryColor: tpl.primaryColor,
      highlightTop: tpl.highlightTop,
      highlightBottom: tpl.highlightBottom,
      strokeColor: tpl.strokeColor,
      rimLightColor: tpl.rimLightColor,
      badgeBg: tpl.badgeBg,
      badgeTextColor: tpl.badgeTextColor,
      bgBaseColor: tpl.bgBaseColor,
      bgAccentColor: tpl.bgAccentColor,
      bgDimStrength: tpl.id === 'T08' || tpl.id === 'T09' ? 0.05 : 0.15,
      ...(useDemoText
        ? {
            rawTitleInput: tpl.demoRawTitle,
            line1: tpl.demoLine1,
            line2: tpl.demoLine2,
            enSubtitle: tpl.demoEnSubtitle,
            highlightWords: tpl.demoHighlightWords,
            badgeText: tpl.demoBadgeText,
          }
        : {}),
    };
  };

  const applyTemplate = (tpl: TemplateConfig, keepUserText = true) => {
    setState((prev) => applyTemplateToState(prev, tpl, keepUserText));
  };

  const runCutoutForUrl = useCallback(async (targetUrl: string) => {
    try {
      const cutoutUrl = await runLocalBackgroundRemoval(
        targetUrl,
        (p) => setCutoutProgress(p),
        hardwarePrefRef.current
      );
      setState((prev) => ({
        ...prev,
        subjectCutoutUrl: cutoutUrl,
        useCutout: true,
      }));
      setTimeout(() => setCutoutProgress(null), 2200);
    } catch (err) {
      setCutoutProgress({
        stage: 'error',
        message:
          '本地抠图加载失败（可直接使用透明PNG或切为实拍整图）：' +
          (err instanceof Error ? err.message : String(err)),
        percent: 100,
      });
    }
  }, []);

  const handleUploadSubject = async (file: File) => {
    const objUrl = URL.createObjectURL(file);
    setState((prev) => ({
      ...prev,
      subjectOriginalUrl: objUrl,
      subjectCutoutUrl: null,
    }));
    if (stateRef.current.useCutout) {
      await runCutoutForUrl(objUrl);
    }
  };

  const handleTriggerCutout = async () => {
    if (!state.subjectOriginalUrl) return;
    await runCutoutForUrl(state.subjectOriginalUrl);
  };

  const handleUploadSecondary = (file: File) => {
    const url = URL.createObjectURL(file);
    updateFields({ secondaryUrl: url });
  };

  const handleUploadCustomBg = (file: File) => {
    const url = URL.createObjectURL(file);
    updateFields({ customBgUrl: url, bgMode: 'custom' });
  };

  const handleSmartParseTitle = () => {
    if (!state.rawTitleInput.trim()) return;
    const parsed = parseTitleSmart(state.rawTitleInput);
    const tpl = TEMPLATES.find((t) => t.id === parsed.recommendedTemplate) || TEMPLATES[0];
    setState((prev) => ({
      ...prev,
      line1: parsed.line1,
      line2: parsed.line2,
      highlightWords: parsed.highlightWords,
      enSubtitle: parsed.enSubtitle,
      badgeText: parsed.badgeText,
      templateId: tpl.id,
      fontStyle: tpl.defaultFontStyle,
      tiltDeg: tpl.defaultTiltDeg,
      primaryColor: tpl.primaryColor,
      highlightTop: tpl.highlightTop,
      highlightBottom: tpl.highlightBottom,
      strokeColor: tpl.strokeColor,
      rimLightColor: tpl.rimLightColor,
      badgeBg: tpl.badgeBg,
      badgeTextColor: tpl.badgeTextColor,
      bgBaseColor: tpl.bgBaseColor,
      bgAccentColor: tpl.bgAccentColor,
    }));
  };

  // 核心 AI 接管指令执行引擎
  const executeStudioCommand = useCallback(
    async (cmd: StudioCommand): Promise<{
      ok: boolean;
      result?: unknown;
      state?: CoverState;
      bounds?: LayerBounds[];
      error?: string;
    }> => {
      const source = cmd.source || 'AI';
      const p = (cmd.payload || {}) as Record<string, unknown>;
      let nextState = stateRef.current;

      try {
        switch (cmd.type) {
          case 'HANDSHAKE': {
            const agentName = String(p.agentName || source || '桌面AI模型');
            setActiveAgentName(agentName);
            pushAgentLog(agentName, '已通过接管口令握手接入工作台');
            break;
          }

          case 'PATCH_STATE': {
            nextState = { ...nextState, ...(p as Partial<CoverState>) };
            setState(nextState);
            pushAgentLog(source, '更新画布局部参数');
            break;
          }

          case 'SET_ASPECT_RATIO': {
            const r = p.aspectRatio as AspectRatioKey;
            if (!['3:4', '16:9', '4:3', '9:16'].includes(r)) {
              throw new Error(`不支持的画幅: ${String(r)}`);
            }
            nextState = { ...nextState, aspectRatio: r };
            setState(nextState);
            pushAgentLog(source, `切换画幅为 ${r}`);
            break;
          }

          case 'SET_TEMPLATE': {
            const tid = p.templateId as TemplateId;
            const tpl = TEMPLATE_MAP[tid];
            if (!tpl) throw new Error(`未知模板 ID: ${String(tid)}`);
            nextState = applyTemplateToState(
              nextState,
              tpl,
              p.keepUserText !== false
            );
            setState(nextState);
            pushAgentLog(source, `切换模板 ${tpl.id} ${tpl.shortName}`);
            break;
          }

          case 'SMART_PARSE_TITLE': {
            const raw = String(p.rawTitle || nextState.rawTitleInput || '');
            const parsed = parseTitleSmart(raw);
            const tpl = TEMPLATE_MAP[parsed.recommendedTemplate];
            nextState = {
              ...applyTemplateToState(nextState, tpl, true),
              rawTitleInput: raw,
              line1: parsed.line1,
              line2: parsed.line2,
              highlightWords: parsed.highlightWords,
              enSubtitle: parsed.enSubtitle,
              badgeText: parsed.badgeText,
            };
            setState(nextState);
            pushAgentLog(source, `智能重构标题「${parsed.line1} ${parsed.line2}」`);
            break;
          }

          case 'SET_COVER': {
            if (p.rawTitle && p.smartParse) {
              const raw = String(p.rawTitle);
              const parsed = parseTitleSmart(raw);
              const tpl =
                TEMPLATE_MAP[(p.templateId as TemplateId) || parsed.recommendedTemplate] ||
                TEMPLATES[0];
              nextState = {
                ...applyTemplateToState(nextState, tpl, true),
                rawTitleInput: raw,
                line1: parsed.line1,
                line2: parsed.line2,
                highlightWords: parsed.highlightWords,
                enSubtitle: parsed.enSubtitle,
                badgeText: parsed.badgeText,
              };
            } else if (p.templateId && TEMPLATE_MAP[p.templateId as TemplateId]) {
              nextState = applyTemplateToState(
                nextState,
                TEMPLATE_MAP[p.templateId as TemplateId],
                true
              );
            }
            const overrides: Partial<CoverState> = {};
            if (p.aspectRatio) overrides.aspectRatio = p.aspectRatio as AspectRatioKey;
            if (p.rawTitle !== undefined) overrides.rawTitleInput = String(p.rawTitle);
            if (p.line1 !== undefined) overrides.line1 = String(p.line1);
            if (p.line2 !== undefined) overrides.line2 = String(p.line2);
            if (p.enSubtitle !== undefined) overrides.enSubtitle = String(p.enSubtitle);
            if (p.badgeText !== undefined) overrides.badgeText = String(p.badgeText);
            if (p.highlightWords !== undefined)
              overrides.highlightWords = String(p.highlightWords);
            if (p.fontStyle !== undefined)
              overrides.fontStyle = p.fontStyle as CoverState['fontStyle'];
            nextState = { ...nextState, ...overrides };
            setState(nextState);
            pushAgentLog(source, `设置封面「${nextState.line1} ${nextState.line2}」`);
            break;
          }

          case 'ADJUST_ELEMENT': {
            const layerId = String(p.layerId || '') as InteractiveLayerId;
            if (!layerId) throw new Error('缺少 layerId');

            const applyTf = (cur: ElementTransform): ElementTransform => ({
              offsetX: p.offsetX !== undefined ? Number(p.offsetX) : cur.offsetX,
              offsetY: p.offsetY !== undefined ? Number(p.offsetY) : cur.offsetY,
              scale: p.scale !== undefined ? Number(p.scale) : cur.scale,
              rotate: p.rotate !== undefined ? Number(p.rotate) : cur.rotate,
            });

            if (layerId === 'enSubtitle') {
              nextState = {
                ...nextState,
                enSubtitleTransform: applyTf(nextState.enSubtitleTransform),
                ...(p.text !== undefined ? { enSubtitle: String(p.text) } : {}),
                ...(p.color !== undefined ? { enSubtitleColor: String(p.color) } : {}),
              };
            } else if (layerId === 'line1') {
              nextState = {
                ...nextState,
                line1Transform: applyTf(nextState.line1Transform),
                ...(p.text !== undefined ? { line1: String(p.text) } : {}),
                ...(p.color !== undefined ? { line1Color: String(p.color) } : {}),
              };
            } else if (layerId === 'line2') {
              nextState = {
                ...nextState,
                line2Transform: applyTf(nextState.line2Transform),
                ...(p.text !== undefined ? { line2: String(p.text) } : {}),
                ...(p.color !== undefined ? { line2Color: String(p.color) } : {}),
              };
            } else if (layerId === 'badge') {
              nextState = {
                ...nextState,
                badgeTransform: applyTf(nextState.badgeTransform),
                ...(p.text !== undefined ? { badgeText: String(p.text) } : {}),
                ...(p.bgColor !== undefined ? { badgeBg: String(p.bgColor) } : {}),
                ...(p.color !== undefined ? { badgeTextColor: String(p.color) } : {}),
                ...(p.borderColor !== undefined
                  ? { badgeBorderColor: String(p.borderColor) }
                  : {}),
                ...(p.borderRadius !== undefined
                  ? { badgeBorderRadius: Number(p.borderRadius) }
                  : {}),
              };
            } else if (layerId === 'subject') {
              nextState = {
                ...nextState,
                ...(p.offsetX !== undefined ? { subjectOffsetX: Number(p.offsetX) } : {}),
                ...(p.offsetY !== undefined ? { subjectOffsetY: Number(p.offsetY) } : {}),
                ...(p.scale !== undefined ? { subjectScale: Number(p.scale) } : {}),
              };
            } else if (layerId === 'secondary') {
              nextState = {
                ...nextState,
                ...(p.offsetX !== undefined ? { secondaryOffsetX: Number(p.offsetX) } : {}),
                ...(p.offsetY !== undefined ? { secondaryOffsetY: Number(p.offsetY) } : {}),
                ...(p.scale !== undefined ? { secondaryScale: Number(p.scale) } : {}),
              };
            } else if (layerId.startsWith('card:')) {
              const cid = layerId.slice(5);
              nextState = {
                ...nextState,
                cards: nextState.cards.map((c) =>
                  c.id === cid
                    ? {
                        ...c,
                        ...(p.offsetX !== undefined ? { offsetX: Number(p.offsetX) } : {}),
                        ...(p.offsetY !== undefined ? { offsetY: Number(p.offsetY) } : {}),
                        ...(p.scale !== undefined ? { scale: Number(p.scale) } : {}),
                        ...(p.rotate !== undefined ? { rotate: Number(p.rotate) } : {}),
                        ...(p.text !== undefined ? { text: String(p.text) } : {}),
                        ...(p.subText !== undefined ? { subText: String(p.subText) } : {}),
                        ...(p.color !== undefined ? { textColor: String(p.color) } : {}),
                        ...(p.bgColor !== undefined ? { bgColor: String(p.bgColor) } : {}),
                        ...(p.borderColor !== undefined
                          ? { borderColor: String(p.borderColor) }
                          : {}),
                        ...(p.borderRadius !== undefined
                          ? { borderRadius: Number(p.borderRadius) }
                          : {}),
                      }
                    : c
                ),
              };
            } else {
              throw new Error(`未知元素 ID: ${layerId}`);
            }
            setState(nextState);
            setSelectedLayer(layerId);
            pushAgentLog(source, `精细调节元素 ${layerId}`);
            break;
          }

          case 'ADD_CARD': {
            const variant = (p.styleVariant as CardStyleVariant) || 'note';
            const id = String(p.id || `${Date.now().toString(36)}_${nextState.cards.length}`);
            const newCard: CoverCard = {
              id,
              text: String(p.text || '关键看点'),
              subText: String(p.subText ?? (variant === 'pill' ? '' : '重点标签')),
              styleVariant: variant,
              offsetX: p.offsetX !== undefined ? Number(p.offsetX) : 0,
              offsetY: p.offsetY !== undefined ? Number(p.offsetY) : 60,
              scale: p.scale !== undefined ? Number(p.scale) : 1,
              rotate: p.rotate !== undefined ? Number(p.rotate) : 0,
              bgColor: String(p.bgColor || (variant === 'pill' ? '#DC2626' : '#18181B')),
              textColor: String(p.textColor || '#FFFFFF'),
              borderColor: String(p.borderColor || '#F59E0B'),
              borderRadius:
                p.borderRadius !== undefined
                  ? Number(p.borderRadius)
                  : variant === 'pill'
                  ? 99
                  : 16,
              opacity: p.opacity !== undefined ? Number(p.opacity) : 0.96,
            };
            nextState = { ...nextState, cards: [...nextState.cards, newCard] };
            setState(nextState);
            setSelectedLayer(`card:${id}`);
            pushAgentLog(source, `添加卡片「${newCard.text}」`);
            return {
              ok: true,
              result: { cardId: id },
              state: nextState,
              bounds: boundsRef.current,
            };
          }

          case 'UPDATE_CARD': {
            const cid = String(p.id || '');
            nextState = {
              ...nextState,
              cards: nextState.cards.map((c) =>
                c.id === cid ? { ...c, ...(p as Partial<CoverCard>) } : c
              ),
            };
            setState(nextState);
            pushAgentLog(source, `更新卡片 ${cid}`);
            break;
          }

          case 'REMOVE_CARD': {
            const cid = String(p.id || '');
            nextState = {
              ...nextState,
              cards: nextState.cards.filter((c) => c.id !== cid),
            };
            setState(nextState);
            pushAgentLog(source, `移除卡片 ${cid}`);
            break;
          }

          case 'SET_IMAGE': {
            const target = String(p.target || 'subject');
            const imgUrl = String(p.url || '');
            if (!imgUrl) throw new Error('缺少图片 url / localPath / remoteUrl');
            if (target === 'ai-bg') {
              nextState = {
                ...nextState,
                aiGeneratedUrl: imgUrl,
                bgMode: 'ai-bg',
              };
              setState(nextState);
              pushAgentLog(source, '云端注入 AI 电影底图');
            } else if (target === 'ai-full') {
              nextState = {
                ...nextState,
                aiGeneratedUrl: imgUrl,
                bgMode: 'ai-full',
              };
              setState(nextState);
              pushAgentLog(source, '云端注入 AI 整图大片');
            } else if (target === 'subject-cutout') {
              nextState = {
                ...nextState,
                subjectCutoutUrl: imgUrl,
                subjectOriginalUrl: nextState.subjectOriginalUrl || imgUrl,
                useCutout: true,
              };
              setState(nextState);
              pushAgentLog(source, '云端注入透明抠像人像');
            } else if (target === 'subject') {
              nextState = {
                ...nextState,
                subjectOriginalUrl: imgUrl,
                subjectCutoutUrl: null,
              };
              setState(nextState);
              if (p.runCutout) {
                void runCutoutForUrl(imgUrl);
              }
              pushAgentLog(source, '注入主人物照片');
            } else if (target === 'secondary') {
              nextState = { ...nextState, secondaryUrl: imgUrl };
              setState(nextState);
              pushAgentLog(source, '注入副人物 / 道具图片');
            } else if (target === 'background') {
              nextState = { ...nextState, customBgUrl: imgUrl, bgMode: 'custom' };
              setState(nextState);
              pushAgentLog(source, '注入自定义背景图片');
            } else {
              throw new Error(`不支持的图像目标 target: ${target}`);
            }
            break;
          }

          case 'RESET_LAYOUT': {
            nextState = {
              ...nextState,
              titleOffsetX: 0,
              titleOffsetY: 0,
              titleScale: 1,
              enSubtitleTransform: { ...ZERO_TF },
              line1Transform: { ...ZERO_TF },
              line2Transform: { ...ZERO_TF },
              badgeTransform: { ...ZERO_TF },
              subjectOffsetX: 0,
              subjectOffsetY: 0,
              subjectScale: 1,
              secondaryOffsetX: 0,
              secondaryOffsetY: 0,
              secondaryScale: 1,
            };
            setState(nextState);
            pushAgentLog(source, '重置全部图层位置与缩放');
            break;
          }

          case 'EXPORT_IMAGE': {
            const ratio = (p.aspectRatio as AspectRatioKey) || nextState.aspectRatio;
            const fmt = (p.format as 'png' | 'jpeg') || 'png';
            const dataUrl = await renderCoverToDataUrl(nextState, ratio, fmt);
            pushAgentLog(source, `导出 ${ratio} ${fmt.toUpperCase()} 成品图`);
            return {
              ok: true,
              result: { aspectRatio: ratio, format: fmt, dataUrl },
              state: nextState,
              bounds: boundsRef.current,
            };
          }

          default:
            throw new Error(`未知指令类型: ${String(cmd.type)}`);
        }

        stateRef.current = nextState;
        return {
          ok: true,
          state: nextState,
          bounds: boundsRef.current,
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        pushAgentLog(source, `指令失败: ${msg}`, false);
        return { ok: false, error: msg };
      }
    },
    [pushAgentLog, runCutoutForUrl]
  );

  // 挂载全局运行时接管对象 window.__HESHI_STUDIO_API__ 与 postMessage 监听
  useEffect(() => {
    window.__HESHI_STUDIO_API__ = {
      version: '2.0.0',
      name: '鹤诗的封面制作工坊',
      getState: () => stateRef.current,
      getBounds: () => boundsRef.current,
      getTemplates: () =>
        TEMPLATES.map((t) => ({ id: t.id, name: t.name, samples: t.samples })),
      getCapabilities: getStudioCapabilities,
      dispatchCommand: executeStudioCommand,
      setAspectRatio: (ratio) =>
        executeStudioCommand({
          type: 'SET_ASPECT_RATIO',
          source: 'JS_API',
          payload: { aspectRatio: ratio },
        }),
      exportImage: (ratio, format = 'png') =>
        renderCoverToDataUrl(stateRef.current, ratio, format),
    };

    const onMessage = async (ev: MessageEvent) => {
      if (!ev.data || ev.data.channel !== 'HESHI_STUDIO_AGENT') return;
      const res = await executeStudioCommand({
        ...ev.data.command,
        source: ev.data.command?.source || 'postMessage',
      });
      ev.source?.postMessage(
        {
          channel: 'HESHI_STUDIO_AGENT_RESPONSE',
          requestId: ev.data.requestId,
          ...res,
        },
        { targetOrigin: '*' }
      );
    };

    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      delete window.__HESHI_STUDIO_API__;
    };
  }, [executeStudioCommand]);

  // 双向连接本地 AI 接管网关 (127.0.0.1:5179)
  useEffect(() => {
    if (!bridgeSettings.enabled) {
      setBridgeConnected(false);
      return;
    }

    const base = bridgeSettings.bridgeUrl.replace(/\/+$/, '');
    let disposed = false;
    let es: EventSource | null = null;

    const handleBridgeCommand = async (rawCmd: StudioCommand) => {
      const res = await executeStudioCommand({
        ...rawCmd,
        source: rawCmd.source || 'Bridge',
      });
      if (rawCmd.id && !disposed) {
        fetch(`${base}/api/bridge/result`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: rawCmd.id, ...res }),
        }).catch(() => {});
      }
    };

    const connectSse = () => {
      try {
        es = new EventSource(`${base}/api/bridge/events`);
        es.addEventListener('connected', () => {
          if (!disposed) setBridgeConnected(true);
        });
        es.addEventListener('command', (ev) => {
          try {
            const cmd = JSON.parse((ev as MessageEvent).data) as StudioCommand;
            void handleBridgeCommand(cmd);
          } catch {
            // 忽略解析异常
          }
        });
        es.onerror = () => {
          if (!disposed) setBridgeConnected(false);
        };
      } catch {
        setBridgeConnected(false);
      }
    };

    connectSse();

    const syncHeartbeat = () => {
      const curState = stateRef.current;
      const curTpl = TEMPLATE_MAP[curState.templateId];
      fetch(`${base}/api/bridge/state`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          takeoverCode: bridgeSettings.takeoverCode,
          requireCode: bridgeSettings.requireCode,
          computeMode: bridgeSettings.computeMode,
          browserHardware: hardwareRef.current,
          currentTemplatePrompt: {
            id: curTpl.id,
            name: curTpl.name,
            aiBgPrompt: buildAiPrompt(curState, 'ai-bg'),
            aiFullPrompt: buildAiPrompt(curState, 'ai-full'),
          },
          state: curState,
          bounds: boundsRef.current,
          templates: TEMPLATES.map((t) => ({ id: t.id, name: t.name })),
        }),
      })
        .then((r) => r.json())
        .then((data) => {
          if (disposed) return;
          setBridgeConnected(true);
          setActiveAgentName(
            typeof data?.activeAgentName === 'string' ? data.activeAgentName : ''
          );
          if (Array.isArray(data?.commands)) {
            for (const c of data.commands) {
              void handleBridgeCommand(c);
            }
          }
        })
        .catch(() => {
          if (!disposed) setBridgeConnected(false);
        });
    };

    syncHeartbeat();
    const hbTimer = setInterval(syncHeartbeat, 1500);

    return () => {
      disposed = true;
      clearInterval(hbTimer);
      es?.close();
    };
  }, [
    bridgeSettings.enabled,
    bridgeSettings.bridgeUrl,
    bridgeSettings.takeoverCode,
    bridgeSettings.requireCode,
    bridgeSettings.computeMode,
    executeStudioCommand,
  ]);

  const handleExportSingle = async () => {
    setIsExporting(true);
    try {
      await exportSingleCover(state, exportFormat);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportAllZip = async () => {
    setIsExporting(true);
    try {
      await exportAllRatiosZip(
        state,
        ['3:4', '16:9', '4:3', '9:16'],
        exportFormat
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-zinc-950 text-zinc-100 overflow-hidden">
      <TopBar
        aspectRatio={state.aspectRatio}
        onAspectRatioChange={(r: AspectRatioKey) => updateFields({ aspectRatio: r })}
        showSafeZones={state.showSafeZones}
        onToggleSafeZones={() => updateFields({ showSafeZones: !state.showSafeZones })}
        exportFormat={exportFormat}
        onExportFormatChange={setExportFormat}
        onExportSingle={handleExportSingle}
        onExportAllZip={handleExportAllZip}
        isExporting={isExporting}
        takeoverEnabled={bridgeSettings.enabled}
        bridgeConnected={bridgeConnected}
        computeMode={bridgeSettings.computeMode}
        activeAgentName={activeAgentName}
        onCopyTakeoverPrompt={async () => {
          await navigator.clipboard.writeText(buildTakeoverPrompt(bridgeSettings));
        }}
        onOpenTakeoverModal={() => setTakeoverModalOpen(true)}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <LeftPanel
          state={state}
          selectedLayer={selectedLayer}
          onSelectLayer={setSelectedLayer}
          onUploadSubject={handleUploadSubject}
          onClearSubject={() => {
            setCutoutProgress(null);
            updateFields({ subjectOriginalUrl: null, subjectCutoutUrl: null });
          }}
          onTriggerCutout={handleTriggerCutout}
          cutoutProgress={cutoutProgress}
          onToggleUseCutout={(use) => updateFields({ useCutout: use })}
          hardwareProfile={hardwareProfile}
          hardwarePref={hardwarePref}
          onChangeHardwarePref={(pref) => {
            setHardwarePref(pref);
            saveHardwarePreference(pref);
          }}
          onUploadSecondary={handleUploadSecondary}
          onClearSecondary={() => updateFields({ secondaryUrl: null })}
          onUpdateFields={updateFields}
          onSmartParseTitle={handleSmartParseTitle}
          onSelectTemplate={(tpl) => applyTemplate(tpl, true)}
        />

        <CanvasStage
          state={state}
          selectedLayer={selectedLayer}
          onSelectLayer={setSelectedLayer}
          onBoundsChange={setBoundsList}
          onUpdateFields={updateFields}
          onFlipLayout={() => updateFields({ layoutFlip: !state.layoutFlip })}
          onShuffleBgSeed={() => updateFields({ bgSeed: state.bgSeed + 1 })}
          onExportSingle={handleExportSingle}
        />

        <RightPanel
          state={state}
          selectedLayer={selectedLayer}
          onSelectLayer={setSelectedLayer}
          onUpdate={updateFields}
          onUploadCustomBg={handleUploadCustomBg}
        />
      </div>

      <AgentTakeoverModal
        open={takeoverModalOpen}
        onClose={() => setTakeoverModalOpen(false)}
        settings={bridgeSettings}
        onUpdateSettings={(next) => {
          setBridgeSettings(next);
          saveBridgeSettings(next);
        }}
        bridgeConnected={bridgeConnected}
        activeAgentName={activeAgentName}
        logs={agentLogs}
        onClearLogs={() => setAgentLogs([])}
        onTestSelfCommand={() => {
          void executeStudioCommand({
            type: 'ADD_CARD',
            source: '自检测试',
            payload: {
              text: 'AI 接管接口已就绪',
              subText: '自检通过',
              styleVariant: 'stat',
              offsetX: -200,
              offsetY: 140,
            },
          });
        }}
      />
    </div>
  );
}

export default App;
