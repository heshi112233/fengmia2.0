import React, { useState } from 'react';
import {
  Bot,
  Check,
  Cloud,
  Copy,
  Cpu,
  KeyRound,
  Power,
  RefreshCw,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';
import { AgentLogItem } from '../types/cover';
import {
  BridgeSettings,
  TakeoverComputeMode,
  buildHttpApiGuide,
  buildMcpConfigJson,
  buildTakeoverPrompt,
  generateTakeoverCode,
} from '../utils/agentTakeover';

interface AgentTakeoverModalProps {
  open: boolean;
  onClose: () => void;
  settings: BridgeSettings;
  onUpdateSettings: (next: BridgeSettings) => void;
  bridgeConnected: boolean;
  activeAgentName: string;
  logs: AgentLogItem[];
  onClearLogs: () => void;
  onTestSelfCommand: () => void;
}

export const AgentTakeoverModal: React.FC<AgentTakeoverModalProps> = ({
  open,
  onClose,
  settings,
  onUpdateSettings,
  bridgeConnected,
  activeAgentName,
  logs,
  onClearLogs,
  onTestSelfCommand,
}) => {
  const [copied, setCopied] = useState<'prompt' | 'code' | 'mcp' | 'http' | null>(null);

  if (!open) return null;

  const takeoverPrompt = buildTakeoverPrompt(settings);
  const mcpJson = buildMcpConfigJson(
    'C:/Users/尚大剪辑/.gemini/antigravity/scratch/xiaolin-cover-studio',
    settings
  );
  const httpGuide = buildHttpApiGuide(
    settings.bridgeUrl,
    settings.takeoverCode,
    settings.computeMode
  );

  const copyText = async (
    kind: 'prompt' | 'code' | 'mcp' | 'http',
    text: string
  ) => {
    await navigator.clipboard.writeText(text);
    setCopied(kind);
    setTimeout(() => setCopied(null), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 标题栏 */}
        <div className="px-5 py-3.5 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-zinc-100">
                AI 接管口令与接口中心（支持 Antigravity / GPT / Claude / Codex）
              </h2>
              <p className="text-[11px] text-zinc-400">
                复制下方「AI 接管口令」直接发送给大模型，大模型即可自动握手并操控本工作台
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 内容滚动区 */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {/* 置顶：内置接管口令卡 */}
          <div className="p-4 rounded-xl bg-gradient-to-br from-amber-500/10 via-zinc-950 to-orange-500/10 border border-amber-400/40 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-amber-400" />
                <span className="font-bold text-zinc-100 text-sm">内置 AI 接管口令</span>
                <span
                  data-testid="takeover-code-badge"
                  className="px-2 py-0.5 rounded-md bg-amber-400/20 border border-amber-400/50 text-amber-300 font-mono font-bold tracking-wider"
                >
                  {settings.takeoverCode}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <label className="flex items-center gap-1 text-[11px] text-zinc-300 bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.requireCode}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, requireCode: e.target.checked })
                    }
                    className="accent-amber-400"
                  />
                  <ShieldCheck className="w-3 h-3 text-emerald-400" />
                  <span>口令校验</span>
                </label>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      ...settings,
                      takeoverCode: generateTakeoverCode(),
                    })
                  }
                  title="生成新的口令码（旧口令立即失效）"
                  className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>刷新口令</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="copy-full-takeover-prompt"
                onClick={() => copyText('prompt', takeoverPrompt)}
                className="flex-1 min-w-[210px] py-2 px-3 rounded-xl font-bold bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-105 text-zinc-950 flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/20"
              >
                {copied === 'prompt' ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                <span>
                  {copied === 'prompt'
                    ? '已复制完整接管口令！直接粘贴给大模型即可'
                    : '一键复制接管口令（直接发给大模型）'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => copyText('code', settings.takeoverCode)}
                className="py-2 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 flex items-center gap-1"
              >
                {copied === 'code' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>仅复制口令码</span>
              </button>
            </div>

            <details className="rounded-lg bg-zinc-950/90 border border-zinc-800">
              <summary className="px-3 py-1.5 text-[11px] text-zinc-400 cursor-pointer hover:text-zinc-200">
                预览口令正文（含云端算力 SOP 与全部操控接口）
              </summary>
              <pre className="px-3 pb-3 pt-1 text-[11px] font-mono text-zinc-300 whitespace-pre-wrap max-h-44 overflow-y-auto leading-relaxed">
                {takeoverPrompt}
              </pre>
            </details>
          </div>

          {/* 接管后算力调度策略 */}
          <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-zinc-200">接管后算力调度策略</span>
              <span className="text-[11px] text-sky-300">
                {settings.computeMode === 'cloud-first'
                  ? '当前：云端算力为主'
                  : '当前：本地渲染为主'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(
                [
                  {
                    id: 'cloud-first' as TakeoverComputeMode,
                    icon: Cloud,
                    title: '桌面端 AI 云端算力为主（推荐）',
                    desc: '文案策划、大片底图/整图、人像精修优先用云端大模型与生图算力完成，工坊专注零乱码排版与四画幅输出。',
                  },
                  {
                    id: 'local-first' as TakeoverComputeMode,
                    icon: Cpu,
                    title: '本地浏览器渲染为主',
                    desc: '优先调用工坊内置程序化底图与本地浏览器 WASM 自动人像抠图，零云端生图消耗。',
                  },
                ]
              ).map((opt) => {
                const active = settings.computeMode === opt.id;
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`compute-mode-${opt.id}`}
                    onClick={() =>
                      onUpdateSettings({ ...settings, computeMode: opt.id })
                    }
                    className={`text-left p-2.5 rounded-xl border transition space-y-1 ${
                      active
                        ? 'bg-sky-500/15 border-sky-400/60 text-zinc-100'
                        : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:border-zinc-600'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-xs">
                      <Icon
                        className={`w-3.5 h-3.5 ${
                          active ? 'text-sky-300' : 'text-zinc-500'
                        }`}
                      />
                      <span>{opt.title}</span>
                    </div>
                    <p className="text-[11px] leading-relaxed opacity-85">
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 连接状态与开关 */}
          <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                    !settings.enabled
                      ? 'bg-zinc-600'
                      : bridgeConnected
                      ? 'bg-emerald-400 animate-pulse'
                      : 'bg-amber-400'
                  }`}
                />
                <span className="font-bold text-zinc-200">
                  {!settings.enabled
                    ? '外部网关接管已暂停（仅保留浏览器内 JS API）'
                    : activeAgentName
                    ? `已接管：${activeAgentName} 正在实时操控当前工坊`
                    : bridgeConnected
                    ? '已连接本地 AI 接管网关，把口令发给大模型即可自动接入'
                    : '未检测到本地 5189 网关（请运行 start-studio.bat 或 node agent-bridge.mjs）'}
                </span>
              </div>
              <button
                onClick={() =>
                  onUpdateSettings({ ...settings, enabled: !settings.enabled })
                }
                className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 border shrink-0 transition ${
                  settings.enabled
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-zinc-800 border-zinc-700 text-zinc-300'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                <span>{settings.enabled ? '接管已开启' : '开启接管'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-zinc-400 shrink-0">网关地址：</label>
              <input
                type="text"
                value={settings.bridgeUrl}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, bridgeUrl: e.target.value })
                }
                className="flex-1 rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 font-mono text-zinc-200 focus:outline-none focus:border-amber-400"
              />
              <button
                onClick={onTestSelfCommand}
                className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-amber-300 font-semibold shrink-0"
              >
                本地自检测试
              </button>
            </div>
          </div>

          {/* 方式 1：MCP 配置 */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-zinc-200 flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-amber-400" />
                进阶：接入标准 MCP（Antigravity / Claude Desktop / Cursor）
              </span>
              <button
                onClick={() => copyText('mcp', mcpJson)}
                className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 flex items-center gap-1"
              >
                {copied === 'mcp' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>复制 MCP 配置</span>
              </button>
            </div>
            <pre className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-[11px] font-mono text-zinc-300 overflow-x-auto">
              {mcpJson}
            </pre>
          </div>

          {/* 方式 2：HTTP API 文档 + 浏览器 JS API */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-zinc-200">
                进阶：原始 HTTP REST 文档 & 浏览器 JS API
              </span>
              <button
                onClick={() => copyText('http', httpGuide)}
                className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 flex items-center gap-1"
              >
                {copied === 'http' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>复制接口文档</span>
              </button>
            </div>
            <div className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-400 leading-relaxed">
              <div>
                • 浏览器内置 JS 对象：<code className="text-amber-300">window.__HESHI_STUDIO_API__</code>
              </div>
              <div>
                • 本地 HTTP 网关：<code className="text-sky-300">{settings.bridgeUrl}/api/handshake</code>、
                <code className="text-sky-300">/api/command</code>、<code className="text-sky-300">/api/export</code>
              </div>
            </div>
          </div>

          {/* 操控日志 */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-zinc-200">最近 AI 接管操作日志</span>
              {logs.length > 0 && (
                <button
                  onClick={onClearLogs}
                  className="text-[11px] text-zinc-400 hover:text-zinc-200"
                >
                  清空日志
                </button>
              )}
            </div>
            <div className="rounded-xl bg-zinc-950 border border-zinc-800 p-2.5 max-h-36 overflow-y-auto space-y-1">
              {logs.length === 0 ? (
                <div className="text-[11px] text-zinc-500 text-center py-2">
                  暂无外部接管操作记录
                </div>
              ) : (
                logs.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between text-[11px] py-1 border-b border-zinc-900 last:border-0"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          item.ok
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-rose-500/15 text-rose-300'
                        }`}
                      >
                        {item.source}
                      </span>
                      <span className="text-zinc-200 truncate">{item.summary}</span>
                    </div>
                    <span className="text-zinc-500 font-mono shrink-0 ml-2">
                      {item.time}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
