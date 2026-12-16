import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  ArrowLeftRight,
  Download,
  Move,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { TEMPLATE_MAP } from '../data/templates';
import {
  ASPECT_RATIOS,
  CoverState,
  ElementTransform,
  InteractiveLayerId,
  LayerBounds,
} from '../types/cover';
import { renderCoverToCanvas } from '../utils/coverRenderer';

interface CanvasStageProps {
  state: CoverState;
  selectedLayer: InteractiveLayerId | null;
  onSelectLayer: (layer: InteractiveLayerId | null) => void;
  onBoundsChange?: (bounds: LayerBounds[]) => void;
  onUpdateFields: (patch: Partial<CoverState>) => void;
  onFlipLayout: () => void;
  onShuffleBgSeed: () => void;
  onExportSingle: () => void;
}

type HandleCorner = 'nw' | 'ne' | 'sw' | 'se';

interface DragSession {
  layer: InteractiveLayerId;
  mode: 'move' | 'scale';
  corner?: HandleCorner;
  startClientX: number;
  startClientY: number;
  startOffsetX: number;
  startOffsetY: number;
  startScale: number;
  anchorClientX: number;
  anchorClientY: number;
  startDist: number;
  pxScaleX: number;
  pxScaleY: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export const CanvasStage: React.FC<CanvasStageProps> = ({
  state,
  selectedLayer,
  onSelectLayer,
  onBoundsChange,
  onUpdateFields,
  onFlipLayout,
  onShuffleBgSeed,
  onExportSingle,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageBoxRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragSession | null>(null);

  const [rendering, setRendering] = useState(false);
  const [boundsList, setBoundsList] = useState<LayerBounds[]>([]);
  const [hoveredLayer, setHoveredLayer] = useState<InteractiveLayerId | null>(null);
  const [snapCenterLine, setSnapCenterLine] = useState(false);

  const spec = ASPECT_RATIOS[state.aspectRatio];
  const tpl = TEMPLATE_MAP[state.templateId];
  const isHorizontal = state.aspectRatio === '16:9' || state.aspectRatio === '4:3';

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    setRendering(true);
    const rafId = requestAnimationFrame(() => {
      renderCoverToCanvas(canvas, state, { includeSafeZones: true })
        .then((nextBounds) => {
          if (!cancelled && nextBounds) {
            setBoundsList(nextBounds);
            onBoundsChange?.(nextBounds);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setRendering(false);
        });
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [state]);

  // 若选中的元素已被移除或隐藏，取消选中
  useEffect(() => {
    if (selectedLayer && !boundsList.some((b) => b.id === selectedLayer)) {
      onSelectLayer(null);
    }
  }, [boundsList, selectedLayer, onSelectLayer]);

  const getLayerValues = (layer: InteractiveLayerId) => {
    if (layer === 'enSubtitle') {
      return {
        offsetX: state.enSubtitleTransform.offsetX,
        offsetY: state.enSubtitleTransform.offsetY,
        scale: state.enSubtitleTransform.scale,
        minScale: 0.4,
        maxScale: 2.8,
      };
    }
    if (layer === 'line1') {
      return {
        offsetX: state.line1Transform.offsetX,
        offsetY: state.line1Transform.offsetY,
        scale: state.line1Transform.scale,
        minScale: 0.4,
        maxScale: 2.4,
      };
    }
    if (layer === 'line2') {
      return {
        offsetX: state.line2Transform.offsetX,
        offsetY: state.line2Transform.offsetY,
        scale: state.line2Transform.scale,
        minScale: 0.4,
        maxScale: 2.4,
      };
    }
    if (layer === 'badge') {
      return {
        offsetX: state.badgeTransform.offsetX,
        offsetY: state.badgeTransform.offsetY,
        scale: state.badgeTransform.scale,
        minScale: 0.4,
        maxScale: 2.6,
      };
    }
    if (layer === 'subject') {
      return {
        offsetX: state.subjectOffsetX,
        offsetY: state.subjectOffsetY,
        scale: state.subjectScale,
        minScale: 0.35,
        maxScale: 2.4,
      };
    }
    if (layer === 'secondary') {
      return {
        offsetX: state.secondaryOffsetX,
        offsetY: state.secondaryOffsetY,
        scale: state.secondaryScale,
        minScale: 0.3,
        maxScale: 2.2,
      };
    }
    const cardId = layer.slice(5);
    const card = state.cards.find((c) => c.id === cardId);
    return {
      offsetX: card?.offsetX ?? 0,
      offsetY: card?.offsetY ?? 0,
      scale: card?.scale ?? 1,
      minScale: 0.4,
      maxScale: 2.6,
    };
  };

  const applyLayerOffset = (layer: InteractiveLayerId, nextX: number, nextY: number) => {
    const patchTransform = (key: 'enSubtitleTransform' | 'line1Transform' | 'line2Transform' | 'badgeTransform') => {
      const cur: ElementTransform = state[key];
      onUpdateFields({ [key]: { ...cur, offsetX: nextX, offsetY: nextY } } as Partial<CoverState>);
    };

    if (layer === 'enSubtitle') patchTransform('enSubtitleTransform');
    else if (layer === 'line1') patchTransform('line1Transform');
    else if (layer === 'line2') patchTransform('line2Transform');
    else if (layer === 'badge') patchTransform('badgeTransform');
    else if (layer === 'subject') onUpdateFields({ subjectOffsetX: nextX, subjectOffsetY: nextY });
    else if (layer === 'secondary') onUpdateFields({ secondaryOffsetX: nextX, secondaryOffsetY: nextY });
    else {
      const cardId = layer.slice(5);
      onUpdateFields({
        cards: state.cards.map((c) =>
          c.id === cardId ? { ...c, offsetX: nextX, offsetY: nextY } : c
        ),
      });
    }
  };

  const applyLayerScale = (layer: InteractiveLayerId, nextScale: number) => {
    const patchTransform = (key: 'enSubtitleTransform' | 'line1Transform' | 'line2Transform' | 'badgeTransform') => {
      const cur: ElementTransform = state[key];
      onUpdateFields({ [key]: { ...cur, scale: nextScale } } as Partial<CoverState>);
    };

    if (layer === 'enSubtitle') patchTransform('enSubtitleTransform');
    else if (layer === 'line1') patchTransform('line1Transform');
    else if (layer === 'line2') patchTransform('line2Transform');
    else if (layer === 'badge') patchTransform('badgeTransform');
    else if (layer === 'subject') onUpdateFields({ subjectScale: nextScale });
    else if (layer === 'secondary') onUpdateFields({ secondaryScale: nextScale });
    else {
      const cardId = layer.slice(5);
      onUpdateFields({
        cards: state.cards.map((c) => (c.id === cardId ? { ...c, scale: nextScale } : c)),
      });
    }
  };

  const resetLayer = (layer: InteractiveLayerId) => {
    const zero: ElementTransform = { offsetX: 0, offsetY: 0, scale: 1, rotate: 0 };
    if (layer === 'enSubtitle') onUpdateFields({ enSubtitleTransform: zero });
    else if (layer === 'line1') onUpdateFields({ line1Transform: zero });
    else if (layer === 'line2') onUpdateFields({ line2Transform: zero });
    else if (layer === 'badge') onUpdateFields({ badgeTransform: zero });
    else if (layer === 'subject')
      onUpdateFields({ subjectOffsetX: 0, subjectOffsetY: 0, subjectScale: 1 });
    else if (layer === 'secondary')
      onUpdateFields({ secondaryOffsetX: 0, secondaryOffsetY: 0, secondaryScale: 1 });
    else {
      const cardId = layer.slice(5);
      onUpdateFields({
        cards: state.cards.map((c) =>
          c.id === cardId ? { ...c, offsetX: 0, offsetY: 0, scale: 1, rotate: 0 } : c
        ),
      });
    }
  };

  const alignTitleGroup = () => {
    const zero: ElementTransform = { offsetX: 0, offsetY: 0, scale: 1, rotate: 0 };
    onUpdateFields({
      titleOffsetX: 0,
      titleOffsetY: 0,
      titleScale: 1,
      enSubtitleTransform: zero,
      line1Transform: zero,
      line2Transform: zero,
      badgeTransform: zero,
    });
  };

  const resetAllLayers = () => {
    alignTitleGroup();
    onUpdateFields({
      subjectOffsetX: 0,
      subjectOffsetY: 0,
      subjectScale: 1,
      secondaryOffsetX: 0,
      secondaryOffsetY: 0,
      secondaryScale: 1,
    });
  };

  // 键盘微调
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!selectedLayer) return;
      const tag = (document.activeElement?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape') {
        onSelectLayer(null);
        return;
      }

      const step = e.shiftKey ? 20 : 5;
      let dx = 0;
      let dy = 0;
      if (e.key === 'ArrowLeft') dx = -step;
      else if (e.key === 'ArrowRight') dx = step;
      else if (e.key === 'ArrowUp') dy = -step;
      else if (e.key === 'ArrowDown') dy = step;
      else return;

      e.preventDefault();
      const vals = getLayerValues(selectedLayer);
      applyLayerOffset(
        selectedLayer,
        clamp(vals.offsetX + dx, -900, 900),
        clamp(vals.offsetY + dy, -900, 900)
      );
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const startLayerMove = (
    e: React.PointerEvent<HTMLDivElement>,
    layer: InteractiveLayerId
  ) => {
    e.stopPropagation();
    const box = stageBoxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const vals = getLayerValues(layer);

    onSelectLayer(layer);
    dragRef.current = {
      layer,
      mode: 'move',
      startClientX: e.clientX,
      startClientY: e.clientY,
      startOffsetX: vals.offsetX,
      startOffsetY: vals.offsetY,
      startScale: vals.scale,
      anchorClientX: 0,
      anchorClientY: 0,
      startDist: 1,
      pxScaleX: spec.width / rect.width,
      pxScaleY: spec.height / rect.height,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const startLayerScale = (
    e: React.PointerEvent<HTMLDivElement>,
    layer: InteractiveLayerId,
    corner: HandleCorner,
    bounds: LayerBounds
  ) => {
    e.stopPropagation();
    const box = stageBoxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const vals = getLayerValues(layer);

    const anchorCanvasX = bounds.x + bounds.width / 2;
    const anchorCanvasY =
      layer === 'subject' || layer === 'secondary'
        ? bounds.y + bounds.height
        : bounds.y + bounds.height / 2;

    const anchorClientX = rect.left + (anchorCanvasX / spec.width) * rect.width;
    const anchorClientY = rect.top + (anchorCanvasY / spec.height) * rect.height;
    const startDist = Math.max(
      18,
      Math.hypot(e.clientX - anchorClientX, e.clientY - anchorClientY)
    );

    onSelectLayer(layer);
    dragRef.current = {
      layer,
      mode: 'scale',
      corner,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startOffsetX: vals.offsetX,
      startOffsetY: vals.offsetY,
      startScale: vals.scale,
      anchorClientX,
      anchorClientY,
      startDist,
      pxScaleX: spec.width / rect.width,
      pxScaleY: spec.height / rect.height,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;

    if (drag.mode === 'move') {
      const dx = Math.round((e.clientX - drag.startClientX) * drag.pxScaleX);
      const dy = Math.round((e.clientY - drag.startClientY) * drag.pxScaleY);
      let nextX = clamp(drag.startOffsetX + dx, -900, 900);
      const nextY = clamp(drag.startOffsetY + dy, -900, 900);

      if (Math.abs(nextX) < 10) {
        nextX = 0;
        setSnapCenterLine(true);
      } else {
        setSnapCenterLine(false);
      }

      applyLayerOffset(drag.layer, nextX, nextY);
    } else if (drag.mode === 'scale') {
      const curDist = Math.hypot(
        e.clientX - drag.anchorClientX,
        e.clientY - drag.anchorClientY
      );
      const ratio = curDist / drag.startDist;
      const vals = getLayerValues(drag.layer);
      const nextScale = Number(
        clamp(drag.startScale * ratio, vals.minScale, vals.maxScale).toFixed(2)
      );
      applyLayerScale(drag.layer, nextScale);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    setSnapCenterLine(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // 忽略未捕获释放
    }
  };

  const isNonZeroTf = (tf: ElementTransform) =>
    tf.offsetX !== 0 || tf.offsetY !== 0 || tf.scale !== 1 || tf.rotate !== 0;

  const hasTitleSubAdjust =
    state.titleOffsetX !== 0 ||
    state.titleOffsetY !== 0 ||
    state.titleScale !== 1 ||
    isNonZeroTf(state.enSubtitleTransform) ||
    isNonZeroTf(state.line1Transform) ||
    isNonZeroTf(state.line2Transform) ||
    isNonZeroTf(state.badgeTransform);

  const hasAnyManualAdjustment =
    hasTitleSubAdjust ||
    state.subjectOffsetX !== 0 ||
    state.subjectOffsetY !== 0 ||
    state.subjectScale !== 1 ||
    state.secondaryOffsetX !== 0 ||
    state.secondaryOffsetY !== 0 ||
    state.secondaryScale !== 1;

  return (
    <main
      className="flex-1 min-w-0 bg-zinc-950 flex flex-col items-center justify-between p-4 relative overflow-hidden select-none"
      onClick={() => onSelectLayer(null)}
    >
      {/* 顶部微状态条 */}
      <div
        className="w-full flex items-center justify-between text-xs text-zinc-400 px-2 relative z-40"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-200 font-semibold">
            {tpl.id} · {tpl.name}
          </span>
          <span className="hidden lg:inline text-zinc-500">{spec.platformHint}</span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <span className="hidden md:inline text-zinc-500 font-sans">
            可独立点击每个小标题、胶囊、卡片与人物拖动缩放
          </span>
          <span>{spec.subLabel}</span>
          {rendering && <span className="text-amber-400">渲染中...</span>}
        </div>
      </div>

      {/* 居中高清画布容器 */}
      <div className="flex-1 w-full flex items-center justify-center min-h-0 py-3">
        <div
          ref={stageBoxRef}
          onClick={(e) => e.stopPropagation()}
          className="relative shadow-2xl shadow-black/80 rounded-xl border border-zinc-800/80 bg-zinc-900 flex items-center justify-center"
          style={{
            aspectRatio: `${spec.width} / ${spec.height}`,
            maxHeight: '100%',
            maxWidth: '100%',
            height: isHorizontal ? 'auto' : '100%',
            width: isHorizontal ? '100%' : 'auto',
          }}
        >
          <canvas
            ref={canvasRef}
            onClick={() => onSelectLayer(null)}
            className="w-full h-full object-contain block rounded-xl"
          />

          {/* 中心磁吸辅助线 */}
          {snapCenterLine && (
            <div className="absolute inset-y-0 left-1/2 -translate-x-px w-[1.5px] border-l border-dashed border-amber-400 pointer-events-none z-20" />
          )}

          {/* 独立要素交互覆盖层 */}
          <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden rounded-xl">
            {boundsList.map((b, idx) => {
              const layerId = b.id;
              const isSelected = selectedLayer === layerId;
              const isHovered = hoveredLayer === layerId;
              const vals = getLayerValues(layerId);

              const pad = 4;
              const visLeft = Math.max(pad, b.x);
              const visTop = Math.max(pad, b.y);
              const visRight = Math.min(spec.width - pad, b.x + b.width);
              const visBottom = Math.min(spec.height - pad, b.y + b.height);
              const visW = Math.max(24, visRight - visLeft);
              const visH = Math.max(20, visBottom - visTop);

              const leftPct = (visLeft / spec.width) * 100;
              const topPct = (visTop / spec.height) * 100;
              const widthPct = (visW / spec.width) * 100;
              const heightPct = (visH / spec.height) * 100;
              const labelInsideTop = visTop < 48;

              return (
                <div
                  key={layerId}
                  data-layer-id={layerId}
                  onMouseEnter={() => setHoveredLayer(layerId)}
                  onMouseLeave={() =>
                    setHoveredLayer((prev) => (prev === layerId ? null : prev))
                  }
                  onPointerDown={(e) => startLayerMove(e, layerId)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectLayer(layerId);
                  }}
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    width: `${widthPct}%`,
                    height: `${heightPct}%`,
                    zIndex: isSelected ? 40 : isHovered ? 30 : 10 + idx,
                    touchAction: 'none',
                  }}
                  className={`absolute pointer-events-auto cursor-move transition-colors ${
                    isSelected
                      ? 'ring-2 ring-amber-400 bg-amber-400/[0.05]'
                      : isHovered
                      ? 'ring-1 ring-dashed ring-amber-300/80 bg-white/[0.02]'
                      : 'ring-1 ring-transparent'
                  }`}
                >
                  {(isSelected || isHovered) && (
                    <div
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      className={`absolute left-1 flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold whitespace-nowrap shadow-lg ${
                        labelInsideTop ? 'top-1' : '-top-7'
                      } ${
                        isSelected
                          ? 'bg-amber-400 text-zinc-950'
                          : 'bg-zinc-900/95 text-zinc-200 border border-zinc-700'
                      }`}
                    >
                      <Move className="w-3 h-3" />
                      <span>{b.label}</span>
                      <span className="font-mono opacity-80">
                        {vals.scale.toFixed(2)}×
                      </span>
                      {isSelected && (
                        <button
                          type="button"
                          onClick={() => resetLayer(layerId)}
                          title="重置该元素位置与大小"
                          className="ml-1 px-1 py-0.5 rounded bg-zinc-950/20 hover:bg-zinc-950/35 text-[10px] flex items-center gap-0.5"
                        >
                          <RotateCcw className="w-2.5 h-2.5" />
                          <span>重置</span>
                        </button>
                      )}
                    </div>
                  )}

                  {isSelected &&
                    (
                      [
                        ['nw', '-top-1.5 -left-1.5 cursor-nwse-resize'],
                        ['ne', '-top-1.5 -right-1.5 cursor-nesw-resize'],
                        ['sw', '-bottom-1.5 -left-1.5 cursor-nesw-resize'],
                        ['se', '-bottom-1.5 -right-1.5 cursor-nwse-resize'],
                      ] as Array<[HandleCorner, string]>
                    ).map(([corner, posCls]) => (
                      <div
                        key={corner}
                        data-scale-handle={corner}
                        onPointerDown={(e) => startLayerScale(e, layerId, corner, b)}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerCancel={handlePointerUp}
                        title="拖动缩放大小"
                        className={`absolute w-3.5 h-3.5 rounded-sm bg-white border-2 border-amber-400 shadow-md hover:scale-125 transition-transform ${posCls}`}
                      />
                    ))}
                </div>
              );
            })}
          </div>

          {!state.subjectOriginalUrl && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-zinc-950/85 border border-zinc-700 text-[11px] text-amber-300 whitespace-nowrap pointer-events-none z-20">
              当前使用示例人物轮廓预览 · 左侧可放入您的人物照片
            </div>
          )}
        </div>
      </div>

      {/* 底部快捷动作条 */}
      <div
        className="flex items-center gap-2 bg-zinc-900/90 border border-zinc-800 rounded-full px-3 py-1.5 shadow-xl relative z-40"
        onClick={(e) => e.stopPropagation()}
      >
        {isHorizontal && (
          <button
            onClick={onFlipLayout}
            className="px-3 py-1 rounded-full text-xs text-zinc-300 hover:text-white hover:bg-zinc-800 flex items-center gap-1.5 transition"
            title="切换左文右人 / 左人右文布局"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-amber-400" />
            <span>左右镜像布局</span>
          </button>
        )}
        <button
          onClick={onShuffleBgSeed}
          className="px-3 py-1 rounded-full text-xs text-zinc-300 hover:text-white hover:bg-zinc-800 flex items-center gap-1.5 transition"
          title="随机变化内置背景纹理光影"
        >
          <RefreshCw className="w-3.5 h-3.5 text-sky-400" />
          <span>换一组纹理光影</span>
        </button>
        {hasTitleSubAdjust && (
          <button
            onClick={alignTitleGroup}
            className="px-3 py-1 rounded-full text-xs text-zinc-300 hover:text-white hover:bg-zinc-800 flex items-center gap-1.5 transition"
            title="把L0/L1/L2/胶囊重新对齐为默认三层结构"
          >
            <AlignCenter className="w-3.5 h-3.5 text-emerald-400" />
            <span>对齐标题组</span>
          </button>
        )}
        {hasAnyManualAdjustment && (
          <button
            onClick={resetAllLayers}
            className="px-3 py-1 rounded-full text-xs text-zinc-300 hover:text-white hover:bg-zinc-800 flex items-center gap-1.5 transition"
            title="把所有元素恢复默认大小与位置"
          >
            <RotateCcw className="w-3.5 h-3.5 text-zinc-400" />
            <span>全部重置</span>
          </button>
        )}
        <button
          onClick={onExportSingle}
          className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-400 text-zinc-950 hover:bg-amber-300 flex items-center gap-1.5 transition"
        >
          <Download className="w-3.5 h-3.5" />
          <span>保存 {spec.key} 封面</span>
        </button>
        {state.showSafeZones && (
          <span className="hidden md:flex items-center gap-1 text-[11px] text-sky-300 pl-2 border-l border-zinc-700">
            <ShieldAlert className="w-3.5 h-3.5" /> 导出自动隐藏参考线
          </span>
        )}
      </div>
    </main>
  );
};
