import React, { useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  PackageCheck,
  Sparkles,
} from 'lucide-react';
import { ASPECT_RATIOS, AspectRatioKey } from '../types/cover';
import { TakeoverComputeMode } from '../utils/agentTakeover';

interface TopBarProps {
  aspectRatio: AspectRatioKey;
  onAspectRatioChange: (ratio: AspectRatioKey) => void;
  showSafeZones: boolean;
  onToggleSafeZones: () => void;
  exportFormat: 'png' | 'jpeg';
  onExportFormatChange: (fmt: 'png' | 'jpeg') => void;
  onExportSingle: () => void;
  onExportAllZip: () => void;
  isExporting: boolean;
  takeoverEnabled: boolean;
  bridgeConnected: boolean;
  computeMode: TakeoverComputeMode;
  activeAgentName: string;
  onCopyTakeoverPrompt: () => Promise<void>;
  onOpenTakeoverModal: () => void;
}

const RATIO_ORDER: AspectRatioKey[] = ['3:4', '16:9', '4:3', '9:16'];

export const TopBar: React.FC<TopBarProps> = ({
  aspectRatio,
  onAspectRatioChange,
  showSafeZones,
  onToggleSafeZones,
  exportFormat,
  onExportFormatChange,
  onExportSingle,
  onExportAllZip,
  isExporting,
  takeoverEnabled,
  bridgeConnected,
  computeMode,
  activeAgentName,
  onCopyTakeoverPrompt,
  onOpenTakeoverModal,
}) => {
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const handleCopyClick = async () => {
    await onCopyTakeoverPrompt();
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  return (
    <header className="h-14 shrink-0 border-b border-zinc-800 bg-zinc-900/90 backdrop-blur px-4 flex items-center justify-between gap-3">
      {/* 左侧品牌 */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 text-zinc-950 text-xs font-black flex items-center justify-center shadow-lg shadow-amber-500/20">
          鹤诗
        </div>
        <div className="leading-tight">
          <div className="text-sm font-bold text-zinc-100 flex items-center gap-1.5">
            鹤诗的封面制作工坊
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
              12模板 × 4画幅
            </span>
          </div>
          <div className="text-[11px] text-zinc-400 hidden sm:block">
            本地秒出 + AI大片双引擎 · 放入人物照与标题即出片
          </div>
        </div>
      </div>

      {/* 中间 4 大画幅切换 */}
      <div className="flex items-center bg-zinc-950 p-1 rounded-xl border border-zinc-800 gap-1">
        {RATIO_ORDER.map((key) => {
          const spec = ASPECT_RATIOS[key];
          const active = aspectRatio === key;
          return (
            <button
              key={key}
              onClick={() => onAspectRatioChange(key)}
              title={spec.platformHint}
              className={`px-2.5 py-1 rounded-lg text-xs transition flex items-center gap-1.5 ${
                active
                  ? 'bg-amber-400 text-zinc-950 font-bold shadow'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/70'
              }`}
            >
              <span>{spec.label}</span>
              <span
                className={`text-[10px] hidden xl:inline ${
                  active ? 'text-zinc-800' : 'text-zinc-500'
                }`}
              >
                {spec.subLabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* 右侧导出与 AI 接管 */}
      <div className="flex items-center gap-2">
        <button
          onClick={handleCopyClick}
          data-agent-action="copy-takeover-prompt"
          title="一键复制内置 AI 接管口令，直接粘贴发送给 GPT / Antigravity / Claude 等大模型即可接管本工坊"
          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition flex items-center gap-1.5 ${
            copiedPrompt
              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
              : 'bg-amber-400/10 hover:bg-amber-400/20 border-amber-400/40 text-amber-300'
          }`}
        >
          {copiedPrompt ? (
            <Check className="w-3.5 h-3.5" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
          <span className="hidden xl:inline">
            {copiedPrompt ? '已复制接管口令' : '复制接管口令'}
          </span>
        </button>

        <button
          onClick={onOpenTakeoverModal}
          data-agent-action="open-takeover"
          title="查看并管理 AI 接管口令、操作日志与 MCP/HTTP 接口"
          className={`px-2.5 py-1.5 rounded-lg text-xs border transition flex items-center gap-1.5 ${
            bridgeConnected
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
              : takeoverEnabled
              ? 'bg-amber-500/10 border-amber-500/35 text-amber-300'
              : 'bg-zinc-800/60 border-zinc-700 text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Bot className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">
            {activeAgentName
              ? `已被 ${activeAgentName} 接管${
                  computeMode === 'cloud-first' ? '·云端' : ''
                }`
              : bridgeConnected
              ? computeMode === 'cloud-first'
                ? 'AI云端接管在线'
                : 'AI接管在线'
              : 'AI接管'}
          </span>
        </button>

        <button
          onClick={onToggleSafeZones}
          title="预览时显示抖音/B站安全线（导出时自动隐藏）"
          className={`px-2.5 py-1.5 rounded-lg text-xs border transition flex items-center gap-1.5 ${
            showSafeZones
              ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
              : 'bg-zinc-800/60 border-zinc-700 text-zinc-400 hover:text-zinc-200'
          }`}
        >
          {showSafeZones ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          <span className="hidden 2xl:inline">安全区</span>
        </button>

        <select
          value={exportFormat}
          onChange={(e) => onExportFormatChange(e.target.value as 'png' | 'jpeg')}
          className="bg-zinc-800 border border-zinc-700 rounded-lg px-2 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-amber-400"
        >
          <option value="png">PNG 无损</option>
          <option value="jpeg">JPG 高清</option>
        </select>

        <button
          onClick={onExportSingle}
          disabled={isExporting}
          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-zinc-100 hover:bg-white text-zinc-950 transition flex items-center gap-1.5 disabled:opacity-50"
        >
          <Download className="w-3.5 h-3.5" />
          <span>导出当前</span>
        </button>

        <button
          onClick={onExportAllZip}
          disabled={isExporting}
          title="一次性渲染并打包下载 3:4 + 16:9 + 4:3 + 9:16 全部 4 种画幅"
          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-105 text-zinc-950 transition flex items-center gap-1.5 shadow-md shadow-amber-500/20 disabled:opacity-50"
        >
          {isExporting ? (
            <Sparkles className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <PackageCheck className="w-3.5 h-3.5" />
          )}
          <span>一键全4画幅</span>
        </button>
      </div>
    </header>
  );
};
