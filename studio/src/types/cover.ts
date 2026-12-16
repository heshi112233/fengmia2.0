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
  primaryColor: string;
  highlightTop: string;
  highlightBottom: string;
  strokeColor: string;
  rimLightColor: string;
  badgeBg: string;
  badgeTextColor: string;
  bgBaseColor: string;
  bgAccentColor: string;
  demoRawTitle: string;
  demoLine1: string;
  demoLine2: string;
  demoEnSubtitle: string;
  demoHighlightWords: string;
  demoBadgeText: string;
  aiBgPrompt: string;
  aiFullPrompt: string;
}

export type BackgroundMode = 'procedural' | 'custom' | 'ai-bg' | 'ai-full';

export interface ElementTransform {
  offsetX: number;
  offsetY: number;
  scale: number;
  rotate: number;
}

export type CardStyleVariant = 'pill' | 'note' | 'stat';

export interface CoverCard {
  id: string;
  text: string;
  subText: string;
  styleVariant: CardStyleVariant;
  offsetX: number;
  offsetY: number;
  scale: number;
  rotate: number;
  bgColor: string;
  textColor: string;
  borderColor: string;
  borderRadius: number;
  opacity: number;
}

export interface CoverState {
  aspectRatio: AspectRatioKey;
  templateId: TemplateId;
  showSafeZones: boolean;
  layoutFlip: boolean;

  /** 标题文字内容 */
  rawTitleInput: string;
  line1: string;
  line2: string;
  enSubtitle: string;
  highlightWords: string;
  badgeText: string;
  showBadge: boolean;
  showEnSubtitle: boolean;

  /** 全局标题字体与整体微调 */
  fontStyle: FontStyleType;
  titleScale: number;
  tiltDeg: number;
  titleOffsetX: number;
  titleOffsetY: number;
  primaryColor: string;
  highlightTop: string;
  highlightBottom: string;
  strokeColor: string;
  strokeWidth: number;
  badgeBg: string;
  badgeTextColor: string;

  /** 各小标题与胶囊独立位置、大小、旋转与专属样式 */
  enSubtitleTransform: ElementTransform;
  enSubtitleColor: string;
  line1Transform: ElementTransform;
  line1Color: string;
  line2Transform: ElementTransform;
  line2Color: string;
  badgeTransform: ElementTransform;
  badgeBorderRadius: number;
  badgeBorderColor: string;

  /** 可自由增删的交互卡片/贴纸 */
  cards: CoverCard[];

  /** 主人物图层 */
  subjectOriginalUrl: string | null;
  subjectCutoutUrl: string | null;
  useCutout: boolean;
  subjectScale: number;
  subjectOffsetX: number;
  subjectOffsetY: number;
  subjectBrightness: number;
  subjectContrast: number;
  rimLightEnabled: boolean;
  rimLightColor: string;
  rimLightStrength: number;
  bottomFadeStrength: number;

  /** 副人物/大佬/道具图层 */
  secondaryUrl: string | null;
  secondaryScale: number;
  secondaryOffsetX: number;
  secondaryOffsetY: number;
  secondaryDesaturate: boolean;
  secondaryOpacity: number;

  /** 背景图层 */
  bgMode: BackgroundMode;
  customBgUrl: string | null;
  aiGeneratedUrl: string | null;
  bgBaseColor: string;
  bgAccentColor: string;
  bgDimStrength: number;
  bgVignetteStrength: number;
  bgDecorPattern: boolean;
  bgSeed: number;
}

export type InteractiveLayerId =
  | 'enSubtitle'
  | 'line1'
  | 'line2'
  | 'badge'
  | 'subject'
  | 'secondary'
  | `card:${string}`;

export interface LayerBounds {
  id: InteractiveLayerId;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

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

/** AI 接管指令协议 */
export interface StudioCommand {
  id?: string;
  source?: string;
  type:
    | 'HANDSHAKE'
    | 'PATCH_STATE'
    | 'SET_COVER'
    | 'SET_TEMPLATE'
    | 'SET_ASPECT_RATIO'
    | 'SMART_PARSE_TITLE'
    | 'ADJUST_ELEMENT'
    | 'ADD_CARD'
    | 'UPDATE_CARD'
    | 'REMOVE_CARD'
    | 'SET_IMAGE'
    | 'RESET_LAYOUT'
    | 'EXPORT_IMAGE';
  payload?: Record<string, unknown>;
}

export interface AgentLogItem {
  id: string;
  time: string;
  source: string;
  summary: string;
  ok: boolean;
}
