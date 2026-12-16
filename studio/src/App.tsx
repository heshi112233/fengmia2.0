import React, { useState } from 'react';
import { CanvasStage } from './components/CanvasStage';
import { LeftPanel } from './components/LeftPanel';
import { RightPanel } from './components/RightPanel';
import { TopBar } from './components/TopBar';
import { TEMPLATES } from './data/templates';
import { AspectRatioKey, CoverState, TemplateConfig } from './types/cover';
import {
  RemovalProgress,
  runLocalBackgroundRemoval,
} from './utils/backgroundRemoval';
import { exportAllRatiosZip, exportSingleCover } from './utils/coverRenderer';
import { parseTitleSmart } from './utils/titleParser';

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
  const [cutoutProgress, setCutoutProgress] = useState<RemovalProgress | null>(null);
  const [exportFormat, setExportFormat] = useState<'png' | 'jpeg'>('png');
  const [isExporting, setIsExporting] = useState(false);

  const updateFields = (patch: Partial<CoverState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  };

  const applyTemplate = (tpl: TemplateConfig, keepUserText = true) => {
    setState((prev) => {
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
    });
  };

  const handleUploadSubject = async (file: File) => {
    const objUrl = URL.createObjectURL(file);
    setState((prev) => ({
      ...prev,
      subjectOriginalUrl: objUrl,
      subjectCutoutUrl: null,
    }));
    // 若当前在抠图模式下，自动提示或立即启动本地 AI 抠图
    if (state.useCutout) {
      await runCutoutForUrl(objUrl);
    }
  };

  const runCutoutForUrl = async (targetUrl: string) => {
    try {
      const cutoutUrl = await runLocalBackgroundRemoval(targetUrl, (p) =>
        setCutoutProgress(p)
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
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <LeftPanel
          state={state}
          onUploadSubject={handleUploadSubject}
          onClearSubject={() => {
            setCutoutProgress(null);
            updateFields({ subjectOriginalUrl: null, subjectCutoutUrl: null });
          }}
          onTriggerCutout={handleTriggerCutout}
          cutoutProgress={cutoutProgress}
          onToggleUseCutout={(use) => updateFields({ useCutout: use })}
          onUploadSecondary={handleUploadSecondary}
          onClearSecondary={() => updateFields({ secondaryUrl: null })}
          onUpdateFields={updateFields}
          onSmartParseTitle={handleSmartParseTitle}
          onSelectTemplate={(tpl) => applyTemplate(tpl, true)}
        />

        <CanvasStage
          state={state}
          onUpdateFields={updateFields}
          onFlipLayout={() => updateFields({ layoutFlip: !state.layoutFlip })}
          onShuffleBgSeed={() => updateFields({ bgSeed: state.bgSeed + 1 })}
          onExportSingle={handleExportSingle}
        />

        <RightPanel
          state={state}
          onUpdate={updateFields}
          onUploadCustomBg={handleUploadCustomBg}
        />
      </div>
    </div>
  );
}

export default App;
