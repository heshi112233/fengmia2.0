import React from 'react';
import { Crosshair, RotateCcw, Trash2 } from 'lucide-react';
import {
  CardStyleVariant,
  CoverCard,
  CoverState,
  ElementTransform,
  InteractiveLayerId,
} from '../types/cover';

interface ElementInspectorProps {
  state: CoverState;
  selectedLayer: InteractiveLayerId | null;
  onSelectLayer: (layer: InteractiveLayerId | null) => void;
  onUpdate: (patch: Partial<CoverState>) => void;
}

const ZERO_TF: ElementTransform = { offsetX: 0, offsetY: 0, scale: 1, rotate: 0 };

export const ElementInspector: React.FC<ElementInspectorProps> = ({
  state,
  selectedLayer,
  onSelectLayer,
  onUpdate,
}) => {
  const quickChips: Array<{ id: InteractiveLayerId; label: string }> = [
    { id: 'enSubtitle', label: 'L0英文' },
    { id: 'line1', label: 'L1第1行' },
    { id: 'line2', label: 'L2第2行' },
    { id: 'badge', label: 'L3胶囊' },
    { id: 'subject', label: '主人物' },
    ...state.cards.map((c, idx) => ({
      id: `card:${c.id}` as InteractiveLayerId,
      label: `卡${idx + 1}`,
    })),
  ];

  if (state.secondaryUrl) {
    quickChips.push({ id: 'secondary', label: '副人物' });
  }

  const updateTransformField = (
    key:
      | 'enSubtitleTransform'
      | 'line1Transform'
      | 'line2Transform'
      | 'badgeTransform',
    patch: Partial<ElementTransform>
  ) => {
    onUpdate({ [key]: { ...state[key], ...patch } } as Partial<CoverState>);
  };

  const renderTransformSliders = (
    tf: ElementTransform,
    onChange: (p: Partial<ElementTransform>) => void,
    onReset: () => void,
    allowRotate = true,
    minScale = 0.4,
    maxScale = 2.6
  ) => (
    <div className="space-y-2 text-[11px] text-zinc-400">
      <div className="flex items-center justify-between">
        <span>缩放倍率</span>
        <div className="flex items-center gap-2">
          <span className="text-zinc-200 font-mono">{tf.scale.toFixed(2)}×</span>
          <button
            type="button"
            onClick={onReset}
            className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 flex items-center gap-0.5"
          >
            <RotateCcw className="w-2.5 h-2.5" /> 重置
          </button>
        </div>
      </div>
      <input
        type="range"
        min={minScale}
        max={maxScale}
        step={0.02}
        value={tf.scale}
        onChange={(e) => onChange({ scale: parseFloat(e.target.value) })}
        className="w-full accent-amber-400"
      />

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="flex justify-between mb-0.5">
            <span>独立水平</span>
            <span className="text-zinc-200 font-mono">{tf.offsetX}</span>
          </label>
          <input
            type="range"
            min={-550}
            max={550}
            step={4}
            value={tf.offsetX}
            onChange={(e) => onChange({ offsetX: parseInt(e.target.value, 10) })}
            className="w-full accent-amber-400"
          />
        </div>
        <div>
          <label className="flex justify-between mb-0.5">
            <span>独立垂直</span>
            <span className="text-zinc-200 font-mono">{tf.offsetY}</span>
          </label>
          <input
            type="range"
            min={-550}
            max={550}
            step={4}
            value={tf.offsetY}
            onChange={(e) => onChange({ offsetY: parseInt(e.target.value, 10) })}
            className="w-full accent-amber-400"
          />
        </div>
      </div>

      {allowRotate && (
        <>
          <label className="flex justify-between">
            <span>独立旋转角度</span>
            <span className="text-zinc-200 font-mono">{tf.rotate}°</span>
          </label>
          <input
            type="range"
            min={-25}
            max={25}
            step={1}
            value={tf.rotate}
            onChange={(e) => onChange({ rotate: parseInt(e.target.value, 10) })}
            className="w-full accent-amber-400"
          />
        </>
      )}
    </div>
  );

  const selectedCard: CoverCard | undefined =
    selectedLayer && selectedLayer.startsWith('card:')
      ? state.cards.find((c) => c.id === selectedLayer.slice(5))
      : undefined;

  const updateCard = (id: string, patch: Partial<CoverCard>) => {
    onUpdate({
      cards: state.cards.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };

  return (
    <section className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2.5">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
          <Crosshair className="w-3.5 h-3.5" />
          逐个小标题 & 卡片精调
        </h3>
        {selectedLayer && (
          <button
            type="button"
            onClick={() => onSelectLayer(null)}
            className="text-[10px] text-zinc-400 hover:text-zinc-200"
          >
            取消选中
          </button>
        )}
      </div>

      {/* 快速点选元素胶囊 */}
      <div className="flex flex-wrap gap-1">
        {quickChips.map((chip) => {
          const active = selectedLayer === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => onSelectLayer(active ? null : chip.id)}
              className={`px-2 py-0.5 rounded-md text-[11px] border transition ${
                active
                  ? 'bg-amber-400 text-zinc-950 font-bold border-amber-400'
                  : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-600'
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {!selectedLayer && (
        <div className="text-[11px] text-zinc-500 leading-relaxed">
          点击上方小标签或直接在画布中点击任意小标题、胶囊、卡片或人物，即可展开该元素的独立调节面板。
        </div>
      )}

      {selectedLayer === 'enSubtitle' && (
        <div className="space-y-2.5 pt-1 border-t border-zinc-800">
          <input
            type="text"
            value={state.enSubtitle}
            onChange={(e) => onUpdate({ enSubtitle: e.target.value })}
            placeholder="英文微副标内容"
            className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1 text-xs text-zinc-100 uppercase focus:outline-none focus:border-amber-400"
          />
          {renderTransformSliders(
            state.enSubtitleTransform,
            (p) => updateTransformField('enSubtitleTransform', p),
            () => onUpdate({ enSubtitleTransform: ZERO_TF, enSubtitleColor: '' })
          )}
          <div className="flex items-center justify-between text-[11px] text-zinc-300">
            <span>独立字色</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={state.enSubtitleColor || '#FFFFFF'}
                onChange={(e) => onUpdate({ enSubtitleColor: e.target.value })}
                className="w-6 h-5 bg-transparent border-0 cursor-pointer"
              />
              {state.enSubtitleColor && (
                <button
                  type="button"
                  onClick={() => onUpdate({ enSubtitleColor: '' })}
                  className="text-[10px] text-zinc-400 hover:text-zinc-200"
                >
                  跟随模板
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {selectedLayer === 'line1' && (
        <div className="space-y-2.5 pt-1 border-t border-zinc-800">
          <input
            type="text"
            value={state.line1}
            onChange={(e) => onUpdate({ line1: e.target.value })}
            placeholder="第1行标题"
            className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1 text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
          />
          {renderTransformSliders(
            state.line1Transform,
            (p) => updateTransformField('line1Transform', p),
            () => onUpdate({ line1Transform: ZERO_TF, line1Color: '' })
          )}
          <div className="flex items-center justify-between text-[11px] text-zinc-300">
            <span>独立主字色</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={state.line1Color || state.primaryColor}
                onChange={(e) => onUpdate({ line1Color: e.target.value })}
                className="w-6 h-5 bg-transparent border-0 cursor-pointer"
              />
              {state.line1Color && (
                <button
                  type="button"
                  onClick={() => onUpdate({ line1Color: '' })}
                  className="text-[10px] text-zinc-400 hover:text-zinc-200"
                >
                  跟随主色
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {selectedLayer === 'line2' && (
        <div className="space-y-2.5 pt-1 border-t border-zinc-800">
          <input
            type="text"
            value={state.line2}
            onChange={(e) => onUpdate({ line2: e.target.value })}
            placeholder="第2行爆点标题"
            className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1 text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
          />
          {renderTransformSliders(
            state.line2Transform,
            (p) => updateTransformField('line2Transform', p),
            () => onUpdate({ line2Transform: ZERO_TF, line2Color: '' })
          )}
          <div className="flex items-center justify-between text-[11px] text-zinc-300">
            <span>独立主字色</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={state.line2Color || state.primaryColor}
                onChange={(e) => onUpdate({ line2Color: e.target.value })}
                className="w-6 h-5 bg-transparent border-0 cursor-pointer"
              />
              {state.line2Color && (
                <button
                  type="button"
                  onClick={() => onUpdate({ line2Color: '' })}
                  className="text-[10px] text-zinc-400 hover:text-zinc-200"
                >
                  跟随主色
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {selectedLayer === 'badge' && (
        <div className="space-y-2.5 pt-1 border-t border-zinc-800">
          <input
            type="text"
            value={state.badgeText}
            onChange={(e) => onUpdate({ badgeText: e.target.value })}
            placeholder="胶囊卡片文案"
            className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1 text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
          />
          {renderTransformSliders(
            state.badgeTransform,
            (p) => updateTransformField('badgeTransform', p),
            () => onUpdate({ badgeTransform: ZERO_TF })
          )}
          <div className="grid grid-cols-3 gap-1.5 text-[11px]">
            <label className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 rounded px-1.5 py-1 cursor-pointer">
              <input
                type="color"
                value={state.badgeBg}
                onChange={(e) => onUpdate({ badgeBg: e.target.value })}
                className="w-4 h-4 bg-transparent border-0"
              />
              <span>底色</span>
            </label>
            <label className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 rounded px-1.5 py-1 cursor-pointer">
              <input
                type="color"
                value={state.badgeTextColor}
                onChange={(e) => onUpdate({ badgeTextColor: e.target.value })}
                className="w-4 h-4 bg-transparent border-0"
              />
              <span>字色</span>
            </label>
            <label className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 rounded px-1.5 py-1 cursor-pointer">
              <input
                type="color"
                value={
                  state.badgeBorderColor === 'transparent'
                    ? '#ffffff'
                    : state.badgeBorderColor
                }
                onChange={(e) => onUpdate({ badgeBorderColor: e.target.value })}
                className="w-4 h-4 bg-transparent border-0"
              />
              <span>边框</span>
            </label>
          </div>
          <div className="text-[11px] text-zinc-400">
            <label className="flex justify-between">
              <span>胶囊圆角</span>
              <span className="text-zinc-200 font-mono">{state.badgeBorderRadius}px</span>
            </label>
            <input
              type="range"
              min={0}
              max={40}
              step={2}
              value={state.badgeBorderRadius}
              onChange={(e) =>
                onUpdate({ badgeBorderRadius: parseInt(e.target.value, 10) })
              }
              className="w-full accent-amber-400"
            />
          </div>
        </div>
      )}

      {selectedCard && (
        <div className="space-y-2.5 pt-1 border-t border-zinc-800">
          <div className="flex items-center justify-between gap-2">
            <div className="grid grid-cols-3 gap-1 flex-1">
              {(
                [
                  ['pill', '胶囊'],
                  ['note', '便签'],
                  ['stat', '数据'],
                ] as Array<[CardStyleVariant, string]>
              ).map(([v, lbl]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => updateCard(selectedCard.id, { styleVariant: v })}
                  className={`py-1 rounded text-[11px] border ${
                    selectedCard.styleVariant === v
                      ? 'bg-amber-400 text-zinc-950 font-bold border-amber-400'
                      : 'bg-zinc-900 text-zinc-300 border-zinc-800'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                onUpdate({
                  cards: state.cards.filter((c) => c.id !== selectedCard.id),
                });
                onSelectLayer(null);
              }}
              className="p-1.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-rose-400"
              title="删除该卡片"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <input
            type="text"
            value={selectedCard.text}
            onChange={(e) => updateCard(selectedCard.id, { text: e.target.value })}
            placeholder="卡片主内容"
            className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1 text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
          />
          {selectedCard.styleVariant !== 'pill' && (
            <input
              type="text"
              value={selectedCard.subText}
              onChange={(e) => updateCard(selectedCard.id, { subText: e.target.value })}
              placeholder="卡片副标签"
              className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1 text-[11px] text-zinc-300 focus:outline-none focus:border-amber-400"
            />
          )}

          {renderTransformSliders(
            {
              offsetX: selectedCard.offsetX,
              offsetY: selectedCard.offsetY,
              scale: selectedCard.scale,
              rotate: selectedCard.rotate,
            },
            (p) => updateCard(selectedCard.id, p),
            () =>
              updateCard(selectedCard.id, {
                offsetX: 0,
                offsetY: 0,
                scale: 1,
                rotate: 0,
              })
          )}

          <div className="grid grid-cols-3 gap-1.5 text-[11px]">
            <label className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 rounded px-1.5 py-1 cursor-pointer">
              <input
                type="color"
                value={selectedCard.bgColor}
                onChange={(e) => updateCard(selectedCard.id, { bgColor: e.target.value })}
                className="w-4 h-4 bg-transparent border-0"
              />
              <span>底色</span>
            </label>
            <label className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 rounded px-1.5 py-1 cursor-pointer">
              <input
                type="color"
                value={selectedCard.textColor}
                onChange={(e) => updateCard(selectedCard.id, { textColor: e.target.value })}
                className="w-4 h-4 bg-transparent border-0"
              />
              <span>字色</span>
            </label>
            <label className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 rounded px-1.5 py-1 cursor-pointer">
              <input
                type="color"
                value={selectedCard.borderColor}
                onChange={(e) =>
                  updateCard(selectedCard.id, { borderColor: e.target.value })
                }
                className="w-4 h-4 bg-transparent border-0"
              />
              <span>边框</span>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px] text-zinc-400">
            <div>
              <label className="flex justify-between">
                <span>圆角</span>
                <span className="font-mono text-zinc-200">
                  {selectedCard.borderRadius}px
                </span>
              </label>
              <input
                type="range"
                min={0}
                max={99}
                step={2}
                value={selectedCard.borderRadius}
                onChange={(e) =>
                  updateCard(selectedCard.id, {
                    borderRadius: parseInt(e.target.value, 10),
                  })
                }
                className="w-full accent-amber-400"
              />
            </div>
            <div>
              <label className="flex justify-between">
                <span>透明度</span>
                <span className="font-mono text-zinc-200">
                  {Math.round(selectedCard.opacity * 100)}%
                </span>
              </label>
              <input
                type="range"
                min={0.3}
                max={1}
                step={0.05}
                value={selectedCard.opacity}
                onChange={(e) =>
                  updateCard(selectedCard.id, { opacity: parseFloat(e.target.value) })
                }
                className="w-full accent-amber-400"
              />
            </div>
          </div>
        </div>
      )}

      {(selectedLayer === 'subject' || selectedLayer === 'secondary') && (
        <div className="text-[11px] text-amber-200/80 pt-1 border-t border-zinc-800">
          当前选中了{selectedLayer === 'subject' ? '「主人物」' : '「副人物/道具」'}，可直接在画布拖动或下方调节位置与轮廓光。
        </div>
      )}
    </section>
  );
};
