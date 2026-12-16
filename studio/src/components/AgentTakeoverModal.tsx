import React, { useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Power,
  Terminal,
  X,
} from 'lucide-react';
import { AgentLogItem } from '../types/cover';
import {
  BridgeSettings,
  buildHttpApiGuide,
  buildMcpConfigJson,
} from '../utils/agentTakeover';

interface AgentTakeoverModalProps {
  open: boolean;
  onClose: () => void;
  settings: BridgeSettings;
  onUpdateSettings: (next: BridgeSettings) => void;
  bridgeConnected: boolean;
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
  logs,
  onClearLogs,
  onTestSelfCommand,
}) => {
  const [copied, setCopied] = useState<'mcp' | 'http' | null>(null);

  if (!open) return null;

  const mcpJson = buildMcpConfigJson(
    'C:/Users/尚大剪辑/.gemini/antigravity/scratch/xiaolin-cover-studio'
  );
  const httpGuide = buildHttpApiGuide(settings.bridgeUrl);

  const copyText = async (kind: 'mcp' | 'http', text: string) => {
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
        className="w-full max-w-2xl max-h-[86vh] bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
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
                AI 接管接口中心（支持 Antigravity / GPT / Claude / 本地脚本）
              </h2>
              <p className="text-[11px] text-zinc-400">
                允许桌面 AI 直接读写标题、移动缩放每个小标题与卡片、更换人物并导出封面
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
          {/* 连接状态与开关 */}
          <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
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
                    : bridgeConnected
                    ? '已连接本地 AI 接管网关，随时等待桌面 AI 指令'
                    : '未检测到本地 5189 网关（请运行 start-studio.bat 或 node agent-bridge.mjs）'}
                </span>
              </div>
              <button
                onClick={() =>
                  onUpdateSettings({ ...settings, enabled: !settings.enabled })
                }
                className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 border transition ${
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
                方式一：接入标准 MCP（Antigravity / Claude Desktop / Cursor）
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
                方式二：HTTP REST 接口（给 GPT / Python / 本地自动化工具）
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
                <span>复制完整接口文档</span>
              </button>
            </div>
            <div className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-400 leading-relaxed">
              <div>
                • 浏览器内置 JS 对象：<code className="text-amber-300">window.__HESHI_STUDIO_API__</code>（支持{' '}
                <code>getState()</code>、<code>dispatchCommand(cmd)</code>、<code>exportImage()</code>）
              </div>
              <div>
                • 本地 HTTP 网关：<code className="text-sky-300">{settings.bridgeUrl}/api/state</code> 与{' '}
                <code className="text-sky-300">{settings.bridgeUrl}/api/command</code>、
                <code className="text-sky-300">{settings.bridgeUrl}/api/export</code>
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
