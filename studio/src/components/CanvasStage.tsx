import React, { useEffect, useRef, useState } from 'react';
import {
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
  InteractiveLayerId,
  LayerBounds,
  LayerBoundsMap,
} from '../types/cover';
import { renderCoverToCanvas } from '../utils/coverRenderer';

interface CanvasStageProps {
  state: CoverState;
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

const LAYER_ORDER: InteractiveLayerId[] = ['secondary', 'subject', 'title'];

export const CanvasStage: React.FC<CanvasStageProps> = ({
  state,
  onUpdateFields,
  onFlipLayout,
  onShuffleBgSeed,
  onExportSingle,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageBoxRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragSession | null>(null);

  const [rendering, setRendering] = useState(false);
  const [boundsMap, setBoundsMap] = useState<LayerBoundsMap>({
    title: null,
    subject: null,
    secondary: null,
  });
  const [selectedLayer, setSelectedLayer] = useState<InteractiveLayerId | null>(null);
  const [hoveredLayer, setHoveredLayer] = useState<InteractiveLayerId | null>(null);
  const [snapCenterLine, setSnapCenterLine] = useState(false);

  const spec = ASPECT_RATIOS[state.aspectRatio];
  const tpl = TEMPLATE_MAP[state.templateId];
  const isHorizontal = state.aspectRatio === '16:9' || state.aspectRatio === '4:3';

  // 实时渲染画布并采集各图层精确像素包围盒
  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    setRendering(true);
    const rafId = requestAnimationFrame(() => {
      renderCoverToCanvas(canvas, state, { includeSafeZones: true })
        .then((nextBounds) => {
          if (!cancelled && nextBounds) {
            setBoundsMap(nextBounds);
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

  // 如果当前选中图层被清空或切换到整图模式，自动取消选中
  useEffect(() => {
    if (selectedLayer && !boundsMap[selectedLayer]) {
      setSelectedLayer(null);
    }
  }, [boundsMap, selectedLayer]);

  // 键盘微调（方向键移动 + Esc 取消选中）
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!selectedLayer) return;
      const tag = (document.activeElement?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape') {
        setSelectedLayer(null);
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
      if (selectedLayer === 'title') {
        onUpdateFields({
          titleOffsetX: clamp(state.titleOffsetX + dx, -500, 500),
          titleOffsetY: clamp(state.titleOffsetY + dy, -500, 500),
        });
      } else if (selectedLayer === 'subject') {
        onUpdateFields({
          subjectOffsetX: clamp(state.subjectOffsetX + dx, -550, 550),
          subjectOffsetY: clamp(state.subjectOffsetY + dy, -550, 550),
        });
      } else if (selectedLayer === 'secondary') {
        onUpdateFields({
          secondaryOffsetX: clamp(state.secondaryOffsetX + dx, -550, 550),
          secondaryOffsetY: clamp(state.secondaryOffsetY + dy, -550, 550),
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedLayer, state, onUpdateFields]);

  const getLayerValues = (layer: InteractiveLayerId) => {
    if (layer === 'title') {
      return {
        offsetX: state.titleOffsetX,
        offsetY: state.titleOffsetY,
        scale: state.titleScale,
        minScale: 0.45,
        maxScale: 2.0,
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
    return {
      offsetX: state.secondaryOffsetX,
      offsetY: state.secondaryOffsetY,
      scale: state.secondaryScale,
      minScale: 0.3,
      maxScale: 2.2,
    };
  };

  const resetLayer = (layer: InteractiveLayerId) => {
    if (layer === 'title') {
      onUpdateFields({ titleOffsetX: 0, titleOffsetY: 0, titleScale: 1 });
    } else if (layer === 'subject') {
      onUpdateFields({ subjectOffsetX: 0, subjectOffsetY: 0, subjectScale: 1 });
    } else {
      onUpdateFields({ secondaryOffsetX: 0, secondaryOffsetY: 0, secondaryScale: 1 });
    }
  };

  const resetAllLayers = () => {
    onUpdateFields({
      titleOffsetX: 0,
      titleOffsetY: 0,
      titleScale: 1,
      subjectOffsetX: 0,
      subjectOffsetY: 0,
      subjectScale: 1,
      secondaryOffsetX: 0,
      secondaryOffsetY: 0,
      secondaryScale: 1,
    });
  };

  const startLayerMove = (
    e: React.PointerEvent<HTMLDivElement>,
    layer: InteractiveLayerId
  ) => {
    e.stopPropagation();
    const box = stageBoxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const vals = getLayerValues(layer);

    setSelectedLayer(layer);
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

    // 锚点：人物以底部中点为缩放锚点（脚稳头缩放），标题以正中心为缩放锚点
    const anchorCanvasX = bounds.x + bounds.width / 2;
    const anchorCanvasY =
      layer === 'title' ? bounds.y + bounds.height / 2 : bounds.y + bounds.height;

    const anchorClientX = rect.left + (anchorCanvasX / spec.width) * rect.width;
    const anchorClientY = rect.top + (anchorCanvasY / spec.height) * rect.height;
    const startDist = Math.max(
      24,
      Math.hypot(e.clientX - anchorClientX, e.clientY - anchorClientY)
    );

    setSelectedLayer(layer);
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
      let nextX = clamp(drag.startOffsetX + dx, -550, 550);
      const nextY = clamp(drag.startOffsetY + dy, -550, 550);

      // 中心线磁吸（|offsetX| < 10 时吸附回 0）
      if (Math.abs(nextX) < 10) {
        nextX = 0;
        setSnapCenterLine(true);
      } else {
        setSnapCenterLine(false);
      }

      if (drag.layer === 'title') {
        onUpdateFields({ titleOffsetX: nextX, titleOffsetY: nextY });
      } else if (drag.layer === 'subject') {
        onUpdateFields({ subjectOffsetX: nextX, subjectOffsetY: nextY });
      } else {
        onUpdateFields({ secondaryOffsetX: nextX, secondaryOffsetY: nextY });
      }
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

      if (drag.layer === 'title') {
        onUpdateFields({ titleScale: nextScale });
      } else if (drag.layer === 'subject') {
        onUpdateFields({ subjectScale: nextScale });
      } else {
        onUpdateFields({ secondaryScale: nextScale });
      }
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

  const hasAnyManualAdjustment =
    state.titleOffsetX !== 0 ||
    state.titleOffsetY !== 0 ||
    state.titleScale !== 1 ||
    state.subjectOffsetX !== 0 ||
    state.subjectOffsetY !== 0 ||
    state.subjectScale !== 1 ||
    state.secondaryOffsetX !== 0 ||
    state.secondaryOffsetY !== 0 ||
    state.secondaryScale !== 1;

  return (
    <main
      className="flex-1 min-w-0 bg-zinc-950 flex flex-col items-center justify-between p-4 relative overflow-hidden select-none"
      onClick={() => setSelectedLayer(null)}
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
            点击画布元素可拖动位置、拉四角缩放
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
          {/* 画布本体（内部裁切保持圆角） */}
          <canvas
            ref={canvasRef}
            onClick={() => setSelectedLayer(null)}
            className="w-full h-full object-contain block rounded-xl"
          />

          {/* 中心磁吸辅助线 */}
          {snapCenterLine && (
            <div className="absolute inset-y-0 left-1/2 -translate-x-px w-[1.5px] border-l border-dashed border-amber-400 pointer-events-none z-20" />
          )}

          {/* 交互选中与拖拽覆盖层（限画布区域内渲染，绝不遮挡顶部/底部按钮，永不写入导出图像） */}
          <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden rounded-xl">
            {LAYER_ORDER.map((layerId) => {
              const b = boundsMap[layerId];
              if (!b) return null;

              const isSelected = selectedLayer === layerId;
              const isHovered = hoveredLayer === layerId;
              const vals = getLayerValues(layerId);

              // 将选框与四角手柄钳制在画布可视范围内，避免拖出画布后手柄不可见
              const pad = 6;
              const visLeft = Math.max(pad, b.x);
              const visTop = Math.max(pad, b.y);
              const visRight = Math.min(spec.width - pad, b.x + b.width);
              const visBottom = Math.min(spec.height - pad, b.y + b.height);
              const visW = Math.max(40, visRight - visLeft);
              const visH = Math.max(40, visBottom - visTop);

              const leftPct = (visLeft / spec.width) * 100;
              const topPct = (visTop / spec.height) * 100;
              const widthPct = (visW / spec.width) * 100;
              const heightPct = (visH / spec.height) * 100;
              const labelInsideTop = visTop < 54;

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
                    setSelectedLayer(layerId);
                  }}
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    width: `${widthPct}%`,
                    height: `${heightPct}%`,
                    touchAction: 'none',
                  }}
                  className={`absolute pointer-events-auto cursor-move transition-colors ${
                    isSelected
                      ? 'ring-2 ring-amber-400 bg-amber-400/[0.04] z-30'
                      : isHovered
                      ? 'ring-1 ring-dashed ring-amber-300/80 bg-white/[0.02] z-20'
                      : 'ring-1 ring-transparent z-10'
                  }`}
                >
                  {/* 悬停/选中时的顶角标签与快捷重置 */}
                  {(isSelected || isHovered) && (
                    <div
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      className={`absolute left-1.5 flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold whitespace-nowrap shadow-lg ${
                        labelInsideTop ? 'top-1.5' : '-top-7'
                      } ${
                        isSelected
                          ? 'bg-amber-400 text-zinc-950'
                          : 'bg-zinc-900/90 text-zinc-200 border border-zinc-700'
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
                          title="重置该图层位置与大小"
                          className="ml-1 px-1 py-0.5 rounded bg-zinc-950/20 hover:bg-zinc-950/35 text-[10px] flex items-center gap-0.5"
                        >
                          <RotateCcw className="w-2.5 h-2.5" />
                          <span>重置</span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* 选中状态下的四角缩放手柄 */}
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
        {hasAnyManualAdjustment && (
          <button
            onClick={resetAllLayers}
            className="px-3 py-1 rounded-full text-xs text-zinc-300 hover:text-white hover:bg-zinc-800 flex items-center gap-1.5 transition"
            title="把所有标题和人物恢复默认大小与位置"
          >
            <RotateCcw className="w-3.5 h-3.5 text-zinc-400" />
            <span>重置位置大小</span>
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
