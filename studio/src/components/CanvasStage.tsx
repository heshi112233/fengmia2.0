import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Download,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { TEMPLATE_MAP } from '../data/templates';
import { ASPECT_RATIOS, CoverState } from '../types/cover';
import { renderCoverToCanvas } from '../utils/coverRenderer';

interface CanvasStageProps {
  state: CoverState;
  onFlipLayout: () => void;
  onShuffleBgSeed: () => void;
  onExportSingle: () => void;
}

export const CanvasStage: React.FC<CanvasStageProps> = ({
  state,
  onFlipLayout,
  onShuffleBgSeed,
  onExportSingle,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [rendering, setRendering] = useState(false);

  const spec = ASPECT_RATIOS[state.aspectRatio];
  const tpl = TEMPLATE_MAP[state.templateId];
  const isHorizontal = state.aspectRatio === '16:9' || state.aspectRatio === '4:3';

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    setRendering(true);
    const timer = setTimeout(() => {
      renderCoverToCanvas(canvas, state, { includeSafeZones: true })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setRendering(false);
        });
    }, 16);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [state]);

  return (
    <main className="flex-1 min-w-0 bg-zinc-950 flex flex-col items-center justify-between p-4 relative overflow-hidden">
      {/* 顶部微状态条 */}
      <div className="w-full flex items-center justify-between text-xs text-zinc-400 px-2">
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-200 font-semibold">
            {tpl.id} · {tpl.name}
          </span>
          <span className="hidden lg:inline text-zinc-500">{spec.platformHint}</span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <span>{spec.subLabel}</span>
          {rendering && <span className="text-amber-400">渲染中...</span>}
        </div>
      </div>

      {/* 居中高清画布容器 */}
      <div className="flex-1 w-full flex items-center justify-center min-h-0 py-3">
        <div
          className="relative shadow-2xl shadow-black/80 rounded-xl overflow-hidden border border-zinc-800/80 bg-zinc-900 flex items-center justify-center"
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
            className="w-full h-full object-contain block"
          />
          {!state.subjectOriginalUrl && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-zinc-950/85 border border-zinc-700 text-[11px] text-amber-300 whitespace-nowrap pointer-events-none">
              当前使用示例人物轮廓预览 · 左侧可放入您的人物照片
            </div>
          )}
        </div>
      </div>

      {/* 底部快捷动作条 */}
      <div className="flex items-center gap-2 bg-zinc-900/90 border border-zinc-800 rounded-full px-3 py-1.5 shadow-xl">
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
