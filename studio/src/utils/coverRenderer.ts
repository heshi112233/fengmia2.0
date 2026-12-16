import JSZip from 'jszip';
import { TEMPLATE_MAP } from '../data/templates';
import {
  ASPECT_RATIOS,
  AspectRatioKey,
  CoverCard,
  CoverState,
  ElementTransform,
  FontStyleType,
  InteractiveLayerId,
  LayerBounds,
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
    const popGrad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.45,
      w * 0.05,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.8
    );
    popGrad.addColorStop(0, '#FDE047');
    popGrad.addColorStop(0.5, '#F59E0B');
    popGrad.addColorStop(1, '#B45309');
    ctx.fillStyle = popGrad;
    ctx.fillRect(0, 0, w, h);
  } else if (style === 'brand-studio') {
    const bGrad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.35,
      30,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.75
    );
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

  const glow = ctx.createRadialGradient(
    w * 0.5,
    h * 0.48,
    10,
    w * 0.5,
    h * 0.48,
    Math.max(w, h) * 0.58
  );
  glow.addColorStop(0, accentColor + '44');
  glow.addColorStop(0.5, accentColor + '16');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  if (!decor) return;

  ctx.save();
  switch (style) {
    case 'macro-globe': {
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
      const pts: Array<[number, number]> = [];
      let curY = h * 0.35;
      for (let x = 0; x <= w + 40; x += w / 18) {
        curY += (rand() - 0.32) * (h * 0.08);
        curY = Math.max(h * 0.2, Math.min(h * 0.85, curY));
        pts.push([x, curY]);
      }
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
      const cone = ctx.createRadialGradient(
        w * 0.5,
        h * 0.15,
        20,
        w * 0.5,
        h * 0.65,
        Math.max(w, h) * 0.55
      );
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

function drawSubjectWithRimAndFade(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetCenterX: number,
  bottomY: number,
  targetHeight: number,
  state: CoverState,
  isSecondary = false
): { x: number; y: number; width: number; height: number } {
  const aspect = img.naturalWidth / img.naturalHeight;
  const drawH = targetHeight;
  const drawW = drawH * aspect;
  const dx = targetCenterX - drawW / 2;
  const dy = bottomY - drawH;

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
  if (!isSecondary && state.useCutout && state.rimLightEnabled) {
    octx.shadowBlur = 0;
    octx.drawImage(img, padX, padY, drawW, drawH);
  }
  octx.restore();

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

function measureHeadlineWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  fontSize: number,
  fontFamily: string
): number {
  if (!text.trim()) return 0;
  ctx.save();
  ctx.font = `900 ${fontSize}px ${fontFamily}`;
  const width = ctx.measureText(text).width;
  ctx.restore();
  return width;
}

function drawStyledHeadlineCentered(
  ctx: CanvasRenderingContext2D,
  text: string,
  highlightWords: string,
  lineColor: string,
  fontSize: number,
  fontFamily: string,
  state: CoverState
): number {
  if (!text.trim()) return 0;
  ctx.font = `900 ${fontSize}px ${fontFamily}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  const segments = tokenizeHighlightLine(text, highlightWords);
  const totalWidth = segments.reduce((sum, seg) => sum + ctx.measureText(seg.text).width, 0);
  let cursorX = -totalWidth / 2;

  for (const seg of segments) {
    const segW = ctx.measureText(seg.text).width;

    // 1. 深层立体投影
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = Math.max(12, fontSize * 0.22);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.max(5, fontSize * 0.08);
    ctx.fillStyle = state.strokeColor;
    ctx.fillText(seg.text, cursorX, 0);
    ctx.restore();

    // 2. 粗描边
    if (state.strokeWidth > 0) {
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.miterLimit = 2;
      ctx.strokeStyle = state.strokeColor;
      ctx.lineWidth = state.strokeWidth * (fontSize / 110);
      ctx.strokeText(seg.text, cursorX, 0);
      ctx.restore();
    }

    // 3. 纵向质感渐变填充
    ctx.save();
    const g = ctx.createLinearGradient(0, -fontSize * 0.5, 0, fontSize * 0.5);
    if (seg.highlight) {
      g.addColorStop(0, state.highlightTop);
      g.addColorStop(1, state.highlightBottom);
    } else {
      g.addColorStop(0, lineColor || state.primaryColor);
      g.addColorStop(1, '#E4E4E7');
    }
    ctx.fillStyle = g;
    ctx.fillText(seg.text, cursorX, 0);
    ctx.restore();

    cursorX += segW;
  }

  return totalWidth;
}

function measureEnglishSubtitleWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  fontSize: number
): number {
  if (!text.trim()) return 0;
  ctx.save();
  ctx.font = `600 ${fontSize}px "Arial Narrow", "Impact", "Segoe UI", sans-serif`;
  const spacing = fontSize * 0.22;
  const chars = Array.from(text.toUpperCase());
  const totalW =
    chars.reduce((s, c) => s + ctx.measureText(c).width, 0) +
    spacing * Math.max(0, chars.length - 1);
  ctx.restore();
  return totalW;
}

function drawTrackedEnglishSubtitleCentered(
  ctx: CanvasRenderingContext2D,
  text: string,
  fontSize: number,
  color: string
): number {
  if (!text.trim()) return 0;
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

  let cx = -totalW / 2;
  chars.forEach((ch, idx) => {
    ctx.fillText(ch, cx, 0);
    cx += widths[idx] + spacing;
  });
  ctx.restore();
  return totalW;
}

function measureCapsuleBadge(
  ctx: CanvasRenderingContext2D,
  text: string,
  fontSize: number
): { boxW: number; boxH: number } {
  if (!text.trim()) return { boxW: 0, boxH: 0 };
  ctx.save();
  ctx.font = `800 ${fontSize}px "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", sans-serif`;
  const textW = ctx.measureText(text).width;
  ctx.restore();
  const padX = fontSize * 0.85;
  return {
    boxW: textW + padX * 2,
    boxH: fontSize * 1.65,
  };
}

function drawCapsuleBadgeCentered(
  ctx: CanvasRenderingContext2D,
  text: string,
  fontSize: number,
  bgColor: string,
  textColor: string,
  borderRadius: number,
  borderColor: string
): { boxW: number; boxH: number } {
  const { boxW, boxH } = measureCapsuleBadge(ctx, text, fontSize);
  if (boxW === 0) return { boxW: 0, boxH: 0 };

  ctx.save();
  const bx = -boxW / 2;
  const by = -boxH / 2;
  const r = Math.min(boxH / 2, Math.max(0, borderRadius));

  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(bx, by, boxW, boxH, r);
  ctx.fill();

  if (borderColor && borderColor !== 'transparent') {
    ctx.shadowBlur = 0;
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  ctx.shadowBlur = 0;
  ctx.fillStyle = textColor;
  ctx.font = `800 ${fontSize}px "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(text, 0, 1);
  ctx.restore();

  return { boxW, boxH };
}

function drawCoverCard(
  ctx: CanvasRenderingContext2D,
  card: CoverCard,
  canvasW: number,
  canvasH: number
): LayerBounds {
  const cx = canvasW * 0.5 + card.offsetX;
  const cy = canvasH * 0.5 + card.offsetY;
  const baseUnit = Math.min(canvasW, canvasH);
  const mainFontSize = Math.round(baseUnit * 0.036 * card.scale);
  const subFontSize = Math.round(mainFontSize * 0.62);

  ctx.save();
  ctx.font = `900 ${mainFontSize}px "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", sans-serif`;
  const mainW = ctx.measureText(card.text || ' ').width;
  ctx.font = `700 ${subFontSize}px "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", sans-serif`;
  const subW = card.subText.trim() ? ctx.measureText(card.subText).width : 0;
  ctx.restore();

  const padX = Math.round(mainFontSize * 0.85);
  const padY = Math.round(mainFontSize * 0.52);
  const hasSub = Boolean(card.subText.trim());
  const contentH = hasSub ? mainFontSize * 1.15 + subFontSize * 1.35 : mainFontSize * 1.15;
  const boxW = Math.max(mainW, subW) + padX * 2;
  const boxH = contentH + padY * 2;
  const radius = Math.min(boxH / 2, card.borderRadius * card.scale);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((card.rotate * Math.PI) / 180);
  ctx.globalAlpha = card.opacity;

  const bx = -boxW / 2;
  const by = -boxH / 2;

  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;

  ctx.fillStyle = card.bgColor;
  ctx.beginPath();
  ctx.roundRect(bx, by, boxW, boxH, radius);
  ctx.fill();

  ctx.shadowBlur = 0;

  // 便签模式顶部高光色条
  if (card.styleVariant === 'note') {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, radius);
    ctx.clip();
    ctx.fillStyle = card.borderColor || '#F59E0B';
    ctx.fillRect(bx, by, boxW, Math.max(6, Math.round(boxH * 0.1)));
    ctx.restore();
  }

  // 数据卡左侧强调竖条
  if (card.styleVariant === 'stat') {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, radius);
    ctx.clip();
    ctx.fillStyle = card.borderColor || '#F59E0B';
    ctx.fillRect(bx, by, Math.max(8, Math.round(mainFontSize * 0.26)), boxH);
    ctx.restore();
  }

  if (card.borderColor && card.borderColor !== 'transparent') {
    ctx.strokeStyle = card.borderColor;
    ctx.lineWidth = Math.max(2, 2.5 * card.scale);
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, radius);
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = card.textColor;

  if (hasSub) {
    ctx.font = `700 ${subFontSize}px "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", sans-serif`;
    ctx.globalAlpha = card.opacity * 0.85;
    ctx.fillText(card.subText, 0, -contentH * 0.25);
    ctx.globalAlpha = card.opacity;
    ctx.font = `900 ${mainFontSize}px "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", sans-serif`;
    ctx.fillText(card.text, 0, contentH * 0.22);
  } else {
    ctx.font = `900 ${mainFontSize}px "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", sans-serif`;
    ctx.fillText(card.text, 0, 1);
  }

  ctx.restore();

  const rad = Math.abs((card.rotate * Math.PI) / 180);
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  const rotW = boxW * cos + boxH * sin;
  const rotH = boxW * sin + boxH * cos;
  const pad = 10;

  return {
    id: `card:${card.id}`,
    label: `卡片·${(card.text || '新卡片').slice(0, 6)}`,
    x: cx - rotW / 2 - pad,
    y: cy - rotH / 2 - pad,
    width: rotW + pad * 2,
    height: rotH + pad * 2,
  };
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

function makeRotatedBounds(
  id: InteractiveLayerId,
  label: string,
  cx: number,
  cy: number,
  rawW: number,
  rawH: number,
  deg: number,
  padX = 16,
  padY = 12
): LayerBounds {
  const rad = (deg * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  const rotW = rawW * cos + rawH * sin;
  const rotH = rawW * sin + rawH * cos;
  return {
    id,
    label,
    x: cx - rotW / 2 - padX,
    y: cy - rotH / 2 - padY,
    width: rotW + padX * 2,
    height: rotH + padY * 2,
  };
}

export interface RenderOptions {
  includeSafeZones?: boolean;
}

/**
 * 核心画布渲染函数：独立绘制每个小标题、胶囊、自由卡片与人物，并按叠放顺序返回交互包围盒列表
 */
export async function renderCoverToCanvas(
  canvas: HTMLCanvasElement,
  state: CoverState,
  options: RenderOptions = {}
): Promise<LayerBounds[]> {
  const spec = ASPECT_RATIOS[state.aspectRatio];
  const w = spec.width;
  const h = spec.height;
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;

  const ctx = canvas.getContext('2d');
  if (!ctx) return [];

  const tpl = TEMPLATE_MAP[state.templateId];
  const isHorizontal = state.aspectRatio === '16:9' || state.aspectRatio === '4:3';
  const orderedBounds: LayerBounds[] = [];

  ctx.clearRect(0, 0, w, h);

  // 1. 如果是 AI 整图直出模式且已有 AI 结果，直接整图绘制
  if (state.bgMode === 'ai-full' && state.aiGeneratedUrl) {
    try {
      const aiImg = await loadImageCached(state.aiGeneratedUrl);
      drawImageCover(ctx, aiImg, 0, 0, w, h);
      if (options.includeSafeZones && state.showSafeZones) {
        drawSafeZoneOverlay(ctx, state.aspectRatio, w, h);
      }
      return orderedBounds;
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
    subjectCenterX = (flip ? w * 0.25 : w * 0.75) + state.subjectOffsetX;
    subjectBottomY = h * 0.94 + state.subjectOffsetY;
    subjectHeight = h * 0.74 * state.subjectScale;

    secondaryCenterX = (flip ? w * 0.42 : w * 0.58) + state.secondaryOffsetX;
    secondaryBottomY = h * 0.92 + state.secondaryOffsetY;
    secondaryHeight = h * 0.7 * state.secondaryScale;
  }

  // 4. 绘制副人物 / 道具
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
      orderedBounds.push({
        id: 'secondary',
        label: '副人物 / 道具',
        ...secRect,
      });
    } catch {
      // 忽略加载失败
    }
  }

  // 5. 绘制主人物
  const activeSubjectUrl =
    state.useCutout && state.subjectCutoutUrl
      ? state.subjectCutoutUrl
      : state.subjectOriginalUrl || getDemoPresenterPlaceholder();

  try {
    const subjImg = await loadImageCached(activeSubjectUrl);
    if (!state.useCutout && state.subjectOriginalUrl) {
      ctx.save();
      ctx.filter = `brightness(${state.subjectBrightness}) contrast(${state.subjectContrast})`;
      drawImageCover(ctx, subjImg, 0, 0, w, h);
      ctx.restore();

      const scrim = isHorizontal
        ? ctx.createLinearGradient(
            state.layoutFlip ? w : 0,
            0,
            state.layoutFlip ? w * 0.3 : w * 0.7,
            0
          )
        : ctx.createLinearGradient(0, 0, 0, h * 0.55);
      scrim.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
      scrim.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, w, h);
    } else {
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
      orderedBounds.push({
        id: 'subject',
        label: '主人物',
        ...subjRect,
      });
    }
  } catch {
    // 忽略人物渲染异常
  }

  // 四周电影暗角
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

  // 6. 独立绘制 L0 英文微标 / L1 第1行 / L2 第2行 / L3 胶囊卡片
  const baseFontSize =
    (isHorizontal ? Math.min(w * 0.088, 165) : w * 0.135) * state.titleScale;
  const line1Len = Math.max(1, state.line1.trim().length);
  const line2Len = Math.max(1, state.line2.trim().length);
  const maxTextWidth = isHorizontal ? w * 0.48 : w * 0.88;

  const line1BaseSize = Math.min(
    baseFontSize * 0.72,
    (maxTextWidth / Math.max(3, line1Len)) * 1.15
  );
  const line2BaseSize = Math.min(
    baseFontSize * 1.12,
    (maxTextWidth / Math.max(3, line2Len)) * 1.18
  );

  const fontFamily = getFontFamily(state.fontStyle);
  const enBaseSize = Math.max(16, Math.round(line2BaseSize * 0.17));
  const badgeBaseSize = Math.max(20, Math.round(line2BaseSize * 0.24));

  const isColumnBadgeTop = state.templateId === 'T12';
  const hasEn = state.showEnSubtitle && Boolean(state.enSubtitle.trim());
  const hasL1 = Boolean(state.line1.trim());
  const hasL2 = Boolean(state.line2.trim());
  const hasBadge = state.showBadge && Boolean(state.badgeText.trim());

  const blockH =
    (hasEn ? enBaseSize * 1.4 : 0) +
    (hasL1 ? line1BaseSize * 1.05 : 0) +
    (hasL2 ? line2BaseSize * 1.08 : 0) +
    (hasBadge ? badgeBaseSize * 2.0 : 0);

  const tiltRad = (state.tiltDeg * Math.PI) / 180;
  const tiltCos = Math.cos(tiltRad);
  const tiltSin = Math.sin(tiltRad);

  const toWorldCenter = (
    localW: number,
    localCenterY: number,
    tf: ElementTransform
  ) => {
    const localCenterX = textAlign === 'center' ? 0 : localW / 2;
    const baseX = textAnchorX + localCenterX * tiltCos - localCenterY * tiltSin;
    const baseY = textCenterY + localCenterX * tiltSin + localCenterY * tiltCos;
    return {
      cx: baseX + tf.offsetX,
      cy: baseY + tf.offsetY,
      deg: state.tiltDeg + tf.rotate,
    };
  };

  let curY = -blockH / 2;

  const drawBadgeElement = (localCenterY: number) => {
    const tf = state.badgeTransform;
    const fSize = badgeBaseSize * tf.scale;
    const { boxW, boxH } = measureCapsuleBadge(ctx, state.badgeText, fSize);
    const { cx, cy, deg } = toWorldCenter(boxW / Math.max(0.2, tf.scale), localCenterY, tf);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((deg * Math.PI) / 180);
    drawCapsuleBadgeCentered(
      ctx,
      state.badgeText,
      fSize,
      state.badgeBg,
      state.badgeTextColor,
      state.badgeBorderRadius * tf.scale,
      state.badgeBorderColor
    );
    ctx.restore();

    orderedBounds.push(
      makeRotatedBounds('badge', '胶囊标签', cx, cy, boxW, boxH, deg, 10, 8)
    );
  };

  if (isColumnBadgeTop && hasBadge) {
    drawBadgeElement(curY + badgeBaseSize * 0.85);
    curY += badgeBaseSize * 2.1;
  }

  if (hasEn) {
    const tf = state.enSubtitleTransform;
    const fSize = enBaseSize * tf.scale;
    const rawW = measureEnglishSubtitleWidth(ctx, state.enSubtitle, fSize);
    const { cx, cy, deg } = toWorldCenter(
      rawW / Math.max(0.2, tf.scale),
      curY + enBaseSize * 0.6,
      tf
    );
    const color =
      state.enSubtitleColor ||
      (state.templateId === 'T08' ? '#0F172A' : 'rgba(255,255,255,0.88)');

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((deg * Math.PI) / 180);
    drawTrackedEnglishSubtitleCentered(ctx, state.enSubtitle, fSize, color);
    ctx.restore();

    orderedBounds.push(
      makeRotatedBounds('enSubtitle', 'L0 英文微标', cx, cy, rawW, fSize * 1.4, deg, 12, 8)
    );
    curY += enBaseSize * 1.55;
  }

  if (hasL1) {
    const tf = state.line1Transform;
    const fSize = line1BaseSize * tf.scale;
    const rawW = measureHeadlineWidth(ctx, state.line1, fSize, fontFamily);
    const { cx, cy, deg } = toWorldCenter(
      rawW / Math.max(0.2, tf.scale),
      curY + line1BaseSize * 0.5,
      tf
    );

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((deg * Math.PI) / 180);
    drawStyledHeadlineCentered(
      ctx,
      state.line1,
      state.highlightWords,
      state.line1Color || state.primaryColor,
      fSize,
      fontFamily,
      state
    );
    ctx.restore();

    orderedBounds.push(
      makeRotatedBounds('line1', 'L1 第1行标题', cx, cy, rawW, fSize * 1.05, deg, 14, 8)
    );
    curY += line1BaseSize * 1.04;
  }

  if (hasL2) {
    const tf = state.line2Transform;
    const fSize = line2BaseSize * tf.scale;
    const rawW = measureHeadlineWidth(ctx, state.line2, fSize, fontFamily);
    const { cx, cy, deg } = toWorldCenter(
      rawW / Math.max(0.2, tf.scale),
      curY + line2BaseSize * 0.52,
      tf
    );

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((deg * Math.PI) / 180);
    drawStyledHeadlineCentered(
      ctx,
      state.line2,
      state.highlightWords,
      state.line2Color || state.primaryColor,
      fSize,
      fontFamily,
      state
    );
    ctx.restore();

    orderedBounds.push(
      makeRotatedBounds('line2', 'L2 第2行标题', cx, cy, rawW, fSize * 1.05, deg, 16, 10)
    );
    curY += line2BaseSize * 1.15;
  }

  if (!isColumnBadgeTop && hasBadge) {
    drawBadgeElement(curY + badgeBaseSize * 0.85);
  }

  // 7. 绘制自由贴纸/要点/数据卡片
  for (const card of state.cards) {
    const cardBounds = drawCoverCard(ctx, card, w, h);
    orderedBounds.push(cardBounds);
  }

  // 8. 安全区参考线（仅预览时绘制）
  if (options.includeSafeZones && state.showSafeZones) {
    drawSafeZoneOverlay(ctx, state.aspectRatio, w, h);
  }

  return orderedBounds;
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

export async function renderCoverToDataUrl(
  state: CoverState,
  ratio?: AspectRatioKey,
  format: 'png' | 'jpeg' = 'png'
): Promise<string> {
  const offCanvas = document.createElement('canvas');
  const nextState = ratio ? { ...state, aspectRatio: ratio } : state;
  await renderCoverToCanvas(offCanvas, nextState, { includeSafeZones: false });
  const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
  return offCanvas.toDataURL(mime, 0.95);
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
