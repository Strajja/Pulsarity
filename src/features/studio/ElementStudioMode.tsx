import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Copy,
  Pause,
  Play,
  RotateCcw,
  Save,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { ELEMENT_CATEGORIES, ELEMENT_CATALOG, createElementFromCatalog } from '../../data/catalog';
import { aiRouterService, buildDesignTokensInstruction, buildMandatoryStackInstruction } from '../../services/aiRouterService';
import { useApp } from '../../store/AppContext';
import type { InteractiveState, StylingEngine } from '../../types/pulsarity';
import { contrastRatio, getWcagBadge } from '../../utils/color';
import { generateElementCode, generateElementHtmlSnippet } from '../../utils/elementCodeGen';
import { ElementInspectorTabs } from './ElementInspectorTabs';
import { LiveElementPreview } from './LiveElementCanvas';

const STYLING_ENGINES: StylingEngine[] = [
  'Tailwind CSS',
  'Bootstrap 5',
  'Pure CSS',
  'SCSS / Sass',
  'CSS Modules',
];

export const ElementStudioMode: React.FC = () => {
  const {
    activeProject,
    activeElement,
    setActiveElement,
    library,
    saveElementToLibrary,
    deleteLibraryElement,
    setWorkspaceMode,
    setPendingSplitSourceId,
    updateActivePageHtml,
    setFullPreviewOpen,
    setExportModalOpen,
    allModels,
    getAISlotSettings,
    instructions,
    preferences,
    notify,
  } = useApp();

  const [leftTab, setLeftTab] = useState<'catalog' | 'library'>('catalog');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [backdrop, setBackdrop] = useState<'checker' | 'light' | 'dark' | 'custom'>('checker');
  const [customBg, setCustomBg] = useState('#1C2226');
  const [simState, setSimState] = useState<InteractiveState>('default');
  const [previewWidth, setPreviewWidth] = useState(560);
  const [zoom, setZoom] = useState(100);
  const [motionPaused, setMotionPaused] = useState(false);
  const [motionKey, setMotionKey] = useState(1);
  const [viewMode, setViewMode] = useState<'visual' | 'code' | 'split'>('visual');
  const [saveScope, setSaveScope] = useState<'project' | 'global'>('project');

  // AI Page Composer Drawer
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerPrompt, setComposerPrompt] = useState('');
  const [selectedRefNames, setSelectedRefNames] = useState<string[]>([]);
  const [assembling, setAssembling] = useState(false);

  const groupedCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return ELEMENT_CATEGORIES.map((cat) => ({
      category: cat,
      items: ELEMENT_CATALOG.filter(
        (item) => item.category === cat && (!q || item.label.toLowerCase().includes(q) || item.type.includes(q))
      ),
    })).filter((g) => g.items.length > 0);
  }, [catalogSearch]);

  if (!activeProject) return null;

  const effectiveEngine: StylingEngine = activeElement.stylingOverride || activeProject.styling;
  const engineMismatch = Boolean(activeElement.stylingOverride && activeElement.stylingOverride !== activeProject.styling);

  const ratio = contrastRatio(activeElement.styles.textColor, activeElement.styles.backgroundColor);
  const wcag = getWcagBadge(ratio);
  const generatedCode = generateElementCode(activeElement, effectiveEngine, getAISlotSettings('ai1').includeComments);

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(generatedCode);
    notify('Copied element code', `${activeElement.name} (${effectiveEngine})`, 'success');
  };

  const handleSaveToLibrary = () => {
    saveElementToLibrary(activeElement, saveScope);
  };

  const handleAssemblePage = async () => {
    setAssembling(true);
    try {
      const refs = library.filter((el) => selectedRefNames.includes(el.name));
      const fallbackHtml = `<div class="min-h-screen bg-[#0E1113] text-[#F4F6F8] p-8 space-y-6" data-node-id="assembled-root">\n${
        (refs.length > 0 ? refs : [activeElement])
          .map((r) => generateElementHtmlSnippet(r))
          .join('\n')
      }\n</div>`;

      const slot1 = getAISlotSettings('ai1');
      const model = allModels.find((m) => m.id === slot1.modelId) ?? allModels[0];

      if (!composerPrompt.trim()) {
        updateActivePageHtml(fallbackHtml);
        notify('Page assembled from selected elements', 'Switch to Split Builder or Preview to inspect.', 'success');
      } else {
        const res = await aiRouterService.run({
          model,
          prompt: `Assemble a complete responsive HTML page body using Tailwind classes from these saved elements: ${selectedRefNames.map((n) => `@${n}`).join(', ') || activeElement.name}.\nLayout instructions: ${composerPrompt}\nReturn ONLY clean HTML markup.`,
          systemInstruction: `${buildMandatoryStackInstruction(activeProject)}\n\n${buildDesignTokensInstruction(activeProject, preferences.theme)}`,
          includeComments: slot1.includeComments,
          customInstructions: instructions.filter((i) => i.enabledForAI1),
        });
        const cleanMarkup = res.text.replace(/^```html\s*/i, '').replace(/```$/i, '').trim();
        updateActivePageHtml(cleanMarkup || fallbackHtml);
        notify('Page assembled with AI', `Built via ${res.modelName}`, 'success');
      }
    } catch (err: unknown) {
      notify('AI Composer error', (err as Error).message, 'error');
    } finally {
      setAssembling(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* 3-Column Element Studio */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
        {/* LEFT PANEL: Catalog + Saved Library */}
        <aside className="lg:col-span-3 xl:col-span-2 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-col min-h-0">
          <div className="grid grid-cols-2 border-b border-[var(--border-hairline)] text-xs shrink-0">
            <button
              type="button"
              onClick={() => setLeftTab('catalog')}
              className={`py-2.5 font-semibold border-b-2 ${leftTab === 'catalog' ? 'text-[var(--text-primary)]' : 'border-transparent text-[var(--text-subtle)]'}`}
              style={leftTab === 'catalog' ? { borderBottomColor: 'var(--pulsarity-accent)' } : undefined}
            >
              Catalog ({ELEMENT_CATALOG.length})
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('library')}
              className={`py-2.5 font-semibold border-b-2 ${leftTab === 'library' ? 'text-[var(--text-primary)]' : 'border-transparent text-[var(--text-subtle)]'}`}
              style={leftTab === 'library' ? { borderBottomColor: 'var(--pulsarity-accent)' } : undefined}
            >
              Library ({library.length})
            </button>
          </div>

          {/* Per-Element Styling Engine Override */}
          <div className="p-2.5 border-b border-[var(--border-hairline)] space-y-1.5 shrink-0">
            <label className="block text-[10px] font-semibold text-[var(--text-subtle)]">Element Styling Engine</label>
            <select
              value={effectiveEngine}
              onChange={(e) =>
                setActiveElement((prev) => ({
                  ...prev,
                  stylingOverride: e.target.value as StylingEngine,
                }))
              }
              aria-label="Per-element styling engine"
              className="w-full px-2 py-1 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]"
            >
              {STYLING_ENGINES.map((eng) => <option key={eng} value={eng}>{eng}</option>)}
            </select>
            {engineMismatch && (
              <div className="text-[10px] p-1.5 rounded bg-amber-500/10 border border-amber-600/40 dark:border-amber-500/40 text-amber-800 dark:text-amber-300 flex items-start gap-1">
                <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                <div>
                  Differs from project default ({activeProject.styling}).{' '}
                  <button
                    type="button"
                    onClick={() => setActiveElement((p) => ({ ...p, stylingOverride: null }))}
                    className="underline font-semibold"
                  >
                    Convert back
                  </button>
                </div>
              </div>
            )}
          </div>

          {leftTab === 'catalog' ? (
            <div className="flex-1 flex flex-col min-h-0">
              <div className="p-2 border-b border-[var(--border-hairline)] shrink-0">
                <div className="relative">
                  <Search className="w-3 h-3 absolute left-2 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]" />
                  <input
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Find element..."
                    className="w-full pl-7 pr-2 py-1.5 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                  />
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-3">
                {groupedCatalog.map((group) => (
                  <div key={group.category}>
                    <div className="text-[10px] font-semibold text-[var(--text-subtle)] px-1.5 mb-1">
                      {group.category}
                    </div>
                    <div className="space-y-0.5">
                      {group.items.map((item) => {
                        const active = activeElement.catalogType === item.type;
                        return (
                          <button
                            key={item.type}
                            type="button"
                            onClick={() => setActiveElement(createElementFromCatalog(item, 'project', activeProject.id))}
                            className={`w-full text-left px-2 py-1.5 rounded text-[11px] transition-colors ${
                              active ? 'font-semibold' : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                            }`}
                            style={active ? { backgroundColor: 'var(--pulsarity-accent-tint)', color: 'var(--pulsarity-accent)' } : undefined}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
              {library.map((item) => (
                <div key={item.id} className="p-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-app)] flex items-center justify-between gap-1 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setActiveElement(JSON.parse(JSON.stringify(item)))}
                    className="min-w-0 text-left flex-1"
                  >
                    <div className="font-semibold truncate">{item.name}</div>
                    <div className="text-[10px] text-[var(--text-subtle)]">{item.scope}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteLibraryElement(item.id)}
                    aria-label={`Delete ${item.name}`}
                    className="p-1 text-[var(--text-subtle)] hover:text-rose-400"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </aside>

        {/* CENTER CANVAS: Instant Live Isolated Preview */}
        <section className="lg:col-span-5 xl:col-span-6 flex flex-col min-h-0 bg-[var(--bg-app)]">
          {/* Top Canvas Toolbar */}
          <div className="px-3 py-2 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-2 text-[11px] shrink-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <div className="inline-flex rounded border border-[var(--border-hairline)] overflow-hidden">
                {(['checker', 'dark', 'light', 'custom'] as const).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBackdrop(b)}
                    className={`px-2 py-1 capitalize ${backdrop === b ? 'bg-[var(--bg-elevated)] font-semibold' : 'text-[var(--text-subtle)]'}`}
                  >
                    {b}
                  </button>
                ))}
              </div>
              {backdrop === 'custom' && (
                <input type="color" aria-label="Custom backdrop color" value={customBg} onChange={(e) => setCustomBg(e.target.value)} className="w-6 h-6 rounded border border-[var(--border-hairline)]" />
              )}
              <select
                value={simState}
                onChange={(e) => setSimState(e.target.value as InteractiveState)}
                aria-label="Interactive state simulator"
                className="px-2 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]"
              >
                {(['default', 'hover', 'active', 'focus', 'disabled', 'loading', 'error'] as const).map((st) => (
                  <option key={st} value={st}>State: {st}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold border ${
                  wcag === 'Fail'
                    ? 'border-rose-600/40 dark:border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400'
                    : 'border-emerald-600/40 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400'
                }`}
                title="WCAG Contrast Ratio (text vs background)"
              >
                {ratio.toFixed(1)}:1 {wcag}
              </span>
              <button type="button" onClick={() => setMotionPaused((v) => !v)} aria-label={motionPaused ? 'Play animation' : 'Pause animation'} className="p-1 rounded border border-[var(--border-hairline)]">
                {motionPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              </button>
              <button type="button" onClick={() => setMotionKey((k) => k + 1)} aria-label="Replay animation" className="p-1 rounded border border-[var(--border-hairline)]">
                <RotateCcw className="w-3 h-3" />
              </button>
              <div className="inline-flex rounded border border-[var(--border-hairline)] overflow-hidden">
                {(['visual', 'code', 'split'] as const).map((vm) => (
                  <button
                    key={vm}
                    type="button"
                    onClick={() => setViewMode(vm)}
                    className={`px-2 py-1 capitalize ${viewMode === vm ? 'bg-[var(--bg-elevated)] font-semibold' : 'text-[var(--text-subtle)]'}`}
                  >
                    {vm}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Width & Zoom sub-bar */}
          <div className="px-3 py-1.5 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-between gap-4 text-[10px] text-[var(--text-subtle)] shrink-0">
            <div className="flex items-center gap-2">
              <span>Width</span>
              <input type="range" min={220} max={900} value={previewWidth} onChange={(e) => setPreviewWidth(Number(e.target.value))} className="w-28" />
              <span className="font-mono tabular-nums">{previewWidth}px</span>
            </div>
            <div className="flex items-center gap-2">
              <span>Zoom</span>
              <input type="range" min={50} max={200} step={10} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="w-24" />
              <span className="font-mono tabular-nums">{zoom}%</span>
            </div>
          </div>

          {/* Preview Stage */}
          <div className="flex-1 overflow-auto flex flex-col min-h-[300px]">
            {(viewMode === 'visual' || viewMode === 'split') && (
              <div
                className={`flex-1 flex items-center justify-center p-8 overflow-auto ${
                  backdrop === 'checker' ? 'checkerboard-bg' : ''
                }`}
                style={{
                  backgroundColor:
                    backdrop === 'dark' ? '#0E1113' : backdrop === 'light' ? '#F5F6F7' : backdrop === 'custom' ? customBg : undefined,
                }}
              >
                <div
                  className="flex items-center justify-center transition-all"
                  style={{
                    width: `${previewWidth}px`,
                    maxWidth: '100%',
                    transform: `scale(${zoom / 100})`,
                    transformOrigin: 'center',
                  }}
                >
                  <LiveElementPreview
                    element={activeElement}
                    simState={simState}
                    motionPaused={motionPaused}
                    motionKey={motionKey}
                  />
                </div>
              </div>
            )}

            {(viewMode === 'code' || viewMode === 'split') && (
              <div className={`${viewMode === 'split' ? 'h-48 border-t border-[var(--border-hairline)]' : 'flex-1'} bg-[#0B0D0F] p-4 overflow-auto`}>
                <pre className="font-mono text-[11px] leading-relaxed text-[#C7D0D6] whitespace-pre-wrap">
                  {generatedCode}
                </pre>
              </div>
            )}
          </div>

          {/* Action bar below preview */}
          <div className="px-3 py-2.5 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <input
                value={activeElement.name}
                onChange={(e) => setActiveElement((prev) => ({ ...prev, name: e.target.value }))}
                aria-label="Element name"
                className="px-2.5 py-1 text-xs font-mono font-semibold rounded border border-[var(--border-hairline)] bg-[var(--bg-app)] w-40"
              />
              <select
                value={saveScope}
                onChange={(e) => setSaveScope(e.target.value as 'project' | 'global')}
                aria-label="Library save scope"
                className="px-2 py-1 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]"
              >
                <option value="project">Project</option>
                <option value="global">Global</option>
              </select>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={handleSaveToLibrary}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold rounded text-white"
                style={{ backgroundColor: 'var(--pulsarity-accent)' }}
              >
                <Save className="w-3.5 h-3.5" /> Save to Library
              </button>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
              >
                <Copy className="w-3.5 h-3.5" /> Copy Code
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingSplitSourceId('__active__');
                  setWorkspaceMode('split');
                  notify('Ready in Split Builder', `${activeElement.name} is queued for placement.`);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
              >
                <Send className="w-3.5 h-3.5" /> Send to Split
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: Inspector + AI #1 */}
        <aside className="lg:col-span-4 border-l border-[var(--border-hairline)] min-h-0 flex flex-col">
          <ElementInspectorTabs onReplayMotion={() => setMotionKey((k) => k + 1)} />
        </aside>
      </div>

      {/* Bottom Collapsible AI Page Composer Drawer */}
      <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] shrink-0">
        <button
          type="button"
          onClick={() => setComposerOpen((v) => !v)}
          className="w-full px-4 py-2 flex items-center justify-between text-xs font-semibold hover:bg-[var(--bg-elevated)]"
        >
          <span>AI Page Composer — Assemble Site from Saved Elements</span>
          {composerOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
        </button>
        {composerOpen && (
          <div className="p-4 border-t border-[var(--border-hairline)] grid md:grid-cols-12 gap-4 text-xs">
            <div className="md:col-span-8 space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] text-[var(--text-subtle)] mr-1">Reference @elements:</span>
                {library.map((item) => {
                  const selected = selectedRefNames.includes(item.name);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        setSelectedRefNames((prev) =>
                          selected ? prev.filter((n) => n !== item.name) : [...prev, item.name]
                        )
                      }
                      className="px-2 py-0.5 text-[10px] font-mono rounded border"
                      style={{
                        borderColor: selected ? 'var(--pulsarity-accent)' : 'var(--border-hairline)',
                        backgroundColor: selected ? 'var(--pulsarity-accent-tint)' : 'var(--bg-app)',
                      }}
                    >
                      @{item.name}
                    </button>
                  );
                })}
              </div>
              <textarea
                value={composerPrompt}
                onChange={(e) => setComposerPrompt(e.target.value)}
                rows={2}
                placeholder="Describe page order, navigation links, spacing, and responsive breakpoints (Mobile 375 / Tablet 768 / Laptop 1280 / Desktop 1440)..."
                className="w-full px-3 py-2 text-xs rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]"
              />
            </div>
            <div className="md:col-span-4 flex flex-col justify-between gap-2">
              <button
                type="button"
                disabled={assembling}
                onClick={handleAssemblePage}
                className="w-full py-2 text-xs font-semibold rounded text-white"
                style={{ backgroundColor: 'var(--pulsarity-accent)' }}
              >
                {assembling ? 'Assembling...' : 'Assemble Page with AI'}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFullPreviewOpen(true)}
                  className="py-1.5 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
                >
                  Preview Site
                </button>
                <button
                  type="button"
                  onClick={() => setExportModalOpen(true)}
                  className="py-1.5 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
                >
                  Go to AI #3
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
