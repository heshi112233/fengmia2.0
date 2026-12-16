import JSZip from 'jszip';
import { TEMPLATE_MAP } from '../data/templates';
import {
  ASPECT_RATIOS,
  AspectRatioKey,
  CoverState,
  FontStyleType,
  LayerBoundsMap,
  ProceduralBgStyle,
} from '../types/cover';
import { getDemoPresenterPlaceholder } from './backgroundRemoval';

const imageCache = new Map<string, HTMLImageElement>();

export function loadImageCached(url: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(url);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!url.startsWith('blob:') && !url.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      imageCache.set(url, img);
      resolve(img);
    };
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

function seededRandom(seed: number): () => number {
  let s = (seed % 2147483647) || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function getFontFamily(style: FontStyleType): string {
  switch (style) {
    case 'brush':
      return '"STXingkai", "FZShuTi", "KaiTi", "STKaiti", serif';
    case 'editorial-serif':
      return '"SimSun", "Songti SC", "STSong", serif';
    case 'heavy-sans':
    default:
      return '"Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", "SimHei", sans-serif';
  }
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetX: number,
  targetY: number,
  targetW: number,
  targetH: number
) {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const targetRatio = targetW / targetH;
  let drawW = targetW;
  let drawH = targetH;
  let dx = targetX;
  let dy = targetY;

  if (imgRatio > targetRatio) {
    drawH = targetH;
    drawW = targetH * imgRatio;
    dx = targetX - (drawW - targetW) / 2;
  } else {
    drawW = targetW;
    drawH = targetW / imgRatio;
    dy = targetY - (drawH - targetH) / 2;
  }
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

/**
 * 绘制 12 套专属程序化商业/科技/新闻背景
 */
function drawProceduralBackground(
  ctx: CanvasRenderingContext2D,
  style: ProceduralBgStyle,
  w: number,
  h: number,
  baseColor: string,
  accentColor: string,
  decor: boolean,
  seed: number
) {
  const rand = seededRandom(seed + 137);

  // 基础径向/线性渐变底色
  const bgGrad = ctx.createLinearGradient(0, 0, w * 0.4, h);
  bgGrad.addColorStop(0, baseColor);
  bgGrad.addColorStop(1, '#040508');
  if (style === 'bright-sky') {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, '#0284C7');
    skyGrad.addColorStop(0.55, '#38BDF8');
    skyGrad.addColorStop(1, '#E0F2FE');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);
  } else if (style === 'pop-sunburst') {
    const popGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.05, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
    popGrad.addColorStop(0, '#FDE047');
    popGrad.addColorStop(0.5, '#F59E0B');
    popGrad.addColorStop(1, '#B45309');
    ctx.fillStyle = popGrad;
    ctx.fillRect(0, 0, w, h);
  } else if (style === 'brand-studio') {
    const bGrad = ctx.createRadialGradient(w * 0.5, h * 0.35, 30, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
    bGrad.addColorStop(0, accentColor);
    bGrad.addColorStop(0.65, baseColor);
    bGrad.addColorStop(1, '#03120C');
    ctx.fillStyle = bGrad;
    ctx.fillRect(0, 0, w, h);
  } else if (style === 'salon-warm') {
    const sGrad = ctx.createLinearGradient(0, 0, w, h);
    sGrad.addColorStop(0, '#292524');
    sGrad.addColorStop(0.5, '#1C1917');
    sGrad.addColorStop(1, '#0C0A09');
    ctx.fillStyle = sGrad;
    ctx.fillRect(0, 0, w, h);
  } else {
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);
  }

  // 中心主题氛围光晕
  const glow = ctx.createRadialGradient(w * 0.5, h * 0.48, 10, w * 0.5, h * 0.48, Math.max(w, h) * 0.58);
  glow.addColorStop(0, accentColor + '44');
  glow.addColorStop(0.5, accentColor + '16');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  if (!decor) return;

  ctx.save();
  switch (style) {
    case 'macro-globe': {
      // 地球经纬线 + 暗金微粒
      const cx = w * 0.5;
      const cy = h * 0.58;
      const r = Math.min(w, h) * 0.42;
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 1; i <= 4; i++) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, (r * i) / 5, r, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(cx, cy, r, (r * i) / 5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // 宏观光线束
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      for (let i = 0; i < 12; i++) {
        const y = rand() * h;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y + (rand() - 0.5) * 140);
        ctx.stroke();
      }
      break;
    }

    case 'duel-boardroom': {
      // 摩天大楼网格玻璃光影
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
      ctx.lineWidth = 1.5;
      const step = Math.round(w / 14);
      for (let x = 0; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x - w * 0.08, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y + h * 0.04);
        ctx.stroke();
      }
      // 顶角强聚光斜柱
      const beam = ctx.createLinearGradient(0, 0, w * 0.7, h * 0.8);
      beam.addColorStop(0, 'rgba(255,255,255,0.12)');
      beam.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(w * 0.1, 0);
      ctx.lineTo(w * 0.55, 0);
      ctx.lineTo(w * 0.9, h);
      ctx.lineTo(w * 0.2, h);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'capital-grid': {
      // 资本牌桌透视线 + 浮空矩阵卡片
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.16)';
      ctx.lineWidth = 1.5;
      const vpX = w * 0.5;
      const vpY = h * 0.25;
      for (let i = -8; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(vpX + i * 30, vpY);
        ctx.lineTo(vpX + i * (w * 0.22), h);
        ctx.stroke();
      }
      for (let r = 0.45; r < 1.0; r += 0.09) {
        ctx.beginPath();
        ctx.moveTo(0, h * r);
        ctx.lineTo(w, h * r);
        ctx.stroke();
      }
      // 顶部隐约品牌卡轮廓
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      for (let i = 0; i < 5; i++) {
        const bw = w * 0.13;
        const bh = bw * 0.65;
        const bx = w * 0.1 + i * (w * 0.17);
        const by = h * 0.08 + (i % 2) * 18;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 12);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'crash-kline': {
      // 暴跌红绿 K线 + 警戒条纹
      const pts: Array<[number, number]> = [];
      let curY = h * 0.35;
      for (let x = 0; x <= w + 40; x += w / 18) {
        curY += (rand() - 0.32) * (h * 0.08);
        curY = Math.max(h * 0.2, Math.min(h * 0.85, curY));
        pts.push([x, curY]);
      }
      // 红线下填渐变
      const areaGrad = ctx.createLinearGradient(0, h * 0.3, 0, h);
      areaGrad.addColorStop(0, 'rgba(239, 68, 68, 0.36)');
      areaGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = areaGrad;
      ctx.beginPath();
      ctx.moveTo(0, h);
      pts.forEach(([px, py]) => ctx.lineTo(px, py));
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 4;
      ctx.beginPath();
      pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.stroke();

      // K线柱体
      pts.forEach(([px, py], idx) => {
        if (idx % 2 === 0) return;
        const isRed = rand() > 0.25;
        ctx.fillStyle = isRed ? 'rgba(239,68,68,0.55)' : 'rgba(34,197,94,0.45)';
        const ch = 22 + rand() * 55;
        ctx.fillRect(px - 6, py - ch / 2, 12, ch);
      });
      break;
    }

    case 'cyber-hud': {
      // 赛博霓虹圆环 + 悬浮数据卡
      const cx = w * 0.5;
      const cy = h * 0.55;
      [0.24, 0.34, 0.44].forEach((ratio, idx) => {
        ctx.strokeStyle = idx === 1 ? 'rgba(34, 211, 238, 0.32)' : 'rgba(56, 189, 248, 0.16)';
        ctx.lineWidth = idx === 1 ? 3 : 1.5;
        ctx.setLineDash(idx === 2 ? [14, 10] : []);
        ctx.beginPath();
        ctx.arc(cx, cy, Math.min(w, h) * ratio, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.setLineDash([]);
      // 玻璃态小卡片
      for (let i = 0; i < 4; i++) {
        const cw = w * 0.18;
        const ch = h * 0.08;
        const rx = i % 2 === 0 ? w * 0.06 : w * 0.76;
        const ry = h * (0.28 + Math.floor(i / 2) * 0.26);
        ctx.fillStyle = 'rgba(14, 165, 233, 0.12)';
        ctx.strokeStyle = 'rgba(103, 232, 249, 0.32)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(rx, ry, cw, ch, 14);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'noir-spotlight': {
      // 悬疑电影顶光锥 + 胶片噪点感细线
      const cone = ctx.createRadialGradient(w * 0.5, h * 0.15, 20, w * 0.5, h * 0.65, Math.max(w, h) * 0.55);
      cone.addColorStop(0, 'rgba(226, 232, 240, 0.18)');
      cone.addColorStop(0.55, 'rgba(51, 65, 85, 0.08)');
      cone.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = cone;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      for (let i = 0; i < 120; i++) {
        ctx.fillRect(rand() * w, rand() * h, 2 + rand() * 3, 2 + rand() * 3);
      }
      break;
    }

    case 'ink-clash': {
      // 粗粝对角劈砍光束 + 飞溅墨点
      ctx.fillStyle = 'rgba(249, 115, 22, 0.14)';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.72);
      ctx.lineTo(w, h * 0.22);
      ctx.lineTo(w, h * 0.36);
      ctx.lineTo(0, h * 0.88);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      for (let i = 0; i < 36; i++) {
        ctx.beginPath();
        ctx.arc(rand() * w, rand() * h, 2 + rand() * 11, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'bright-sky': {
      // 高明度柔和白云团 + 阳光光晕
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      for (let i = 0; i < 8; i++) {
        const cx = rand() * w;
        const cy = h * (0.45 + rand() * 0.45);
        const rx = 120 + rand() * 200;
        const ry = 45 + rand() * 70;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'pop-sunburst': {
      // 波普放射射线
      const cx = w * 0.5;
      const cy = h * 0.55;
      const rays = 20;
      const maxR = Math.hypot(w, h);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      for (let i = 0; i < rays; i += 2) {
        const a1 = (i / rays) * Math.PI * 2;
        const a2 = ((i + 1) / rays) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a1) * maxR, cy + Math.sin(a1) * maxR);
        ctx.lineTo(cx + Math.cos(a2) * maxR, cy + Math.sin(a2) * maxR);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'brand-studio': {
      // 单色品牌光环 + 几何斜角光带
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.52, Math.min(w, h) * 0.36, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.fillRect(w * 0.08, 0, w * 0.14, h);
      break;
    }

    case 'field-scrim': {
      // 实拍默认底层示意图（若用户未上传自定义背景时给出科技隧道/工地氛围线条）
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
      ctx.lineWidth = 2;
      for (let r = 80; r < Math.max(w, h) * 0.7; r += 65) {
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.55, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }

    case 'salon-warm': {
      // 访谈杂志暖金边框与柔和条纹
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.16)';
      ctx.lineWidth = 2;
      ctx.strokeRect(w * 0.04, h * 0.04, w * 0.92, h * 0.92);
      ctx.fillStyle = 'rgba(253, 230, 138, 0.04)';
      for (let x = w * 0.12; x < w * 0.9; x += w * 0.12) {
        ctx.fillRect(x, 0, 2, h);
      }
      break;
    }
  }
  ctx.restore();
}

/**
 * 绘制带有“轮廓背光 + 亮暗微调 + 底部融底”的高清人像
 */
function drawSubjectWithRimAndFade(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetCenterX: number,
  bottomY: number,
  targetHeight: number,
  state: CoverState,
  isSecondary = false
) {
  const aspect = img.naturalWidth / img.naturalHeight;
  const drawH = targetHeight;
  const drawW = drawH * aspect;
  const dx = targetCenterX - drawW / 2;
  const dy = bottomY - drawH;

  // 离屏合成以便安全应用底部渐变融底与滤镜，不影响主背景
  const off = document.createElement('canvas');
  off.width = Math.max(2, Math.ceil(drawW + 120));
  off.height = Math.max(2, Math.ceil(drawH + 120));
  const octx = off.getContext('2d')!;
  const padX = 60;
  const padY = 60;

  octx.save();
  if (isSecondary) {
    octx.globalAlpha = state.secondaryOpacity;
    octx.filter = state.secondaryDesaturate
      ? 'grayscale(55%) brightness(0.76) contrast(1.12)'
      : 'brightness(0.86) contrast(1.06)';
  } else {
    octx.filter = `brightness(${state.subjectBrightness}) contrast(${state.subjectContrast})`;
    if (state.useCutout && state.rimLightEnabled && state.rimLightStrength > 0) {
      octx.shadowColor = state.rimLightColor;
      octx.shadowBlur = state.rimLightStrength * 1.4;
      octx.shadowOffsetX = 0;
      octx.shadowOffsetY = -4;
    }
  }

  octx.drawImage(img, padX, padY, drawW, drawH);
  // 再叠一次无阴影本体让边缘锐利
  if (!isSecondary && state.useCutout && state.rimLightEnabled) {
    octx.shadowBlur = 0;
    octx.drawImage(img, padX, padY, drawW, drawH);
  }
  octx.restore();

  // 底部自然融底透明渐变
  const fadeRatio = isSecondary ? 0.24 : state.bottomFadeStrength * 0.34;
  if (fadeRatio > 0.01) {
    octx.save();
    octx.globalCompositeOperation = 'destination-out';
    const fadeStart = padY + drawH * (1 - fadeRatio);
    const fadeEnd = padY + drawH + 10;
    const fg = octx.createLinearGradient(0, fadeStart, 0, fadeEnd);
    fg.addColorStop(0, 'rgba(0,0,0,0)');
    fg.addColorStop(1, 'rgba(0,0,0,1)');
    octx.fillStyle = fg;
    octx.fillRect(0, fadeStart, off.width, off.height - fadeStart);
    octx.restore();
  }

  ctx.drawImage(off, dx - padX, dy - padY);
  return { x: dx, y: dy, width: drawW, height: drawH };
}

interface TextSegment {
  text: string;
  highlight: boolean;
}

function tokenizeHighlightLine(text: string, highlightWordsRaw: string): TextSegment[] {
  if (!text) return [];
  const keywords = highlightWordsRaw
    .split(/[,，\s|/]+/)
    .map((k) => k.trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);

  if (keywords.length === 0) {
    return [{ text, highlight: false }];
  }

  const escaped = keywords.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'g');
  const parts = text.split(regex).filter((p) => p.length > 0);
  const kwSet = new Set(keywords);

  return parts.map((p) => ({
    text: p,
    highlight: kwSet.has(p),
  }));
}

function drawStyledHeadlineLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  highlightWords: string,
  centerX: number,
  baselineY: number,
  fontSize: number,
  fontFamily: string,
  align: 'center' | 'left',
  state: CoverState
) {
  if (!text.trim()) return;
  ctx.font = `900 ${fontSize}px ${fontFamily}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  const segments = tokenizeHighlightLine(text, highlightWords);
  const totalWidth = segments.reduce((sum, seg) => sum + ctx.measureText(seg.text).width, 0);
  let cursorX = align === 'center' ? centerX - totalWidth / 2 : centerX;

  for (const seg of segments) {
    const segW = ctx.measureText(seg.text).width;

    // 1. 深层立体投影
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = Math.max(12, fontSize * 0.22);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.max(5, fontSize * 0.08);
    ctx.fillStyle = state.strokeColor;
    ctx.fillText(seg.text, cursorX, baselineY);
    ctx.restore();

    // 2. 粗描边
    if (state.strokeWidth > 0) {
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.miterLimit = 2;
      ctx.strokeStyle = state.strokeColor;
      ctx.lineWidth = state.strokeWidth * (fontSize / 110);
      ctx.strokeText(seg.text, cursorX, baselineY);
      ctx.restore();
    }

    // 3. 纵向质感渐变填充（普通词纯白微银渐变，高亮词金黄/警示红双色渐变）
    ctx.save();
    const g = ctx.createLinearGradient(0, baselineY - fontSize * 0.5, 0, baselineY + fontSize * 0.5);
    if (seg.highlight) {
      g.addColorStop(0, state.highlightTop);
      g.addColorStop(1, state.highlightBottom);
    } else {
      g.addColorStop(0, state.primaryColor);
      g.addColorStop(1, '#E4E4E7');
    }
    ctx.fillStyle = g;
    ctx.fillText(seg.text, cursorX, baselineY);
    ctx.restore();

    cursorX += segW;
  }
}

function drawTrackedEnglishSubtitle(
  ctx: CanvasRenderingContext2D,
  text: string,
  anchorX: number,
  y: number,
  fontSize: number,
  align: 'center' | 'left',
  color = 'rgba(255, 255, 255, 0.86)'
) {
  if (!text.trim()) return;
  const upper = text.toUpperCase();
  ctx.save();
  ctx.font = `600 ${fontSize}px "Arial Narrow", "Impact", "Segoe UI", sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = color;
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 8;

  const spacing = fontSize * 0.22;
  const chars = Array.from(upper);
  const widths = chars.map((c) => ctx.measureText(c).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + spacing * Math.max(0, chars.length - 1);

  let cx = align === 'center' ? anchorX - totalW / 2 : anchorX;
  chars.forEach((ch, idx) => {
    ctx.fillText(ch, cx, y);
    cx += widths[idx] + spacing;
  });
  ctx.restore();
}

function drawCapsuleBadge(
  ctx: CanvasRenderingContext2D,
  text: string,
  anchorX: number,
  centerY: number,
  fontSize: number,
  align: 'center' | 'left',
  bgColor: string,
  textColor: string
) {
  if (!text.trim()) return;
  ctx.save();
  ctx.font = `800 ${fontSize}px "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", sans-serif`;
  const textW = ctx.measureText(text).width;
  const padX = fontSize * 0.85;
  const boxW = textW + padX * 2;
  const boxH = fontSize * 1.65;
  const bx = align === 'center' ? anchorX - boxW / 2 : anchorX;
  const by = centerY - boxH / 2;

  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(bx, by, boxW, boxH, boxH * 0.26);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.fillStyle = textColor;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(text, bx + boxW / 2, centerY + 1);
  ctx.restore();
}

function drawSafeZoneOverlay(
  ctx: CanvasRenderingContext2D,
  ratio: AspectRatioKey,
  w: number,
  h: number
) {
  ctx.save();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([12, 8]);
  ctx.font = '600 22px "Microsoft YaHei UI", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = 'rgba(56, 189, 248, 0.9)';

  if (ratio === '3:4') {
    // 抖音网格安全区：底部10%点赞/角标提示
    ctx.strokeRect(w * 0.04, h * 0.05, w * 0.92, h * 0.85);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
    ctx.fillRect(0, h * 0.89, w * 0.42, h * 0.11);
    ctx.fillStyle = '#FCA5A5';
    ctx.fillText('抖音主页点赞数避让区', 28, h * 0.945);
  } else if (ratio === '16:9') {
    ctx.strokeRect(w * 0.045, h * 0.06, w * 0.91, h * 0.88);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.24)';
    ctx.fillRect(w * 0.84, h * 0.86, w * 0.14, h * 0.11);
    ctx.fillStyle = '#FCA5A5';
    ctx.fillText('时长角标避让', w * 0.85, h * 0.925);
  } else if (ratio === '4:3') {
    // B站 4:3 中的 16:9 居中安全带（高度 75%）
    const bandTop = h * 0.125;
    const bandH = h * 0.75;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(0, 0, w, bandTop);
    ctx.fillRect(0, bandTop + bandH, w, bandTop);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
    ctx.strokeRect(w * 0.04, bandTop, w * 0.92, bandH);
    ctx.fillStyle = '#FDE047';
    ctx.fillText('B站 16:9 居中安全带（文字与人脸请留在此框内）', 40, bandTop + 34);
  } else if (ratio === '9:16') {
    // 顶部11% & 底部17% & 右下点赞栏
    ctx.fillStyle = 'rgba(239, 68, 68, 0.2)';
    ctx.fillRect(0, 0, w, h * 0.11);
    ctx.fillRect(0, h * 0.82, w, h * 0.18);
    ctx.fillRect(w * 0.85, h * 0.48, w * 0.15, h * 0.34);
    ctx.strokeRect(w * 0.05, h * 0.11, w * 0.8, h * 0.71);
    ctx.fillStyle = '#FCA5A5';
    ctx.fillText('顶部状态栏避让区', 36, h * 0.065);
    ctx.fillText('底部文案 / 进度条避让区', 36, h * 0.89);
  }
  ctx.restore();
}

export interface RenderOptions {
  includeSafeZones?: boolean;
}

/**
 * 核心画布渲染函数：自动适配 3:4 / 16:9 / 4:3 / 9:16 四大画幅与 12 套小Lin说模板
 */
export async function renderCoverToCanvas(
  canvas: HTMLCanvasElement,
  state: CoverState,
  options: RenderOptions = {}
): Promise<LayerBoundsMap> {
  const emptyBounds: LayerBoundsMap = { title: null, subject: null, secondary: null };
  const spec = ASPECT_RATIOS[state.aspectRatio];
  const w = spec.width;
  const h = spec.height;
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;

  const ctx = canvas.getContext('2d');
  if (!ctx) return emptyBounds;

  const tpl = TEMPLATE_MAP[state.templateId];
  const isHorizontal = state.aspectRatio === '16:9' || state.aspectRatio === '4:3';
  const bounds: LayerBoundsMap = { title: null, subject: null, secondary: null };

  ctx.clearRect(0, 0, w, h);

  // 1. 如果是 AI 整图直出模式且已有 AI 结果，直接整图绘制 + 可选微调文字
  if (state.bgMode === 'ai-full' && state.aiGeneratedUrl) {
    try {
      const aiImg = await loadImageCached(state.aiGeneratedUrl);
      drawImageCover(ctx, aiImg, 0, 0, w, h);
      if (options.includeSafeZones && state.showSafeZones) {
        drawSafeZoneOverlay(ctx, state.aspectRatio, w, h);
      }
      return emptyBounds;
    } catch {
      // 降级回标准模式
    }
  }

  // 2. 背景层绘制
  let bgLoaded = false;
  const bgUrl =
    state.bgMode === 'custom'
      ? state.customBgUrl
      : state.bgMode === 'ai-bg'
      ? state.aiGeneratedUrl
      : null;

  if (bgUrl) {
    try {
      const bgImg = await loadImageCached(bgUrl);
      drawImageCover(ctx, bgImg, 0, 0, w, h);
      bgLoaded = true;
    } catch {
      bgLoaded = false;
    }
  }

  if (!bgLoaded) {
    drawProceduralBackground(
      ctx,
      tpl.proceduralBg,
      w,
      h,
      state.bgBaseColor,
      state.bgAccentColor,
      state.bgDecorPattern,
      state.bgSeed
    );
  }

  // 背景压暗与文字安全暗幕（不抠图现场模式默认加更稳的顶部或一侧渐变暗幕）
  if (state.bgDimStrength > 0) {
    ctx.fillStyle = `rgba(0, 0, 0, ${state.bgDimStrength})`;
    ctx.fillRect(0, 0, w, h);
  }

  // 3. 确定四画幅几何锚点
  const hasSecondary = Boolean(state.secondaryUrl);
  const isDuelMode = state.templateId === 'T02' || state.templateId === 'T12';

  let textAnchorX = w * 0.5;
  let textCenterY = h * 0.22;
  let textAlign: 'center' | 'left' = 'center';

  let subjectCenterX = w * 0.5;
  let subjectBottomY = h * 1.02;
  let subjectHeight = h * 0.62;

  let secondaryCenterX = w * 0.74;
  let secondaryBottomY = h * 1.0;
  let secondaryHeight = h * 0.68;

  if (state.aspectRatio === '3:4') {
    textAnchorX =
      (isDuelMode && !hasSecondary ? w * 0.5 : isDuelMode ? w * 0.08 : w * 0.5) +
      state.titleOffsetX;
    textAlign = isDuelMode && hasSecondary ? 'left' : 'center';
    textCenterY = h * 0.215 + state.titleOffsetY;
    subjectCenterX = (isDuelMode || hasSecondary ? w * 0.31 : w * 0.5) + state.subjectOffsetX;
    subjectBottomY = h * 1.02 + state.subjectOffsetY;
    subjectHeight = h * 0.62 * state.subjectScale;

    secondaryCenterX = w * 0.74 + state.secondaryOffsetX;
    secondaryBottomY = h * 1.0 + state.secondaryOffsetY;
    secondaryHeight = h * 0.68 * state.secondaryScale;
  } else if (state.aspectRatio === '9:16') {
    textAnchorX = w * 0.5 + state.titleOffsetX;
    textAlign = 'center';
    textCenterY = h * 0.255 + state.titleOffsetY;
    subjectCenterX = (hasSecondary ? w * 0.33 : w * 0.5) + state.subjectOffsetX;
    subjectBottomY = h * 0.87 + state.subjectOffsetY;
    subjectHeight = h * 0.48 * state.subjectScale;

    secondaryCenterX = w * 0.74 + state.secondaryOffsetX;
    secondaryBottomY = h * 0.85 + state.secondaryOffsetY;
    secondaryHeight = h * 0.5 * state.secondaryScale;
  } else if (state.aspectRatio === '16:9') {
    const flip = state.layoutFlip;
    textAlign = 'center';
    textAnchorX = (flip ? w * 0.69 : w * 0.31) + state.titleOffsetX;
    textCenterY = h * 0.5 + state.titleOffsetY;
    subjectCenterX = (flip ? w * 0.24 : w * 0.75) + state.subjectOffsetX;
    subjectBottomY = h * 1.03 + state.subjectOffsetY;
    subjectHeight = h * 0.88 * state.subjectScale;

    secondaryCenterX = (flip ? w * 0.42 : w * 0.58) + state.secondaryOffsetX;
    secondaryBottomY = h * 1.0 + state.secondaryOffsetY;
    secondaryHeight = h * 0.84 * state.secondaryScale;
  } else if (state.aspectRatio === '4:3') {
    const flip = state.layoutFlip;
    textAlign = 'center';
    textAnchorX = (flip ? w * 0.68 : w * 0.32) + state.titleOffsetX;
    textCenterY = h * 0.5 + state.titleOffsetY;
    // B站 4:3 内置 16:9 安全带（Y = 0.125 ~ 0.875）
    subjectCenterX = (flip ? w * 0.25 : w * 0.75) + state.subjectOffsetX;
    subjectBottomY = h * 0.94 + state.subjectOffsetY;
    subjectHeight = h * 0.74 * state.subjectScale;

    secondaryCenterX = (flip ? w * 0.42 : w * 0.58) + state.secondaryOffsetX;
    secondaryBottomY = h * 0.92 + state.secondaryOffsetY;
    secondaryHeight = h * 0.7 * state.secondaryScale;
  }

  // 4. 绘制副人物 / 道具（如大佬、嘉宾、产品图，位于主人物后层）
  if (state.secondaryUrl) {
    try {
      const secImg = await loadImageCached(state.secondaryUrl);
      const secRect = drawSubjectWithRimAndFade(
        ctx,
        secImg,
        secondaryCenterX,
        secondaryBottomY,
        secondaryHeight,
        state,
        true
      );
      bounds.secondary = {
        id: 'secondary',
        label: '副人物 / 道具',
        ...secRect,
      };
    } catch {
      // 忽略加载失败
    }
  }

  // 5. 绘制主人物（或实地纪实不抠图全屏底图）
  const activeSubjectUrl =
    state.useCutout && state.subjectCutoutUrl
      ? state.subjectCutoutUrl
      : state.subjectOriginalUrl || getDemoPresenterPlaceholder();

  try {
    const subjImg = await loadImageCached(activeSubjectUrl);
    if (!state.useCutout && state.subjectOriginalUrl) {
      // 实拍纪实模式：整幅铺满照片 + 顶部/文字侧渐变暗幕保护文字清晰度
      ctx.save();
      ctx.filter = `brightness(${state.subjectBrightness}) contrast(${state.subjectContrast})`;
      drawImageCover(ctx, subjImg, 0, 0, w, h);
      ctx.restore();

      const scrim = isHorizontal
        ? ctx.createLinearGradient(state.layoutFlip ? w : 0, 0, state.layoutFlip ? w * 0.3 : w * 0.7, 0)
        : ctx.createLinearGradient(0, 0, 0, h * 0.55);
      scrim.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
      scrim.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, w, h);
    } else {
      // 主人物背后微弱光晕锚点
      const halo = ctx.createRadialGradient(
        subjectCenterX,
        subjectBottomY - subjectHeight * 0.55,
        20,
        subjectCenterX,
        subjectBottomY - subjectHeight * 0.55,
        subjectHeight * 0.52
      );
      halo.addColorStop(0, state.rimLightColor + '2E');
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);

      const subjRect = drawSubjectWithRimAndFade(
        ctx,
        subjImg,
        subjectCenterX,
        subjectBottomY,
        subjectHeight,
        state,
        false
      );
      bounds.subject = {
        id: 'subject',
        label: '主人物',
        ...subjRect,
      };
    }
  } catch {
    // 忽略人物渲染异常
  }

  // 四周电影暗角（Vignette）
  if (state.bgVignetteStrength > 0) {
    const vig = ctx.createRadialGradient(
      w * 0.5,
      h * 0.48,
      Math.min(w, h) * 0.25,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.78
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, `rgba(0,0,0,${state.bgVignetteStrength * 0.75})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  // 6. 绘制三层小Lin式标题系统（L0 英文微标 + L1 引子 + L2 爆点核心词 + L3 追问胶囊）
  const baseFontSize = (isHorizontal ? Math.min(w * 0.088, 165) : w * 0.135) * state.titleScale;
  const line1Len = Math.max(1, state.line1.trim().length);
  const line2Len = Math.max(1, state.line2.trim().length);

  // 根据字数自适应缩小防止溢边
  const maxTextWidth = isHorizontal ? w * 0.48 : w * 0.88;
  const line1Size = Math.min(baseFontSize * 0.72, (maxTextWidth / Math.max(3, line1Len)) * 1.15);
  const line2Size = Math.min(baseFontSize * 1.12, (maxTextWidth / Math.max(3, line2Len)) * 1.18);

  const fontFamily = getFontFamily(state.fontStyle);
  const enSize = Math.max(16, Math.round(line2Size * 0.17));
  const badgeSize = Math.max(20, Math.round(line2Size * 0.24));

  ctx.save();
  ctx.translate(textAnchorX, textCenterY);
  ctx.rotate((state.tiltDeg * Math.PI) / 180);

  // 专栏风 T12 把胶囊放在最顶部；其他模板放标题下方
  const isColumnBadgeTop = state.templateId === 'T12';
  const blockH =
    (state.showEnSubtitle ? enSize * 1.4 : 0) +
    (state.line1 ? line1Size * 1.05 : 0) +
    (state.line2 ? line2Size * 1.08 : 0) +
    (state.showBadge && state.badgeText ? badgeSize * 2.0 : 0);

  let curY = -blockH / 2;

  if (isColumnBadgeTop && state.showBadge && state.badgeText) {
    drawCapsuleBadge(
      ctx,
      state.badgeText,
      0,
      curY + badgeSize * 0.85,
      badgeSize,
      textAlign,
      state.badgeBg,
      state.badgeTextColor
    );
    curY += badgeSize * 2.1;
  }

  if (state.showEnSubtitle && state.enSubtitle.trim()) {
    drawTrackedEnglishSubtitle(
      ctx,
      state.enSubtitle,
      0,
      curY + enSize * 0.6,
      enSize,
      textAlign,
      state.templateId === 'T08' ? '#0F172A' : 'rgba(255,255,255,0.88)'
    );
    curY += enSize * 1.55;
  }

  if (state.line1.trim()) {
    drawStyledHeadlineLine(
      ctx,
      state.line1,
      state.highlightWords,
      0,
      curY + line1Size * 0.5,
      line1Size,
      fontFamily,
      textAlign,
      state
    );
    curY += line1Size * 1.04;
  }

  if (state.line2.trim()) {
    drawStyledHeadlineLine(
      ctx,
      state.line2,
      state.highlightWords,
      0,
      curY + line2Size * 0.52,
      line2Size,
      fontFamily,
      textAlign,
      state
    );
    curY += line2Size * 1.15;
  }

  if (!isColumnBadgeTop && state.showBadge && state.badgeText.trim()) {
    drawCapsuleBadge(
      ctx,
      state.badgeText,
      0,
      curY + badgeSize * 0.85,
      badgeSize,
      textAlign,
      state.badgeBg,
      state.badgeTextColor
    );
  }

  ctx.restore();

  // 计算标题块真实外接包围盒供画布拖拽/缩放交互
  let maxTextW = 0;
  ctx.save();
  if (state.line1.trim()) {
    ctx.font = `900 ${line1Size}px ${fontFamily}`;
    maxTextW = Math.max(maxTextW, ctx.measureText(state.line1).width);
  }
  if (state.line2.trim()) {
    ctx.font = `900 ${line2Size}px ${fontFamily}`;
    maxTextW = Math.max(maxTextW, ctx.measureText(state.line2).width);
  }
  if (state.showEnSubtitle && state.enSubtitle.trim()) {
    ctx.font = `600 ${enSize}px "Arial Narrow", "Impact", "Segoe UI", sans-serif`;
    const chars = Array.from(state.enSubtitle.toUpperCase());
    const enW =
      chars.reduce((s, c) => s + ctx.measureText(c).width, 0) +
      enSize * 0.22 * Math.max(0, chars.length - 1);
    maxTextW = Math.max(maxTextW, enW);
  }
  if (state.showBadge && state.badgeText.trim()) {
    ctx.font = `800 ${badgeSize}px "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", sans-serif`;
    maxTextW = Math.max(maxTextW, ctx.measureText(state.badgeText).width + badgeSize * 1.7);
  }
  ctx.restore();

  if (maxTextW > 0 && blockH > 0) {
    const padX = 28;
    const padY = 20;
    const boxW = maxTextW + padX * 2;
    const boxH = blockH + padY * 2;
    const boxX = textAlign === 'center' ? textAnchorX - boxW / 2 : textAnchorX - padX;
    const boxY = textCenterY - boxH / 2;
    bounds.title = {
      id: 'title',
      label: '标题文字',
      x: boxX,
      y: boxY,
      width: boxW,
      height: boxH,
    };
  }

  // 7. 安全区参考线（仅预览时绘制，导出强制关闭）
  if (options.includeSafeZones && state.showSafeZones) {
    drawSafeZoneOverlay(ctx, state.aspectRatio, w, h);
  }

  return bounds;
}

export async function exportSingleCover(
  state: CoverState,
  format: 'png' | 'jpeg' = 'png'
): Promise<void> {
  const offCanvas = document.createElement('canvas');
  await renderCoverToCanvas(offCanvas, state, { includeSafeZones: false });

  const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
  const ext = format === 'jpeg' ? 'jpg' : 'png';
  const blob = await new Promise<Blob>((resolve, reject) => {
    offCanvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('导出画布为空'))),
      mime,
      0.95
    );
  });

  const safeName = (state.line1 + state.line2 || 'heshi_cover')
    .replace(/[\\/:*?"<>|?!]/g, '')
    .slice(0, 20);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}_${state.templateId}_${state.aspectRatio.replace(':', 'x')}.${ext}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function exportAllRatiosZip(
  state: CoverState,
  ratios: AspectRatioKey[] = ['3:4', '16:9', '4:3', '9:16'],
  format: 'png' | 'jpeg' = 'png'
): Promise<void> {
  const zip = new JSZip();
  const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
  const ext = format === 'jpeg' ? 'jpg' : 'png';
  const safeName = (state.line1 + state.line2 || 'heshi_cover')
    .replace(/[\\/:*?"<>|?!]/g, '')
    .slice(0, 20);

  for (const r of ratios) {
    const spec = ASPECT_RATIOS[r];
    const offCanvas = document.createElement('canvas');
    await renderCoverToCanvas(
      offCanvas,
      { ...state, aspectRatio: r },
      { includeSafeZones: false }
    );
    const blob = await new Promise<Blob>((resolve, reject) => {
      offCanvas.toBlob((b) => (b ? resolve(b) : reject(new Error('渲染失败'))), mime, 0.95);
    });
    zip.file(
      `${safeName}_${state.templateId}_${r.replace(':', 'x')}_${spec.width}x${spec.height}.${ext}`,
      blob
    );
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}_${state.templateId}_全4画幅套装.zip`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
