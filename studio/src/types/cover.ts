export type AspectRatioKey = '3:4' | '16:9' | '4:3' | '9:16';

export interface AspectRatioSpec {
  key: AspectRatioKey;
  label: string;
  subLabel: string;
  width: number;
  height: number;
  platformHint: string;
}

export const ASPECT_RATIOS: Record<AspectRatioKey, AspectRatioSpec> = {
  '3:4': {
    key: '3:4',
    label: '3:4 竖屏',
    subLabel: '1080×1440',
    width: 1080,
    height: 1440,
    platformHint: '抖音 / 小红书 / 视频号主页标准',
  },
  '16:9': {
    key: '16:9',
    label: '16:9 横屏',
    subLabel: '1920×1080',
    width: 1920,
    height: 1080,
    platformHint: 'B站 / YouTube / 西瓜横屏封面',
  },
  '4:3': {
    key: '4:3',
    label: '4:3 横屏',
    subLabel: '1600×1200',
    width: 1600,
    height: 1200,
    platformHint: 'B站推荐流双兼容（内置16:9安全带）',
  },
  '9:16': {
    key: '9:16',
    label: '9:16 全屏',
    subLabel: '1080×1920',
    width: 1080,
    height: 1920,
    platformHint: '抖音/快手全屏首帧与开屏封面',
  },
};

export type TemplateId =
  | 'T01'
  | 'T02'
  | 'T03'
  | 'T04'
  | 'T05'
  | 'T06'
  | 'T07'
  | 'T08'
  | 'T09'
  | 'T10'
  | 'T11'
  | 'T12';

export type TemplateGroup = 'all' | 'business' | 'tech' | 'bright' | 'editorial';

export type FontStyleType = 'heavy-sans' | 'brush' | 'editorial-serif';

export type ProceduralBgStyle =
  | 'macro-globe'
  | 'duel-boardroom'
  | 'capital-grid'
  | 'crash-kline'
  | 'cyber-hud'
  | 'noir-spotlight'
  | 'ink-clash'
  | 'bright-sky'
  | 'pop-sunburst'
  | 'brand-studio'
  | 'field-scrim'
  | 'salon-warm';

export interface TemplateConfig {
  id: TemplateId;
  name: string;
  shortName: string;
  group: Exclude<TemplateGroup, 'all'>;
  sharePercent: number;
  samples: string[];
  description: string;
  proceduralBg: ProceduralBgStyle;
  defaultFontStyle: FontStyleType;
  defaultTiltDeg: number;
  defaultUseCutout: boolean;
  defaultAlign: 'center' | 'left';
  subjectSideDefault: 'center' | 'left' | 'right';
  /** 颜色配置 */
  primaryColor: string;
  highlightTop: string;
  highlightBottom: string;
  strokeColor: string;
  rimLightColor: string;
  badgeBg: string;
  badgeTextColor: string;
  bgBaseColor: string;
  bgAccentColor: string;
  /** 演示默认标题 */
  demoRawTitle: string;
  demoLine1: string;
  demoLine2: string;
  demoEnSubtitle: string;
  demoHighlightWords: string;
  demoBadgeText: string;
  /** AI 提示词骨架 */
  aiBgPrompt: string;
  aiFullPrompt: string;
}

export type BackgroundMode = 'procedural' | 'custom' | 'ai-bg' | 'ai-full';

export interface CoverState {
  aspectRatio: AspectRatioKey;
  templateId: TemplateId;
  showSafeZones: boolean;
  layoutFlip: boolean;

  /** 标题层 */
  rawTitleInput: string;
  line1: string;
  line2: string;
  enSubtitle: string;
  highlightWords: string;
  badgeText: string;
  showBadge: boolean;
  showEnSubtitle: boolean;

  /** 字体与版式微调 */
  fontStyle: FontStyleType;
  titleScale: number; // 0.45 - 2.0
  tiltDeg: number; // -10 - 6
  titleOffsetX: number; // -450 - 450
  titleOffsetY: number; // -450 - 450
  primaryColor: string;
  highlightTop: string;
  highlightBottom: string;
  strokeColor: string;
  strokeWidth: number; // 0 - 16
  badgeBg: string;
  badgeTextColor: string;

  /** 主人物图层 */
  subjectOriginalUrl: string | null;
  subjectCutoutUrl: string | null;
  useCutout: boolean;
  subjectScale: number; // 0.6 - 1.6
  subjectOffsetX: number; // -300 - 300
  subjectOffsetY: number; // -200 - 300
  subjectBrightness: number; // 0.75 - 1.35
  subjectContrast: number; // 0.8 - 1.35
  rimLightEnabled: boolean;
  rimLightColor: string;
  rimLightStrength: number; // 0 - 40
  bottomFadeStrength: number; // 0 - 1

  /** 副人物/大佬/道具图层（T02/T03/T12等） */
  secondaryUrl: string | null;
  secondaryScale: number; // 0.5 - 1.6
  secondaryOffsetX: number; // -400 - 400
  secondaryOffsetY: number; // -300 - 300
  secondaryDesaturate: boolean;
  secondaryOpacity: number; // 0.2 - 1

  /** 背景图层 */
  bgMode: BackgroundMode;
  customBgUrl: string | null;
  aiGeneratedUrl: string | null;
  bgBaseColor: string;
  bgAccentColor: string;
  bgDimStrength: number; // 0 - 0.85
  bgVignetteStrength: number; // 0 - 0.95
  bgDecorPattern: boolean;
  bgSeed: number;
}

export type InteractiveLayerId = 'title' | 'subject' | 'secondary';

export interface LayerBounds {
  id: InteractiveLayerId;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export type LayerBoundsMap = Record<InteractiveLayerId, LayerBounds | null>;

export type AiProviderType =
  | 'openai-compatible'
  | 'gemini'
  | 'volcengine-jimeng'
  | 'custom-webhook';

export interface AiProviderConfig {
  provider: AiProviderType;
  baseUrl: string;
  apiKey: string;
  model: string;
  customHeadersJson: string;
  customBodyTemplate: string;
  customResponsePath: string;
}
