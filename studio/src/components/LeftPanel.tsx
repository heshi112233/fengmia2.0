import React, { useRef, useState } from 'react';
import {
  Cpu,
  ImagePlus,
  Plus,
  Scissors,
  Sparkles,
  StickyNote,
  Trash2,
  UserPlus,
  Wand2,
} from 'lucide-react';
import { TEMPLATES } from '../data/templates';
import {
  CardStyleVariant,
  CoverCard,
  CoverState,
  InteractiveLayerId,
  TemplateConfig,
  TemplateGroup,
} from '../types/cover';
import { RemovalProgress } from '../utils/backgroundRemoval';
import { HardwarePreference, HardwareProfile } from '../utils/hardwareProfile';

interface LeftPanelProps {
  state: CoverState;
  selectedLayer: InteractiveLayerId | null;
  onSelectLayer: (layer: InteractiveLayerId | null) => void;
  onUploadSubject: (file: File) => void;
  onClearSubject: () => void;
  onTriggerCutout: () => void;
  cutoutProgress: RemovalProgress | null;
  onToggleUseCutout: (use: boolean) => void;
  hardwareProfile: HardwareProfile | null;
  hardwarePref: HardwarePreference;
  onChangeHardwarePref: (pref: HardwarePreference) => void;
  onUploadSecondary: (file: File) => void;
  onClearSecondary: () => void;
  onUpdateFields: (patch: Partial<CoverState>) => void;
  onSmartParseTitle: () => void;
  onSelectTemplate: (tpl: TemplateConfig) => void;
}

const GROUPS: Array<{ id: TemplateGroup; label: string }> = [
  { id: 'all', label: '全部12套' },
  { id: 'business', label: '商业博弈' },
  { id: 'tech', label: '科技悬疑' },
  { id: 'bright', label: '亮色热梗' },
  { id: 'editorial', label: '纪实专栏' },
];

export const LeftPanel: React.FC<LeftPanelProps> = ({
  state,
  selectedLayer,
  onSelectLayer,
  onUploadSubject,
  onClearSubject,
  onTriggerCutout,
  cutoutProgress,
  onToggleUseCutout,
  hardwareProfile,
  hardwarePref,
  onChangeHardwarePref,
  onUploadSecondary,
  onClearSecondary,
  onUpdateFields,
  onSmartParseTitle,
  onSelectTemplate,
}) => {
  const subjectInputRef = useRef<HTMLInputElement>(null);
  const secondaryInputRef = useRef<HTMLInputElement>(null);
  const [group, setGroup] = useState<TemplateGroup>('all');

  const filteredTemplates =
    group === 'all' ? TEMPLATES : TEMPLATES.filter((t) => t.group === group);

  const handleDropSubject = (e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f && f.type.startsWith('image/')) {
      onUploadSubject(f);
    }
  };

  const handleAddCard = (variant: CardStyleVariant) => {
    const idx = state.cards.length;
    const id = `${Date.now().toString(36)}_${idx}`;
    const preset: Record<CardStyleVariant, Omit<CoverCard, 'id' | 'offsetX' | 'offsetY' | 'scale' | 'rotate' | 'opacity'>> = {
      pill: {
        text: '独家拆解',
        subText: '',
        styleVariant: 'pill',
        bgColor: '#DC2626',
        textColor: '#FFFFFF',
        borderColor: '#FCA5A5',
        borderRadius: 99,
      },
      note: {
        text: '看懂核心逻辑',
        subText: '重点提示',
        styleVariant: 'note',
        bgColor: '#18181B',
        textColor: '#FEF08A',
        borderColor: '#F59E0B',
        borderRadius: 18,
      },
      stat: {
        text: '暴涨 320%',
        subText: '关键数据',
        styleVariant: 'stat',
        bgColor: '#0F172A',
        textColor: '#38BDF8',
        borderColor: '#0EA5E9',
        borderRadius: 16,
      },
    };
    const p = preset[variant];
    const newCard: CoverCard = {
      id,
      ...p,
      offsetX: ((idx % 3) - 1) * 140,
      offsetY: 30 + Math.floor(idx / 3) * 90,
      scale: 1,
      rotate: variant === 'note' ? -3 : 0,
      opacity: 0.96,
    };
    onUpdateFields({ cards: [...state.cards, newCard] });
    onSelectLayer(`card:${id}`);
  };

  return (
    <aside className="w-[340px] shrink-0 border-r border-zinc-800 bg-zinc-900/60 flex flex-col overflow-y-auto p-3.5 gap-4">
      {/* 1. 人物照片区 */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
            <span className="w-4 h-4 rounded-full bg-amber-400 text-zinc-950 text-[10px] font-black flex items-center justify-center">
              1
            </span>
            放入人物照片
          </h2>
          {state.subjectOriginalUrl && (
            <button
              onClick={onClearSubject}
              className="text-[11px] text-zinc-400 hover:text-rose-400 flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" /> 恢复示例人像
            </button>
          )}
        </div>

        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDropSubject}
          onClick={() => subjectInputRef.current?.click()}
          className="border border-dashed border-zinc-700 hover:border-amber-400/70 bg-zinc-950/70 rounded-xl p-3 cursor-pointer transition flex items-center gap-3"
        >
          <input
            ref={subjectInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onUploadSubject(f);
              e.target.value = '';
            }}
          />
          {state.subjectOriginalUrl ? (
            <img
              src={
                state.useCutout && state.subjectCutoutUrl
                  ? state.subjectCutoutUrl
                  : state.subjectOriginalUrl
              }
              alt="主角预览"
              className="w-12 h-14 object-cover rounded-lg bg-zinc-800 shrink-0"
            />
          ) : (
            <div className="w-12 h-14 rounded-lg bg-zinc-800/80 flex items-center justify-center text-zinc-400 shrink-0">
              <ImagePlus className="w-5 h-5" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-zinc-200 truncate">
              {state.subjectOriginalUrl ? '点击更换人物照片' : '点击或拖入人物半身照'}
            </div>
            <div className="text-[11px] text-zinc-400 mt-0.5">
              支持 JPG/PNG/透明底，浅色衬衫效果更佳
            </div>
          </div>
        </div>

        {/* 一键抠图与模式切换 */}
        <div className="flex items-center gap-2">
          <button
            onClick={onTriggerCutout}
            disabled={
              !state.subjectOriginalUrl ||
              (cutoutProgress !== null &&
                (cutoutProgress.stage === 'loading' ||
                  cutoutProgress.stage === 'processing'))
            }
            className="flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-amber-300 disabled:opacity-40 flex items-center justify-center gap-1.5 transition"
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>{state.subjectCutoutUrl ? '重新本地抠图' : '一键本地AI抠图'}</span>
          </button>

          <button
            onClick={() => onToggleUseCutout(!state.useCutout)}
            className={`py-1.5 px-2.5 rounded-lg text-xs border transition ${
              state.useCutout
                ? 'bg-amber-400/15 border-amber-400/50 text-amber-300'
                : 'bg-sky-500/15 border-sky-500/40 text-sky-300'
            }`}
            title="切换抠图背光融合 vs 现场实拍整图直出"
          >
            {state.useCutout ? '抠图模式' : '实拍整图'}
          </button>
        </div>

        {/* 硬件算力自适应状态条（绝不写死型号，动态适配当前电脑） */}
        <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-zinc-950/80 border border-zinc-800/90 text-[10px]">
          <div
            className="flex items-center gap-1 min-w-0 text-zinc-400"
            title={
              hardwareProfile
                ? `显卡：${hardwareProfile.gpuRenderer}\n线程：${hardwareProfile.cpuCores} 核\n策略：${hardwareProfile.resolved.reason}`
                : '正在探测当前硬件配置...'
            }
          >
            <Cpu className="w-3 h-3 text-sky-400 shrink-0" />
            <span className="truncate">
              {hardwareProfile
                ? `${hardwareProfile.resolved.tierLabel} · ${hardwareProfile.gpuRenderer}`
                : '探测本机显卡与硬件中...'}
            </span>
          </div>
          <select
            data-testid="hardware-pref-select"
            value={hardwarePref}
            onChange={(e) => onChangeHardwarePref(e.target.value as HardwarePreference)}
            className="bg-zinc-900 border border-zinc-700 rounded px-1.5 py-0.5 text-[10px] text-zinc-200 focus:outline-none focus:border-amber-400 shrink-0"
          >
            <option value="auto">自动适配当前配置</option>
            <option value="gpu-fp16">GPU 硬件加速(fp16)</option>
            <option value="cpu-fp16">CPU 多核均衡(fp16)</option>
            <option value="cpu-quint8">CPU 轻量省内存</option>
          </select>
        </div>

        {cutoutProgress && (
          <div className="rounded-lg bg-zinc-950 border border-zinc-800 p-2 space-y-1">
            <div className="flex justify-between text-[11px]">
              <span
                className={
                  cutoutProgress.stage === 'error' ? 'text-rose-400' : 'text-zinc-300'
                }
              >
                {cutoutProgress.message}
              </span>
              <span className="text-amber-300 font-mono">{cutoutProgress.percent}%</span>
            </div>
            <div className="h-1 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all ${
                  cutoutProgress.stage === 'error' ? 'bg-rose-500' : 'bg-amber-400'
                }`}
                style={{ width: `${cutoutProgress.percent}%` }}
              />
            </div>
          </div>
        )}

        {/* 可选副人物 / 大佬 / 道具 */}
        <div className="flex items-center gap-2 pt-0.5">
          <input
            ref={secondaryInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onUploadSecondary(f);
              e.target.value = '';
            }}
          />
          <button
            onClick={() => secondaryInputRef.current?.click()}
            className="flex-1 py-1.5 px-2.5 rounded-lg text-[11px] bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 flex items-center justify-center gap-1.5"
          >
            <UserPlus className="w-3.5 h-3.5 text-zinc-400" />
            {state.secondaryUrl ? '更换对标大佬/道具图' : '+ 叠加大佬头像/产品道具(可选)'}
          </button>
          {state.secondaryUrl && (
            <button
              onClick={onClearSecondary}
              className="p-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-rose-400"
              title="移除副人物"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </section>

      <div className="border-t border-zinc-800/80" />

      {/* 2. 封面标题输入与智能重构 */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
            <span className="w-4 h-4 rounded-full bg-amber-400 text-zinc-950 text-[10px] font-black flex items-center justify-center">
              2
            </span>
            输入短视频封面标题
          </h2>
        </div>

        <textarea
          rows={2}
          value={state.rawTitleInput}
          onChange={(e) => onUpdateFields({ rawTitleInput: e.target.value })}
          placeholder="输入视频原标题，例如：英伟达暴跌背后到底发生了什么？"
          className="w-full rounded-xl bg-zinc-950 border border-zinc-700 focus:border-amber-400 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none resize-none"
        />

        <button
          onClick={onSmartParseTitle}
          className="w-full py-2 px-3 rounded-xl text-xs font-bold bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-300 flex items-center justify-center gap-1.5 transition"
        >
          <Wand2 className="w-3.5 h-3.5" />
          <span>智能拆行 + 配英文微标 + 推荐模板</span>
        </button>

        {/* 三层文本精修框（聚焦即在画布选中） */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[11px] text-zinc-400 block mb-1">第1行（引子）</label>
            <input
              type="text"
              value={state.line1}
              onFocus={() => onSelectLayer('line1')}
              onChange={(e) => onUpdateFields({ line1: e.target.value })}
              className={`w-full rounded-lg bg-zinc-950 border px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none ${
                selectedLayer === 'line1'
                  ? 'border-amber-400'
                  : 'border-zinc-800 focus:border-amber-400'
              }`}
            />
          </div>
          <div>
            <label className="text-[11px] text-zinc-400 block mb-1">第2行（爆点大词）</label>
            <input
              type="text"
              value={state.line2}
              onFocus={() => onSelectLayer('line2')}
              onChange={(e) => onUpdateFields({ line2: e.target.value })}
              className={`w-full rounded-lg bg-zinc-950 border px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none ${
                selectedLayer === 'line2'
                  ? 'border-amber-400'
                  : 'border-zinc-800 focus:border-amber-400'
              }`}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[11px] text-zinc-400 block mb-1">高亮变色关键词</label>
            <input
              type="text"
              value={state.highlightWords}
              onChange={(e) => onUpdateFields({ highlightWords: e.target.value })}
              placeholder="空格或逗号分隔"
              className="w-full rounded-lg bg-zinc-950 border border-zinc-800 focus:border-amber-400 px-2.5 py-1.5 text-xs text-amber-300 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-[11px] text-zinc-400 block mb-1">追问 / 栏目胶囊</label>
            <input
              type="text"
              value={state.badgeText}
              onFocus={() => onSelectLayer('badge')}
              onChange={(e) => onUpdateFields({ badgeText: e.target.value })}
              className={`w-full rounded-lg bg-zinc-950 border px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none ${
                selectedLayer === 'badge'
                  ? 'border-amber-400'
                  : 'border-zinc-800 focus:border-amber-400'
              }`}
            />
          </div>
        </div>

        <div>
          <label className="text-[11px] text-zinc-400 block mb-1">L0 英文微副标（高级感灵魂）</label>
          <input
            type="text"
            value={state.enSubtitle}
            onFocus={() => onSelectLayer('enSubtitle')}
            onChange={(e) => onUpdateFields({ enSubtitle: e.target.value })}
            className={`w-full rounded-lg bg-zinc-950 border px-2.5 py-1.5 text-[11px] tracking-wider uppercase text-zinc-300 focus:outline-none ${
              selectedLayer === 'enSubtitle'
                ? 'border-amber-400'
                : 'border-zinc-800 focus:border-amber-400'
            }`}
          />
        </div>
      </section>

      <div className="border-t border-zinc-800/80" />

      {/* 自由信息卡片 / 贴纸 */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
            <StickyNote className="w-3.5 h-3.5 text-amber-400" />
            自由卡片 / 贴纸（画布可拖可缩）
          </h2>
          <span className="text-[10px] text-zinc-500">{state.cards.length} 张</span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => handleAddCard('pill')}
            className="py-1.5 px-1.5 rounded-lg text-[11px] bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 flex items-center justify-center gap-1"
          >
            <Plus className="w-3 h-3 text-rose-400" /> 胶囊标签
          </button>
          <button
            type="button"
            onClick={() => handleAddCard('note')}
            className="py-1.5 px-1.5 rounded-lg text-[11px] bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 flex items-center justify-center gap-1"
          >
            <Plus className="w-3 h-3 text-amber-400" /> 便签卡片
          </button>
          <button
            type="button"
            onClick={() => handleAddCard('stat')}
            className="py-1.5 px-1.5 rounded-lg text-[11px] bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 flex items-center justify-center gap-1"
          >
            <Plus className="w-3 h-3 text-sky-400" /> 数据卡片
          </button>
        </div>

        {state.cards.length > 0 && (
          <div className="space-y-1.5">
            {state.cards.map((card) => {
              const cid: InteractiveLayerId = `card:${card.id}`;
              const active = selectedLayer === cid;
              return (
                <div
                  key={card.id}
                  onClick={() => onSelectLayer(cid)}
                  className={`p-2 rounded-lg border cursor-pointer transition space-y-1.5 ${
                    active
                      ? 'bg-zinc-800/80 border-amber-400'
                      : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={card.text}
                      onChange={(e) =>
                        onUpdateFields({
                          cards: state.cards.map((c) =>
                            c.id === card.id ? { ...c, text: e.target.value } : c
                          ),
                        })
                      }
                      placeholder="卡片主文字"
                      className="flex-1 min-w-0 bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdateFields({
                          cards: state.cards.filter((c) => c.id !== card.id),
                        });
                        if (active) onSelectLayer(null);
                      }}
                      className="p-1 text-zinc-400 hover:text-rose-400"
                      title="删除卡片"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {card.styleVariant !== 'pill' && (
                    <input
                      type="text"
                      value={card.subText}
                      onChange={(e) =>
                        onUpdateFields({
                          cards: state.cards.map((c) =>
                            c.id === card.id ? { ...c, subText: e.target.value } : c
                          ),
                        })
                      }
                      placeholder="卡片副标题（可选）"
                      className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-[11px] text-zinc-300 focus:outline-none focus:border-amber-400"
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="border-t border-zinc-800/80" />

      {/* 3. 12 套模板画廊 */}
      <section className="space-y-2.5 pb-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            商业金融类模板
          </h2>
          <span className="text-[11px] text-zinc-500">当前 {state.templateId}</span>
        </div>

        <div className="flex flex-wrap gap-1">
          {GROUPS.map((g) => (
            <button
              key={g.id}
              onClick={() => setGroup(g.id)}
              className={`px-2 py-1 rounded-md text-[11px] transition ${
                group === g.id
                  ? 'bg-zinc-200 text-zinc-950 font-bold'
                  : 'bg-zinc-950 text-zinc-400 hover:text-zinc-200 border border-zinc-800'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {filteredTemplates.map((tpl) => {
            const active = state.templateId === tpl.id;
            const handleAddCard = (variant: CardStyleVariant) => {
    const idx = state.cards.length;
    const id = `${Date.now().toString(36)}_${idx}`;
    const preset: Record<CardStyleVariant, Omit<CoverCard, 'id' | 'offsetX' | 'offsetY' | 'scale' | 'rotate' | 'opacity'>> = {
      pill: {
        text: '独家拆解',
        subText: '',
        styleVariant: 'pill',
        bgColor: '#DC2626',
        textColor: '#FFFFFF',
        borderColor: '#FCA5A5',
        borderRadius: 99,
      },
      note: {
        text: '看懂核心逻辑',
        subText: '重点提示',
        styleVariant: 'note',
        bgColor: '#18181B',
        textColor: '#FEF08A',
        borderColor: '#F59E0B',
        borderRadius: 18,
      },
      stat: {
        text: '暴涨 320%',
        subText: '关键数据',
        styleVariant: 'stat',
        bgColor: '#0F172A',
        textColor: '#38BDF8',
        borderColor: '#0EA5E9',
        borderRadius: 16,
      },
    };
    const p = preset[variant];
    const newCard: CoverCard = {
      id,
      ...p,
      offsetX: ((idx % 3) - 1) * 140,
      offsetY: 30 + Math.floor(idx / 3) * 90,
      scale: 1,
      rotate: variant === 'note' ? -3 : 0,
      opacity: 0.96,
    };
    onUpdateFields({ cards: [...state.cards, newCard] });
    onSelectLayer(`card:${id}`);
  };

  return (
              <button
                key={tpl.id}
                onClick={() => onSelectTemplate(tpl)}
                title={tpl.description}
                className={`text-left rounded-xl p-2.5 border transition flex flex-col gap-1.5 ${
                  active
                    ? 'bg-zinc-800/90 border-amber-400 shadow-lg shadow-amber-500/10'
                    : 'bg-zinc-950/70 border-zinc-800 hover:border-zinc-600'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span
                    className={`text-[10px] font-black px-1.5 py-0.5 rounded ${
                      active
                        ? 'bg-amber-400 text-zinc-950'
                        : 'bg-zinc-800 text-zinc-300'
                    }`}
                  >
                    {tpl.id}
                  </span>
                  <div className="flex items-center gap-1">
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/20"
                      style={{ backgroundColor: tpl.bgBaseColor }}
                    />
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/20"
                      style={{ backgroundColor: tpl.highlightTop }}
                    />
                  </div>
                </div>
                <div className="text-xs font-bold text-zinc-100 leading-snug">
                  {tpl.shortName}
                </div>
                <div className="text-[10px] text-zinc-400 truncate">
                  {tpl.samples[0]}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </aside>
  );
};
