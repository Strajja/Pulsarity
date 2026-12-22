import React, { useRef, useState } from 'react';
import { Lock, Paperclip, Play, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { aiRouterService, buildDesignTokensInstruction, buildMandatoryStackInstruction, type AIRequestAttachment } from '../../services/aiRouterService';
import { useApp } from '../../store/AppContext';
import type { AnimationCategory, StudioElement } from '../../types/pulsarity';
import { canDeleteInstruction } from '../../utils/aiRules';
import { generateFramerMotionSnippet } from '../../utils/elementCodeGen';
import { AdvancedColorPicker } from './AdvancedColorPicker';

const ANIMATION_PRESETS: Record<AnimationCategory, string[]> = {
  none: ['none'],
  entrance: ['fade-in', 'slide-up', 'slide-down', 'slide-left', 'slide-right', 'zoom-in', 'zoom-out', 'bounce-in', 'flip-x', 'flip-y', 'rotate-in', 'blur-reveal'],
  emphasis: ['pulse', 'shake', 'swing', 'shimmer', 'heartbeat', 'rubber-band', 'wobble'],
  continuous: ['float', 'spin', 'marquee', 'gradient-shift'],
  hover: ['lift', 'scale', 'press', 'glow-border', 'magnetic', 'slide-fill', 'icon-nudge'],
};

const FONT_FAMILIES = [
  '"Plus Jakarta Sans", sans-serif',
  '"DM Sans", sans-serif',
  '"Manrope", sans-serif',
  '"JetBrains Mono", monospace',
  'system-ui, sans-serif',
  'Georgia, serif',
];

interface ElementInspectorTabsProps {
  onReplayMotion?: () => void;
  compact?: boolean;
}

export const ElementInspectorTabs: React.FC<ElementInspectorTabsProps> = ({ onReplayMotion, compact = false }) => {
  const {
    activeProject,
    activeElement,
    setActiveElement,
    allModels,
    getAISlotSettings,
    updateAISlotSettings,
    instructions,
    updateInstruction,
    addInstruction,
    deleteInstruction,
    setApiModelsModalOpen,
    media,
    preferences,
    notify,
  } = useApp();

  const [tab, setTab] = useState<'style' | 'layout' | 'content' | 'motion' | 'ai'>('style');
  const [colorTarget, setColorTarget] = useState<'backgroundColor' | 'textColor' | 'borderColor' | 'outlineColor' | 'iconColor' | 'hoverBackgroundColor' | 'hoverTextColor'>('backgroundColor');
  const [showMediaPicker, setShowMediaPicker] = useState(false);

  // AI #1 local state
  const [aiMode, setAiMode] = useState<'modify' | 'new'>('modify');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiRunning, setAiRunning] = useState(false);
  const [aiMessage, setAiMessage] = useState('');
  const [previousElement, setPreviousElement] = useState<StudioElement | null>(null);
  const [attachments, setAttachments] = useState<AIRequestAttachment[]>([]);
  const [newInstTitle, setNewInstTitle] = useState('');
  const [newInstBody, setNewInstBody] = useState('');
  const attachRef = useRef<HTMLInputElement>(null);

  const slot1 = getAISlotSettings('ai1');
  const selectedModel1 = allModels.find((m) => m.id === slot1.modelId) ?? allModels[0];

  const updateStyle = (patch: Partial<StudioElement['styles']>) => {
    setActiveElement((prev) => ({
      ...prev,
      styles: { ...prev.styles, ...patch },
      updatedAt: new Date().toISOString(),
    }));
  };

  const updateContent = (patch: Partial<StudioElement['content']>) => {
    setActiveElement((prev) => ({
      ...prev,
      content: { ...prev.content, ...patch },
      updatedAt: new Date().toISOString(),
    }));
  };

  const updateMotion = (patch: Partial<StudioElement['motion']>) => {
    setActiveElement((prev) => ({
      ...prev,
      motion: { ...prev.motion, ...patch },
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleAttachFiles = (files: FileList | null) => {
    if (!files) return;
    Array.from(files).slice(0, 3).forEach((file) => {
      const reader = new FileReader();
      if (file.type.startsWith('image/')) {
        reader.onload = () => {
          const dataUrl = String(reader.result || '');
          const base64 = dataUrl.split(',')[1] || '';
          setAttachments((prev) => [...prev, { name: file.name, mimeType: file.type, base64 }]);
        };
        reader.readAsDataURL(file);
      } else {
        reader.onload = () => {
          setAttachments((prev) => [...prev, { name: file.name, mimeType: file.type || 'text/plain', textContent: String(reader.result || '') }]);
        };
        reader.readAsText(file);
      }
    });
  };

  const handleRunAI1 = async () => {
    if (!activeProject || !aiPrompt.trim()) {
      notify('Enter an instruction', 'Describe how AI #1 should style or build this element.', 'warning');
      return;
    }
    setAiRunning(true);
    setAiMessage('');
    setPreviousElement(JSON.parse(JSON.stringify(activeElement)));
    try {
      const stackRule = buildMandatoryStackInstruction(activeProject, activeElement.stylingOverride);
      const tokenRule = buildDesignTokensInstruction(activeProject, preferences.theme);
      const sys = `${stackRule}\n\n${tokenRule}\n\nYou are AI #1 (Element Designer). Return ONLY valid JSON with optional keys: name, text, subtext, backgroundColor, textColor, borderColor, radius (number px), paddingX (number px), paddingY (number px), fontSize (number px), fontWeight (number).`;
      const prompt = `Mode: ${aiMode === 'modify' ? 'Modify current element' : 'Generate completely new'}\nCurrent Element: ${JSON.stringify({ name: activeElement.name, tag: activeElement.tag, text: activeElement.content.text, backgroundColor: activeElement.styles.backgroundColor, textColor: activeElement.styles.textColor, radius: activeElement.styles.radiusTopLeft })}\nUser Request: ${aiPrompt}`;

      const res = await aiRouterService.run({
        model: selectedModel1,
        prompt,
        systemInstruction: sys,
        includeComments: slot1.includeComments,
        customInstructions: instructions.filter((i) => i.enabledForAI1),
        jsonMode: true,
        attachments,
      });

      const patch = aiRouterService.parseElementPatch(res.text, activeElement);
      if (patch) {
        setActiveElement((prev) => ({
          ...prev,
          ...patch,
          styles: patch.styles ?? prev.styles,
          content: patch.content ?? prev.content,
          updatedAt: new Date().toISOString(),
        }));
        setAiMessage(`Applied changes via ${res.modelName}.`);
        notify('Element updated by AI #1', res.modelName, 'success');
      } else {
        setAiMessage(res.text.slice(0, 260) || 'Received response but no JSON patch matched.');
      }
    } catch (err: unknown) {
      setAiMessage(`Error: ${(err as Error).message}`);
      notify('AI #1 request failed', (err as Error).message, 'error');
    } finally {
      setAiRunning(false);
    }
  };

  const s = activeElement.styles;
  const c = activeElement.content;
  const m = activeElement.motion;

  return (
    <div className="flex flex-col h-full min-h-0 bg-[var(--bg-surface)]">
      {/* Tabs */}
      <div className="grid grid-cols-5 border-b border-[var(--border-hairline)] bg-[var(--bg-app)] shrink-0">
        {[
          { id: 'style', label: 'Style' },
          { id: 'layout', label: 'Layout' },
          { id: 'content', label: compact ? 'Content' : 'Content & Media' },
          { id: 'motion', label: 'Motion' },
          { id: 'ai', label: 'AI Element' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-1.5 py-2.5 text-[10px] font-semibold border-b-2 transition-colors truncate ${
              tab === t.id
                ? 'text-[var(--text-primary)]'
                : 'border-transparent text-[var(--text-subtle)] hover:text-[var(--text-primary)]'
            }`}
            style={tab === t.id ? { borderBottomColor: 'var(--pulsarity-accent)' } : undefined}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Scrollable Inspector Content */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4 text-xs">
        {tab === 'style' && (
          <>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1.5">Color target</label>
              <div className="flex flex-wrap gap-1">
                {[
                  { id: 'backgroundColor', label: 'Background' },
                  { id: 'textColor', label: 'Text' },
                  { id: 'borderColor', label: 'Border' },
                  { id: 'outlineColor', label: 'Outline' },
                  { id: 'iconColor', label: 'Icon' },
                  { id: 'hoverBackgroundColor', label: 'Hover Bg' },
                  { id: 'hoverTextColor', label: 'Hover Text' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setColorTarget(opt.id as typeof colorTarget)}
                    className="px-2 py-1 text-[10px] rounded border"
                    style={{
                      borderColor: colorTarget === opt.id ? 'var(--pulsarity-accent)' : 'var(--border-hairline)',
                      backgroundColor: colorTarget === opt.id ? 'var(--pulsarity-accent-tint)' : 'var(--bg-app)',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <AdvancedColorPicker
              label={colorTarget.replace(/([A-Z])/g, ' $1')}
              value={s[colorTarget]}
              onChange={(val) => updateStyle({ [colorTarget]: val })}
            />

            {/* Gradient Builder */}
            <div className="p-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold">Background Fill / Gradient</span>
                <select
                  value={s.backgroundType}
                  onChange={(e) => updateStyle({ backgroundType: e.target.value as typeof s.backgroundType })}
                  className="px-2 py-0.5 text-[10px] rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                >
                  <option value="solid">Solid</option>
                  <option value="linear">Linear Gradient</option>
                  <option value="radial">Radial Gradient</option>
                  <option value="conic">Conic Gradient</option>
                </select>
              </div>
              {s.backgroundType !== 'solid' && (
                <>
                  <div className="flex items-center gap-2 text-[10px]">
                    <span>Angle</span>
                    <input
                      type="range" min={0} max={360} value={s.gradientAngle}
                      onChange={(e) => updateStyle({ gradientAngle: Number(e.target.value) })}
                      className="flex-1"
                    />
                    <span className="font-mono w-8 text-right">{s.gradientAngle}°</span>
                  </div>
                  <div className="space-y-1.5">
                    {s.gradientStops.map((stop, idx) => (
                      <div key={stop.id} className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={stop.color}
                          onChange={(e) => {
                            const next = [...s.gradientStops];
                            next[idx] = { ...stop, color: e.target.value };
                            updateStyle({ gradientStops: next });
                          }}
                          className="w-7 h-6 rounded border border-[var(--border-hairline)]"
                        />
                        <input
                          type="range" min={0} max={100} value={stop.position}
                          onChange={(e) => {
                            const next = [...s.gradientStops];
                            next[idx] = { ...stop, position: Number(e.target.value) };
                            updateStyle({ gradientStops: next });
                          }}
                          className="flex-1"
                        />
                        <span className="font-mono text-[10px] w-7">{stop.position}%</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Borders & Outline & Radius */}
            <div className="p-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold">Border &amp; Outline</span>
                <select
                  value={s.borderStyle}
                  onChange={(e) => updateStyle({ borderStyle: e.target.value as typeof s.borderStyle })}
                  className="px-2 py-0.5 text-[10px] rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                >
                  <option value="none">None</option>
                  <option value="solid">Solid</option>
                  <option value="dashed">Dashed</option>
                  <option value="dotted">Dotted</option>
                  <option value="double">Double</option>
                </select>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {(['borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth'] as const).map((side, i) => (
                  <label key={side} className="text-[9px] text-[var(--text-subtle)]">
                    {['Top', 'Right', 'Bot', 'Left'][i]}
                    <input
                      type="number" min={0} max={24} value={s[side]}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (s.borderLinked) {
                          updateStyle({ borderTopWidth: v, borderRightWidth: v, borderBottomWidth: v, borderLeftWidth: v });
                        } else {
                          updateStyle({ [side]: v });
                        }
                      }}
                      className="w-full mt-0.5 px-1.5 py-1 text-[11px] font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                    />
                  </label>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                <label className="text-[9px] text-[var(--text-subtle)]">
                  Outline W
                  <input
                    type="number" min={0} max={12} value={s.outlineWidth}
                    onChange={(e) => updateStyle({ outlineWidth: Number(e.target.value), outlineStyle: Number(e.target.value) > 0 && s.outlineStyle === 'none' ? 'solid' : s.outlineStyle })}
                    className="w-full mt-0.5 px-1.5 py-1 text-[11px] font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                  />
                </label>
                <label className="text-[9px] text-[var(--text-subtle)]">
                  Outline Offset
                  <input
                    type="number" min={-8} max={20} value={s.outlineOffset}
                    onChange={(e) => updateStyle({ outlineOffset: Number(e.target.value) })}
                    className="w-full mt-0.5 px-1.5 py-1 text-[11px] font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                  />
                </label>
                <label className="text-[9px] text-[var(--text-subtle)]">
                  Radius ({s.radiusUnit})
                  <input
                    type="number" min={0} max={100} value={s.radiusTopLeft}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      updateStyle({ radiusTopLeft: v, radiusTopRight: v, radiusBottomLeft: v, radiusBottomRight: v });
                    }}
                    className="w-full mt-0.5 px-1.5 py-1 text-[11px] font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                  />
                </label>
              </div>
            </div>

            {/* Effects & Visibility */}
            <div className="p-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold">Box Shadow &amp; Filters</span>
                <button
                  type="button"
                  onClick={() =>
                    updateStyle({
                      shadows: [...s.shadows, { id: `sh-${Date.now()}`, x: 0, y: 8, blur: 20, spread: 0, color: 'rgba(0,0,0,0.28)', inset: false }],
                    })
                  }
                  className="text-[10px] font-semibold px-2 py-0.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                >
                  + Layer
                </button>
              </div>
              {s.shadows.map((sh, idx) => (
                <div key={sh.id} className="grid grid-cols-5 gap-1 items-center">
                  <input type="number" value={sh.x} onChange={(e) => { const next = [...s.shadows]; next[idx] = { ...sh, x: Number(e.target.value) }; updateStyle({ shadows: next }); }} className="px-1 py-0.5 text-[10px] font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]" title="X" />
                  <input type="number" value={sh.y} onChange={(e) => { const next = [...s.shadows]; next[idx] = { ...sh, y: Number(e.target.value) }; updateStyle({ shadows: next }); }} className="px-1 py-0.5 text-[10px] font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]" title="Y" />
                  <input type="number" value={sh.blur} onChange={(e) => { const next = [...s.shadows]; next[idx] = { ...sh, blur: Number(e.target.value) }; updateStyle({ shadows: next }); }} className="px-1 py-0.5 text-[10px] font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]" title="Blur" />
                  <input type="color" value={sh.color.startsWith('#') ? sh.color : '#000000'} onChange={(e) => { const next = [...s.shadows]; next[idx] = { ...sh, color: e.target.value }; updateStyle({ shadows: next }); }} className="w-full h-5" />
                  <button type="button" onClick={() => updateStyle({ shadows: s.shadows.filter((x) => x.id !== sh.id) })} className="text-rose-400 text-center">×</button>
                </div>
              ))}
              <div className="space-y-1.5 pt-1 text-[10px] text-[var(--text-subtle)]">
                <div className="flex items-center gap-2"><span className="w-16">Opacity</span><input type="range" min={0} max={1} step={0.05} value={s.opacity} onChange={(e) => updateStyle({ opacity: Number(e.target.value) })} className="flex-1" /><span className="w-8 text-right font-mono">{Math.round(s.opacity * 100)}%</span></div>
                <div className="flex items-center gap-2"><span className="w-16">Brightness</span><input type="range" min={50} max={150} value={s.brightness} onChange={(e) => updateStyle({ brightness: Number(e.target.value) })} className="flex-1" /><span className="w-8 text-right font-mono">{s.brightness}%</span></div>
                <div className="flex items-center gap-2"><span className="w-16">Contrast</span><input type="range" min={50} max={150} value={s.contrast} onChange={(e) => updateStyle({ contrast: Number(e.target.value) })} className="flex-1" /><span className="w-8 text-right font-mono">{s.contrast}%</span></div>
                <div className="flex items-center gap-2"><span className="w-16">Backdrop</span><input type="range" min={0} max={24} value={s.backdropBlur} onChange={(e) => updateStyle({ backdropBlur: Number(e.target.value) })} className="flex-1" /><span className="w-8 text-right font-mono">{s.backdropBlur}px</span></div>
              </div>
              <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border-hairline)] text-[10px]">
                <label className="flex items-center gap-1"><input type="checkbox" checked={s.hideMobile} onChange={(e) => updateStyle({ hideMobile: e.target.checked })} /> Hide Mobile</label>
                <label className="flex items-center gap-1"><input type="checkbox" checked={s.hideTablet} onChange={(e) => updateStyle({ hideTablet: e.target.checked })} /> Hide Tablet</label>
                <label className="flex items-center gap-1"><input type="checkbox" checked={s.hideDesktop} onChange={(e) => updateStyle({ hideDesktop: e.target.checked })} /> Hide Desktop</label>
              </div>
            </div>
          </>
        )}

        {tab === 'layout' && (
          <div className="space-y-3.5">
            {/* Visual Margin / Padding Box Model */}
            <div className="p-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]">
              <div className="text-[10px] text-[var(--text-subtle)] mb-2 text-center">Box Model (Margin outer / Padding inner)</div>
              <div className="border border-dashed border-[var(--border-hairline)] p-3 rounded text-center space-y-2">
                <input type="number" aria-label="Margin top" value={s.marginTop} onChange={(e) => updateStyle({ marginTop: Number(e.target.value) })} className="w-12 text-center text-[10px] font-mono rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)]" />
                <div className="flex items-center justify-center gap-2">
                  <input type="number" aria-label="Margin left" value={s.marginLeft} onChange={(e) => updateStyle({ marginLeft: Number(e.target.value) })} className="w-10 text-center text-[10px] font-mono rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)]" />
                  <div className="border rounded p-2.5 flex-1 space-y-1.5" style={{ borderColor: 'var(--pulsarity-accent-border)', backgroundColor: 'var(--pulsarity-accent-tint)' }}>
                    <input type="number" aria-label="Padding top" value={s.paddingTop} onChange={(e) => updateStyle({ paddingTop: Number(e.target.value) })} className="w-12 text-center text-[10px] font-mono rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)]" />
                    <div className="flex items-center justify-center gap-2">
                      <input type="number" aria-label="Padding left" value={s.paddingLeft} onChange={(e) => updateStyle({ paddingLeft: Number(e.target.value) })} className="w-10 text-center text-[10px] font-mono rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)]" />
                      <span className="text-[9px] font-mono text-[var(--text-muted)]">PAD</span>
                      <input type="number" aria-label="Padding right" value={s.paddingRight} onChange={(e) => updateStyle({ paddingRight: Number(e.target.value) })} className="w-10 text-center text-[10px] font-mono rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)]" />
                    </div>
                    <input type="number" aria-label="Padding bottom" value={s.paddingBottom} onChange={(e) => updateStyle({ paddingBottom: Number(e.target.value) })} className="w-12 text-center text-[10px] font-mono rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)]" />
                  </div>
                  <input type="number" aria-label="Margin right" value={s.marginRight} onChange={(e) => updateStyle({ marginRight: Number(e.target.value) })} className="w-10 text-center text-[10px] font-mono rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)]" />
                </div>
                <input type="number" aria-label="Margin bottom" value={s.marginBottom} onChange={(e) => updateStyle({ marginBottom: Number(e.target.value) })} className="w-12 text-center text-[10px] font-mono rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)]" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {[
                { k: 'width' as const, label: 'Width' },
                { k: 'height' as const, label: 'Height' },
                { k: 'minWidth' as const, label: 'Min W' },
                { k: 'maxWidth' as const, label: 'Max W' },
              ].map((f) => (
                <label key={f.k} className="text-[10px] text-[var(--text-subtle)]">
                  {f.label}
                  <input
                    value={s[f.k]}
                    onChange={(e) => updateStyle({ [f.k]: e.target.value })}
                    placeholder="auto / 100% / 240px"
                    className="w-full mt-0.5 px-2 py-1.5 text-[11px] font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                  />
                </label>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="text-[10px] text-[var(--text-subtle)]">
                Display
                <select value={s.display} onChange={(e) => updateStyle({ display: e.target.value as typeof s.display })} className="w-full mt-0.5 px-2 py-1.5 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]">
                  <option value="block">block</option>
                  <option value="inline-block">inline-block</option>
                  <option value="flex">flex</option>
                  <option value="inline-flex">inline-flex</option>
                  <option value="grid">grid</option>
                  <option value="none">none</option>
                </select>
              </label>
              <label className="text-[10px] text-[var(--text-subtle)]">
                Position
                <select value={s.position} onChange={(e) => updateStyle({ position: e.target.value as typeof s.position })} className="w-full mt-0.5 px-2 py-1.5 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]">
                  <option value="static">static</option>
                  <option value="relative">relative</option>
                  <option value="absolute">absolute</option>
                  <option value="fixed">fixed</option>
                  <option value="sticky">sticky</option>
                </select>
              </label>
              <label className="text-[10px] text-[var(--text-subtle)]">
                Justify
                <select value={s.justifyContent} onChange={(e) => updateStyle({ justifyContent: e.target.value as typeof s.justifyContent })} className="w-full mt-0.5 px-2 py-1.5 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]">
                  <option value="flex-start">start</option>
                  <option value="center">center</option>
                  <option value="flex-end">end</option>
                  <option value="space-between">space-between</option>
                  <option value="space-around">space-around</option>
                </select>
              </label>
              <label className="text-[10px] text-[var(--text-subtle)]">
                Align
                <select value={s.alignItems} onChange={(e) => updateStyle({ alignItems: e.target.value as typeof s.alignItems })} className="w-full mt-0.5 px-2 py-1.5 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]">
                  <option value="stretch">stretch</option>
                  <option value="flex-start">start</option>
                  <option value="center">center</option>
                  <option value="flex-end">end</option>
                </select>
              </label>
              <label className="text-[10px] text-[var(--text-subtle)]">
                Gap (px)
                <input type="number" min={0} max={80} value={s.gap} onChange={(e) => updateStyle({ gap: Number(e.target.value) })} className="w-full mt-0.5 px-2 py-1.5 text-[11px] font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]" />
              </label>
              <label className="text-[10px] text-[var(--text-subtle)]">
                Overflow
                <select value={s.overflow} onChange={(e) => updateStyle({ overflow: e.target.value as typeof s.overflow })} className="w-full mt-0.5 px-2 py-1.5 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]">
                  <option value="visible">visible</option>
                  <option value="hidden">hidden</option>
                  <option value="scroll">scroll</option>
                  <option value="auto">auto</option>
                </select>
              </label>
            </div>
          </div>
        )}

        {tab === 'content' && (
          <div className="space-y-3.5">
            <label className="block text-[10px] text-[var(--text-subtle)]">
              Primary Text
              <input value={c.text} onChange={(e) => updateContent({ text: e.target.value })} className="w-full mt-0.5 px-2.5 py-1.5 text-xs rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]" />
            </label>
            <label className="block text-[10px] text-[var(--text-subtle)]">
              Subtext / Description
              <textarea rows={2} value={c.subtext || ''} onChange={(e) => updateContent({ subtext: e.target.value })} className="w-full mt-0.5 px-2.5 py-1.5 text-xs rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]" />
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="text-[10px] text-[var(--text-subtle)]">
                Font Family
                <select value={s.fontFamily} onChange={(e) => updateStyle({ fontFamily: e.target.value })} className="w-full mt-0.5 px-2 py-1.5 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]">
                  {FONT_FAMILIES.map((f) => <option key={f} value={f}>{f.split(',')[0].replace(/"/g, '')}</option>)}
                </select>
              </label>
              <label className="text-[10px] text-[var(--text-subtle)]">
                Weight
                <select value={s.fontWeight} onChange={(e) => updateStyle({ fontWeight: Number(e.target.value) })} className="w-full mt-0.5 px-2 py-1.5 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]">
                  {[300, 400, 500, 600, 700, 800].map((w) => <option key={w} value={w}>{w}</option>)}
                </select>
              </label>
              <label className="text-[10px] text-[var(--text-subtle)]">
                Font Size (px)
                <input type="number" min={10} max={72} value={s.fontSize} onChange={(e) => updateStyle({ fontSize: Number(e.target.value) })} className="w-full mt-0.5 px-2 py-1.5 text-[11px] font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]" />
              </label>
              <label className="text-[10px] text-[var(--text-subtle)]">
                Line Height
                <input type="number" step={0.1} min={0.8} max={2.5} value={s.lineHeight} onChange={(e) => updateStyle({ lineHeight: Number(e.target.value) })} className="w-full mt-0.5 px-2 py-1.5 text-[11px] font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]" />
              </label>
              <label className="text-[10px] text-[var(--text-subtle)]">
                Text Align
                <select value={s.textAlign} onChange={(e) => updateStyle({ textAlign: e.target.value as typeof s.textAlign })} className="w-full mt-0.5 px-2 py-1.5 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]">
                  <option value="left">left</option>
                  <option value="center">center</option>
                  <option value="right">right</option>
                </select>
              </label>
              <label className="text-[10px] text-[var(--text-subtle)]">
                HTML ID
                <input value={c.htmlId || ''} onChange={(e) => updateContent({ htmlId: e.target.value })} placeholder="hero-btn" className="w-full mt-0.5 px-2 py-1.5 text-[11px] font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]" />
              </label>
            </div>
            <label className="block text-[10px] text-[var(--text-subtle)]">
              aria-label
              <input value={c.ariaLabel || ''} onChange={(e) => updateContent({ ariaLabel: e.target.value })} className="w-full mt-0.5 px-2.5 py-1.5 text-xs rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]" />
            </label>

            {activeElement.supportsMedia && (
              <div className="p-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold">Contextual Media</span>
                  <button
                    type="button"
                    onClick={() => setShowMediaPicker((v) => !v)}
                    className="text-[10px] font-semibold hover:underline"
                    style={{ color: 'var(--pulsarity-accent)' }}
                  >
                    Pick from Gallery
                  </button>
                </div>
                <input
                  value={c.mediaUrl || ''}
                  onChange={(e) => updateContent({ mediaUrl: e.target.value })}
                  placeholder="Paste image/SVG URL..."
                  className="w-full px-2 py-1.5 text-[11px] font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                />
                <input
                  value={c.mediaAlt || ''}
                  onChange={(e) => updateContent({ mediaAlt: e.target.value })}
                  placeholder="Image alt description"
                  className="w-full px-2 py-1.5 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                />
                {showMediaPicker && (
                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                    {media.filter((a) => a.mimeType.startsWith('image/')).map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => {
                          updateContent({ mediaUrl: a.url, mediaAlt: a.altText });
                          setShowMediaPicker(false);
                        }}
                        className="h-14 rounded overflow-hidden border border-[var(--border-hairline)] hover:border-[var(--pulsarity-accent)]"
                      >
                        <img src={a.url} alt={a.altText} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {tab === 'motion' && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold">Animation &amp; Motion</span>
              {onReplayMotion && (
                <button
                  type="button"
                  onClick={onReplayMotion}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-semibold rounded text-white"
                  style={{ backgroundColor: 'var(--pulsarity-accent)' }}
                >
                  <Play className="w-3 h-3" /> Replay
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="text-[10px] text-[var(--text-subtle)]">
                Category
                <select
                  value={m.category}
                  onChange={(e) => {
                    const cat = e.target.value as AnimationCategory;
                    updateMotion({ category: cat, preset: ANIMATION_PRESETS[cat][0] });
                  }}
                  className="w-full mt-0.5 px-2 py-1.5 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                >
                  <option value="none">None</option>
                  <option value="entrance">Entrance</option>
                  <option value="emphasis">Emphasis</option>
                  <option value="continuous">Continuous</option>
                  <option value="hover">Hover / Interaction</option>
                </select>
              </label>
              <label className="text-[10px] text-[var(--text-subtle)]">
                Preset
                <select
                  value={m.preset}
                  onChange={(e) => {
                    updateMotion({ preset: e.target.value });
                    onReplayMotion?.();
                  }}
                  className="w-full mt-0.5 px-2 py-1.5 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                >
                  {ANIMATION_PRESETS[m.category].map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </label>
              <label className="text-[10px] text-[var(--text-subtle)]">
                Duration (ms)
                <input type="number" min={50} max={5000} step={50} value={m.durationMs} onChange={(e) => updateMotion({ durationMs: Number(e.target.value) })} className="w-full mt-0.5 px-2 py-1.5 text-[11px] font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]" />
              </label>
              <label className="text-[10px] text-[var(--text-subtle)]">
                Delay (ms)
                <input type="number" min={0} max={4000} step={50} value={m.delayMs} onChange={(e) => updateMotion({ delayMs: Number(e.target.value) })} className="w-full mt-0.5 px-2 py-1.5 text-[11px] font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]" />
              </label>
              <label className="text-[10px] text-[var(--text-subtle)]">
                Easing
                <select value={m.easing} onChange={(e) => updateMotion({ easing: e.target.value })} className="w-full mt-0.5 px-2 py-1.5 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]">
                  <option value="ease">ease</option>
                  <option value="ease-out">ease-out</option>
                  <option value="ease-in-out">ease-in-out</option>
                  <option value="linear">linear</option>
                  <option value="cubic-bezier">cubic-bezier</option>
                </select>
              </label>
              <label className="text-[10px] text-[var(--text-subtle)]">
                Iterations
                <select value={m.iterationCount} onChange={(e) => updateMotion({ iterationCount: e.target.value as typeof m.iterationCount })} className="w-full mt-0.5 px-2 py-1.5 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]">
                  <option value="1">1</option>
                  <option value="2">2</option>
                  <option value="3">3</option>
                  <option value="5">5</option>
                  <option value="infinite">infinite</option>
                </select>
              </label>
            </div>

            {m.easing === 'cubic-bezier' && (
              <div className="grid grid-cols-4 gap-1.5">
                {m.cubicBezier.map((v, i) => (
                  <input
                    key={i}
                    type="number"
                    step={0.05}
                    value={v}
                    onChange={(e) => {
                      const next = [...m.cubicBezier] as [number, number, number, number];
                      next[i] = Number(e.target.value);
                      updateMotion({ cubicBezier: next });
                    }}
                    className="px-1.5 py-1 text-[10px] font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                  />
                ))}
              </div>
            )}

            <label className="flex items-center gap-2 text-[11px]">
              <input type="checkbox" checked={m.scrollReveal} onChange={(e) => updateMotion({ scrollReveal: e.target.checked })} />
              Trigger on Scroll Reveal
            </label>

            <div>
              <div className="text-[10px] text-[var(--text-subtle)] mb-1">Framer Motion Export Preview</div>
              <pre className="p-2.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-app)] font-mono text-[10px] overflow-x-auto text-[var(--text-muted)]">
                {generateFramerMotionSnippet(m, activeElement.name)}
              </pre>
            </div>
          </div>
        )}

        {tab === 'ai' && (
          <div className="space-y-3.5">
            {/* Action Mode */}
            <div className="grid grid-cols-2 gap-1 p-0.5 rounded bg-[var(--bg-app)] border border-[var(--border-hairline)]">
              <button
                type="button"
                onClick={() => setAiMode('modify')}
                className={`py-1.5 text-[10px] font-semibold rounded ${aiMode === 'modify' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}`}
              >
                Modify Current
              </button>
              <button
                type="button"
                onClick={() => setAiMode('new')}
                className={`py-1.5 text-[10px] font-semibold rounded ${aiMode === 'new' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}`}
              >
                Generate New
              </button>
            </div>

            {/* Independent Model Slot #1 */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-semibold">AI #1 Model Slot (Independent)</span>
                <button
                  type="button"
                  onClick={() => setApiModelsModalOpen(true)}
                  className="hover:underline"
                  style={{ color: 'var(--pulsarity-accent)' }}
                >
                  Manage APIs
                </button>
              </div>
              <div className="flex gap-1.5">
                <select
                  aria-label="AI #1 model"
                  value={slot1.modelId}
                  onChange={(e) => updateAISlotSettings('ai1', { modelId: e.target.value })}
                  className="flex-1 px-2.5 py-1.5 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                >
                  {allModels.map((mod) => (
                    <option key={mod.id} value={mod.id}>{mod.name} · {mod.provider}</option>
                  ))}
                </select>
                <select
                  aria-label="AI #1 model scope"
                  value={slot1.scope}
                  onChange={(e) => updateAISlotSettings('ai1', { scope: e.target.value as 'project' | 'global' })}
                  className="px-2 py-1.5 text-[10px] rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                >
                  <option value="project">This Project</option>
                  <option value="global">All Projects</option>
                </select>
              </div>
            </div>

            {/* Locked System Rule */}
            <div className="p-2.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-app)] text-[10px] space-y-1.5">
              <label className="flex items-start gap-1.5 cursor-not-allowed">
                <input
                  type="checkbox"
                  checked
                  disabled
                  aria-label="Mandatory Locked Stack Rule (cannot be turned off or deleted)"
                  className="mt-0.5"
                />
                <span className="flex-1">
                  <span className="flex items-center gap-1 font-semibold" style={{ color: 'var(--pulsarity-accent)' }}>
                    <Lock className="w-3 h-3" /> Mandatory Locked Stack Rule
                  </span>
                  <span className="block text-[var(--text-muted)] mt-0.5">
                    {activeProject?.framework} · {activeProject?.language} · {activeElement.stylingOverride || activeProject?.styling} (locked)
                  </span>
                </span>
              </label>
              <label className="flex items-center gap-1.5 pt-1 text-[var(--text-primary)] border-t border-[var(--border-hairline)]">
                <input
                  type="checkbox"
                  aria-label="Include helpful code comments (AI #1)"
                  checked={slot1.includeComments}
                  onChange={(e) => updateAISlotSettings('ai1', { includeComments: e.target.checked })}
                />
                Include helpful code comments (AI #1)
              </label>
            </div>

            {/* Custom Instructions */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-semibold text-[var(--text-muted)]">Custom Instructions (AI #1)</div>
              {instructions.map((inst) => (
                <div key={inst.id} className="flex items-center justify-between gap-2 px-2 py-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-app)] text-[10px]">
                  <label className="flex items-center gap-1.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={inst.enabledForAI1}
                      onChange={(e) => updateInstruction(inst.id, { enabledForAI1: e.target.checked })}
                    />
                    <span className="truncate">{inst.title}</span>
                  </label>
                  {canDeleteInstruction(inst) ? (
                    <button type="button" onClick={() => deleteInstruction(inst.id)} aria-label={`Delete ${inst.title}`} className="text-[var(--text-subtle)] hover:text-rose-400">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  ) : (
                    <Lock className="w-3 h-3 text-[var(--text-subtle)] shrink-0" aria-label="Protected rule" />
                  )}
                </div>
              ))}
              <div className="flex gap-1 pt-1">
                <input value={newInstTitle} onChange={(e) => setNewInstTitle(e.target.value)} placeholder="New rule title" className="w-1/3 px-2 py-1 text-[10px] rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]" />
                <input value={newInstBody} onChange={(e) => setNewInstBody(e.target.value)} placeholder="Rule content..." className="flex-1 px-2 py-1 text-[10px] rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]" />
                <button
                  type="button"
                  onClick={() => {
                    if (newInstTitle.trim() && newInstBody.trim()) {
                      addInstruction(newInstTitle, newInstBody, 'Custom');
                      setNewInstTitle('');
                      setNewInstBody('');
                    }
                  }}
                  aria-label="Add instruction"
                  className="px-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Prompt + Attachments */}
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1">
                {['Crisp outline CTA', 'High-contrast dark card', 'Subtle rounded pill'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAiPrompt(preset)}
                    className="px-2 py-0.5 text-[10px] rounded border border-[var(--border-hairline)] bg-[var(--bg-app)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <textarea
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                rows={3}
                placeholder="Describe colors, padding, typography, or layout updates..."
                className="w-full px-2.5 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
              />
              <div className="flex items-center justify-between gap-2">
                <input ref={attachRef} type="file" multiple className="hidden" onChange={(e) => handleAttachFiles(e.target.files)} />
                <button
                  type="button"
                  onClick={() => attachRef.current?.click()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
                >
                  <Paperclip className="w-3 h-3" /> Attach ({attachments.length})
                </button>
                <div className="flex items-center gap-1.5">
                  {previousElement && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveElement(previousElement);
                        setPreviousElement(null);
                        notify('Reverted AI #1 edit');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
                    >
                      <RotateCcw className="w-3 h-3" /> Revert
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={aiRunning}
                    onClick={handleRunAI1}
                    className="px-3.5 py-1.5 text-[11px] font-semibold rounded text-white disabled:opacity-50"
                    style={{ backgroundColor: 'var(--pulsarity-accent)' }}
                  >
                    {aiRunning ? 'Running...' : 'Run Element AI'}
                  </button>
                </div>
              </div>
              {attachments.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {attachments.map((a, i) => (
                    <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] rounded bg-[var(--bg-elevated)]">
                      {a.name}
                      <button type="button" onClick={() => setAttachments((p) => p.filter((_, idx) => idx !== i))}><X className="w-2.5 h-2.5" /></button>
                    </span>
                  ))}
                </div>
              )}
              {aiMessage && (
                <div className="text-[11px] p-2.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-app)] text-[var(--text-muted)]">
                  {aiMessage}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
