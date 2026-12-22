import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Box,
  Check,
  Copy,
  Crosshair,
  FolderTree,
  Grid,
  Lock,
  Monitor,
  Paperclip,
  RotateCcw,
  Save,
  Shield,
  Smartphone,
  Tablet,
  Trash2,
  X,
} from 'lucide-react';
import { DEFAULT_ELEMENT_STYLES, DEFAULT_MOTION } from '../../data/catalog';
import { aiRouterService, buildDesignTokensInstruction, buildMandatoryStackInstruction, type AIRequestAttachment } from '../../services/aiRouterService';
import { useApp } from '../../store/AppContext';
import type { DOMNodeSummary, StudioElement } from '../../types/pulsarity';
import { prepareElementInstanceForPlacement } from '../../utils/aiRules';
import { generateElementHtmlSnippet } from '../../utils/elementCodeGen';
import {
  isTrustedIframeMessageEvent,
  isValidNodeId,
  MSG_NODE_SELECTED,
  MSG_SYNC_INSPECT,
} from '../../utils/postMessage';
import {
  ensureDataNodeIds,
  extractDomTree,
  extractLocalNodeContext,
  getNodeOuterHtml,
  mutateDomByNodeId,
  performNodeAction,
  runQuickAudit,
  sanitizeHtml,
} from '../../utils/sanitize';
import { MediaGalleryView } from '../media/MediaGalleryView';
import { ElementInspectorTabs } from '../studio/ElementInspectorTabs';

type RightTab = 'place' | 'edit' | 'library' | 'media' | 'audit';
type InsertPos = 'inside-start' | 'inside-end' | 'before' | 'after' | 'replace';

export const SplitBuilderMode: React.FC = () => {
  const {
    activeProject,
    activeElement,
    setActiveElement,
    pendingSplitSourceId,
    setPendingSplitSourceId,
    library,
    saveElementToLibrary,
    updateActivePageHtml,
    updateProject,
    allModels,
    getAISlotSettings,
    updateAISlotSettings,
    instructions,
    updateInstruction,
    setApiModelsModalOpen,
    preferences,
    notify,
  } = useApp();

  const [splitPercent, setSplitPercent] = useState(60);
  const draggingRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Canvas toolbar state
  const [viewportWidth, setViewportWidth] = useState(1280);
  const [rotated, setRotated] = useState(false);
  const [zoom, setZoom] = useState(90);
  const [showGrid, setShowGrid] = useState(false);
  const [inspectEnabled, setInspectEnabled] = useState(true);
  const [treeOpen, setTreeOpen] = useState(false);

  // Selected DOM node
  const [selectedNodeId, setSelectedNodeId] = useState('');
  const [selectedTag, setSelectedTag] = useState('');
  const [breadcrumb, setBreadcrumb] = useState<string[]>([]);

  // Right panel tabs
  const [rightTab, setRightTab] = useState<RightTab>('place');

  // Placement, Direct Edit & AI #2 state
  const [elementSourceId, setElementSourceId] = useState<string>(pendingSplitSourceId || '__active__');
  const [insertPos, setInsertPos] = useState<InsertPos>('inside-end');
  const [directEditPrompt, setDirectEditPrompt] = useState('');
  const [directEditing, setDirectEditing] = useState(false);
  const [ai2Prompt, setAi2Prompt] = useState('');
  const [ai2Running, setAi2Running] = useState(false);
  const [pendingDiff, setPendingDiff] = useState<{
    before: string;
    after: string;
    beforeSnippet: string;
    afterSnippet: string;
    summary: string;
    mode: 'direct-edit' | 'place';
  } | null>(null);
  const [attachments, setAttachments] = useState<AIRequestAttachment[]>([]);
  const attachRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (pendingSplitSourceId) {
      setElementSourceId(pendingSplitSourceId);
      setPendingSplitSourceId('');
    }
  }, [pendingSplitSourceId, setPendingSplitSourceId]);

  const activePage = activeProject?.pages.find((p) => p.id === activeProject.activePageId) ?? activeProject?.pages[0];
  const taggedHtml = useMemo(() => ensureDataNodeIds(activePage?.html || ''), [activePage?.html]);
  const domTree = useMemo(() => extractDomTree(taggedHtml), [taggedHtml]);
  const auditIssues = useMemo(() => runQuickAudit(taggedHtml), [taggedHtml]);

  const slot2 = getAISlotSettings('ai2');
  const selectedModel2 = allModels.find((m) => m.id === slot2.modelId) ?? allModels[0];

  // Clear selected DOM target & pending diff when switching pages
  useEffect(() => {
    setSelectedNodeId('');
    setSelectedTag('');
    setBreadcrumb([]);
    setPendingDiff(null);
  }, [activePage?.id]);

  const chosenElement: StudioElement =
    elementSourceId === '__active__'
      ? activeElement
      : library.find((item) => item.id === elementSourceId) ?? activeElement;

  // Build sandboxed iframe srcDoc with safe inspect postMessage bridge
  const srcDoc = useMemo(() => {
    const clean = sanitizeHtml(taggedHtml);
    const accent = /^#[0-9a-fA-F]{3,8}$/.test(preferences.accentHex) ? preferences.accentHex : '#3F876A';
    const parentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
    const gridStyle = showGrid
      ? `body::after{content:"";position:fixed;inset:0;pointer-events:none;background-image:linear-gradient(to right, rgba(148,163,184,0.12) 1px, transparent 1px),linear-gradient(to bottom, rgba(148,163,184,0.12) 1px, transparent 1px);background-size:32px 32px;z-index:9998;}`
      : '';
    return `<!doctype html>
<html>
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<script src="https://cdn.tailwindcss.com"></script>
<style>
  body { margin:0; background:#0E1113; color:#F4F6F8; font-family:"Plus Jakarta Sans",system-ui,sans-serif; }
  .__pulsar-hover { outline: 1.5px dashed ${accent} !important; outline-offset: 2px !important; cursor: crosshair !important; }
  .__pulsar-selected { outline: 2px solid ${accent} !important; outline-offset: 2px !important; }
  ${gridStyle}
</style>
</head>
<body>
${clean}
<div id="__pulsar_badge__" style="position:fixed;display:none;pointer-events:none;background:${accent};color:#fff;font:600 10px monospace;padding:2px 6px;border-radius:3px;z-index:99999;"></div>
<script>
(function(){
  var inspectOn = ${inspectEnabled ? 'true' : 'false'};
  var parentOrigin = ${JSON.stringify(parentOrigin)};
  var badge = document.getElementById('__pulsar_badge__');
  var hovered = null;
  var selectedId = ${JSON.stringify(isValidNodeId(selectedNodeId, true) ? selectedNodeId : '')};
  var nodeIdRe = /^[a-zA-Z0-9_:-]{0,128}$/;

  function highlightSelected(){
    document.querySelectorAll('.__pulsar-selected').forEach(function(el){ el.classList.remove('__pulsar-selected'); });
    if(selectedId && nodeIdRe.test(selectedId)){
      var safeId = (typeof CSS !== 'undefined' && typeof CSS.escape === 'function')
        ? CSS.escape(selectedId)
        : selectedId.replace(/["\\\\]/g, '\\\\$&');
      var el = document.querySelector('[data-node-id="' + safeId + '"]');
      if(el) el.classList.add('__pulsar-selected');
    }
  }
  highlightSelected();

  function getBreadcrumb(el){
    var parts = [];
    var cur = el;
    while(cur && cur !== document.body && parts.length < 8){
      var t = cur.tagName.toLowerCase();
      if(cur.id) t += '#' + cur.id;
      else if(typeof cur.className === 'string' && cur.className.trim()){
        var first = cur.className.trim().split(/\\s+/)[0];
        if(first && !first.startsWith('__pulsar')) t += '.' + first;
      }
      parts.unshift(t.slice(0, 80));
      cur = cur.parentElement;
    }
    return parts;
  }

  document.addEventListener('mouseover', function(e){
    if(!inspectOn) return;
    var t = e.target;
    if(!t || t === document.body || t === document.documentElement || t === badge) return;
    if(hovered && hovered !== t) hovered.classList.remove('__pulsar-hover');
    hovered = t;
    t.classList.add('__pulsar-hover');
    var rect = t.getBoundingClientRect();
    var nid = t.getAttribute('data-node-id') || '';
    badge.textContent = '<' + t.tagName.toLowerCase() + '>' + (nid ? ' ' + nid : '');
    badge.style.display = 'block';
    badge.style.left = Math.max(4, rect.left) + 'px';
    badge.style.top = Math.max(4, rect.top - 20) + 'px';
  });

  document.addEventListener('mouseout', function(e){
    if(e.target && e.target.classList) e.target.classList.remove('__pulsar-hover');
    badge.style.display = 'none';
  });

  window.addEventListener('message', function(ev){
    if(ev.source !== window.parent) return;
    if(ev.origin !== parentOrigin && ev.origin !== 'null') return;
    if(!ev.data || typeof ev.data !== 'object' || ev.data.type !== '${MSG_SYNC_INSPECT}') return;
    if(typeof ev.data.inspectEnabled === 'boolean'){
      inspectOn = ev.data.inspectEnabled;
      if(!inspectOn && hovered){ hovered.classList.remove('__pulsar-hover'); badge.style.display = 'none'; }
    }
    if(typeof ev.data.selectedNodeId === 'string' && nodeIdRe.test(ev.data.selectedNodeId)){
      selectedId = ev.data.selectedNodeId;
      highlightSelected();
    }
  });

  document.addEventListener('click', function(e){
    if(!inspectOn) return;
    var t = e.target;
    if(!t || t === document.body || t === document.documentElement || t === badge) return;
    e.preventDefault();
    e.stopPropagation();
    var nid = t.getAttribute('data-node-id') || '';
    if(!nodeIdRe.test(nid)) nid = '';
    selectedId = nid;
    highlightSelected();
    window.parent.postMessage({
      type: '${MSG_NODE_SELECTED}',
      nodeId: nid,
      tagName: t.tagName.toLowerCase().slice(0, 32),
      breadcrumb: getBreadcrumb(t)
    }, parentOrigin && parentOrigin !== 'null' ? parentOrigin : '*');
  }, true);
})();
</script>
</body>
</html>`;
  }, [taggedHtml, preferences.accentHex, showGrid]);

  // Sync inspect mode & selected node highlight smoothly without reloading iframe.
  // Sandboxed srcdoc iframes (without allow-same-origin) have opaque origin 'null',
  // so targetOrigin '*' is required for parent -> iframe non-sensitive UI sync messages.
  useEffect(() => {
    iframeRef.current?.contentWindow?.postMessage(
      { type: MSG_SYNC_INSPECT, inspectEnabled, selectedNodeId },
      '*'
    );
  }, [inspectEnabled, selectedNodeId]);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (!isTrustedIframeMessageEvent(e, iframeRef.current?.contentWindow, window.location.origin)) {
        return;
      }
      setSelectedNodeId(e.data.nodeId);
      setSelectedTag(e.data.tagName);
      setBreadcrumb(e.data.breadcrumb);
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  // Split resize drag handling
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!draggingRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitPercent(Math.min(78, Math.max(35, pct)));
    };
    const onUp = () => {
      draggingRef.current = false;
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  if (!activeProject || !activePage) return null;

  const selectedOuterHtml = selectedNodeId ? getNodeOuterHtml(taggedHtml, selectedNodeId) : '';

  const handleDirectInsert = () => {
    const instanceCopy = prepareElementInstanceForPlacement(chosenElement);
    const snippet = generateElementHtmlSnippet(instanceCopy);
    const updated = mutateDomByNodeId(taggedHtml, selectedNodeId, insertPos, snippet);
    updateActivePageHtml(updated, true);
    notify('Inserted element directly', `${instanceCopy.name} (${insertPos})`, 'success');
  };

  const handleDirectEditSelected = async () => {
    if (!selectedNodeId) {
      notify('Select an element first', 'Click any node on the canvas or DOM Tree.', 'warning');
      return;
    }
    if (!directEditPrompt.trim()) {
      notify('Enter an edit prompt', 'Describe how to update the selected element.', 'warning');
      return;
    }
    const localCtx = extractLocalNodeContext(taggedHtml, selectedNodeId);
    if (!localCtx) {
      notify('Selected node not found', 'Re-select the element on the canvas.', 'warning');
      return;
    }

    setDirectEditing(true);
    try {
      const tokenRule = buildDesignTokensInstruction(activeProject, preferences.theme);
      const sys = [
        buildMandatoryStackInstruction(activeProject),
        tokenRule,
        'LOCAL-CONTEXT DIRECT EDIT MODE: You are editing ONLY the provided target HTML block.',
        'Return ONLY the updated HTML markup for that single element block (no markdown fences, no full page wrapper, no <html> or <body> tags).',
      ].join('\n\n');

      const prompt = [
        `Target Node ID: ${localCtx.nodeId}`,
        `Parent Context: <${localCtx.parentTag}${localCtx.parentClassName ? ` class="${localCtx.parentClassName}"` : ''}>`,
        `Selected Block HTML:\n${localCtx.outerHtml}`,
        `Edit Instruction: ${directEditPrompt.trim()}`,
      ].join('\n\n');

      const res = await aiRouterService.run({
        model: selectedModel2,
        prompt,
        systemInstruction: sys,
        includeComments: slot2.includeComments,
        customInstructions: instructions.filter((i) => i.enabledForAI2),
        attachments,
      });

      const cleanOut = res.text.replace(/^```html\s*/i, '').replace(/```$/i, '').trim();
      const sanitizedFragment = sanitizeHtml(cleanOut);
      if (!sanitizedFragment.includes('<')) {
        throw new Error('Model did not return valid HTML markup for the selected element.');
      }

      const nextHtml = mutateDomByNodeId(taggedHtml, selectedNodeId, 'replace', sanitizedFragment);
      setPendingDiff({
        before: taggedHtml,
        after: nextHtml,
        beforeSnippet: localCtx.outerHtml,
        afterSnippet: ensureDataNodeIds(sanitizedFragment),
        summary: `Direct Edit patch for <${localCtx.tagName}> [${localCtx.nodeId}] from ${res.modelName} (local-context only). Review Before/After below.`,
        mode: 'direct-edit',
      });
      notify('Direct edit diff ready', 'Review Before/After and accept or revert.', 'info');
    } catch (err: unknown) {
      notify('Direct Edit failed', (err as Error).message, 'error');
    } finally {
      setDirectEditing(false);
    }
  };

  const handleRunAI2 = async () => {
    setAi2Running(true);
    try {
      const instanceCopy = prepareElementInstanceForPlacement(chosenElement);
      const elementCopyHtml = generateElementHtmlSnippet(instanceCopy);
      const localCtx = selectedNodeId ? extractLocalNodeContext(taggedHtml, selectedNodeId) : null;
      const mutationNote =
        slot2.mutationMode === 'preserve'
          ? 'ELEMENT MUTATION RULE: Preserve the exact inserted element copy unmodified. Only adjust surrounding spacing/container if required.'
          : 'ELEMENT MUTATION RULE: You may adapt colors, spacing, or typography of the inserted INSTANCE ONLY to fit the rest of the website cleanly. Never alter the original Library component.';
      const autoFitNote = slot2.autoFitEnabled
        ? 'PROTECTED AUTO-FIT RULE: Automatically place elements cleanly, scale spacing, alignment, contrast, and responsive breakpoints to match the rest of the website without breaking existing layout.'
        : 'Auto-fit rule disabled by user.';
      const tokenRule = buildDesignTokensInstruction(activeProject, preferences.theme);
      const useLocalContext = Boolean(localCtx);
      const outputInstruction = useLocalContext
        ? 'LOCAL-CONTEXT MODE: Return ONLY the HTML fragment to insert/replace for the target block (no full page wrapper, no markdown fences).'
        : 'Return ONLY the full updated HTML markup for the page body.';
      const sys = `${buildMandatoryStackInstruction(activeProject)}\n\n${tokenRule}\n\n${autoFitNote}\n${mutationNote}\n${outputInstruction}`;

      const prompt = useLocalContext && localCtx
        ? `Target Node ID: ${localCtx.nodeId}\nParent Context: <${localCtx.parentTag}${localCtx.parentClassName ? ` class="${localCtx.parentClassName}"` : ''}>\nTarget Block HTML:\n${localCtx.outerHtml}\n\nPlacement Position: ${insertPos}\nElement HTML to insert (${chosenElement.name}):\n${elementCopyHtml}\n\nUser placement instruction: ${ai2Prompt || 'Place cleanly with balanced spacing and mobile responsiveness.'}`
        : `Current Page HTML:\n${taggedHtml}\n\nTarget Node ID: (append to root)\nPlacement Position: ${insertPos}\nElement HTML to insert (${chosenElement.name}):\n${elementCopyHtml}\n\nUser placement instruction: ${ai2Prompt || 'Place cleanly with balanced spacing and mobile responsiveness.'}`;

      const res = await aiRouterService.run({
        model: selectedModel2,
        prompt,
        systemInstruction: sys,
        includeComments: slot2.includeComments,
        customInstructions: instructions.filter((i) => i.enabledForAI2),
        attachments,
      });

      const cleanOut = res.text.replace(/^```html\s*/i, '').replace(/```$/i, '').trim();
      const sanitizedOut = sanitizeHtml(cleanOut);
      const nextHtml = useLocalContext && localCtx
        ? mutateDomByNodeId(
            taggedHtml,
            localCtx.nodeId,
            insertPos,
            sanitizedOut.includes('<') ? sanitizedOut : elementCopyHtml
          )
        : sanitizedOut.includes('<')
        ? ensureDataNodeIds(sanitizedOut)
        : mutateDomByNodeId(taggedHtml, selectedNodeId, insertPos, elementCopyHtml);

      setPendingDiff({
        before: taggedHtml,
        after: nextHtml,
        beforeSnippet: localCtx ? localCtx.outerHtml : taggedHtml,
        afterSnippet: sanitizedOut.includes('<') ? ensureDataNodeIds(sanitizedOut) : ensureDataNodeIds(elementCopyHtml),
        summary: `Proposed patch from ${res.modelName} (${slot2.mutationMode === 'preserve' ? 'element preserved' : 'instance adapted'}${useLocalContext ? ', local-context only' : ''}). Original library item remains untouched.`,
        mode: 'place',
      });
      notify('AI #2 diff ready', 'Review and accept or reject changes.', 'info');
    } catch (err: unknown) {
      notify('AI #2 request failed', (err as Error).message, 'error');
    } finally {
      setAi2Running(false);
    }
  };

  const handleNodeAction = (action: 'delete' | 'duplicate' | 'wrap' | 'move-up' | 'move-down') => {
    if (!selectedNodeId) return;
    const next = performNodeAction(taggedHtml, selectedNodeId, action);
    updateActivePageHtml(next, true);
    if (action === 'delete') setSelectedNodeId('');
    notify(`Node action: ${action}`, selectedNodeId);
  };

  const handleSaveNodeToLibrary = () => {
    if (!selectedNodeId || !selectedOuterHtml) return;
    const saved: StudioElement = {
      id: `node-el-${Date.now().toString(36)}`,
      name: `Saved${selectedTag ? selectedTag[0].toUpperCase() + selectedTag.slice(1) : 'Node'}`,
      catalogType: 'card',
      category: 'Layout & Sections',
      tag: selectedTag || 'div',
      stylingOverride: null,
      styles: { ...DEFAULT_ELEMENT_STYLES },
      content: { text: `Extracted <${selectedTag}>` },
      motion: { ...DEFAULT_MOTION },
      supportsMedia: false,
      customHtmlOverride: selectedOuterHtml,
      scope: 'project',
      projectId: activeProject.id,
      updatedAt: new Date().toISOString(),
    };
    saveElementToLibrary(saved, 'project');
  };

  const renderTree = (nodes: DOMNodeSummary[], depth = 0) =>
    nodes.map((node) => {
      const selected = node.nodeId === selectedNodeId;
      return (
        <div key={node.nodeId}>
          <button
            type="button"
            onClick={() => {
              setSelectedNodeId(node.nodeId);
              setSelectedTag(node.tag);
              setBreadcrumb([node.tag]);
            }}
            className={`w-full text-left py-1 px-2 text-[11px] font-mono rounded truncate flex items-center gap-1 ${
              selected ? 'font-semibold' : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]'
            }`}
            style={{
              paddingLeft: `${8 + depth * 12}px`,
              backgroundColor: selected ? 'var(--pulsarity-accent-tint)' : undefined,
              color: selected ? 'var(--pulsarity-accent)' : undefined,
            }}
          >
            <span>&lt;{node.tag}&gt;</span>
            {node.idAttr && <span className="opacity-70">#{node.idAttr}</span>}
            {node.textPreview && <span className="text-[var(--text-subtle)] truncate">"{node.textPreview}"</span>}
          </button>
          {node.children.length > 0 && renderTree(node.children, depth + 1)}
        </div>
      );
    });

  const effectiveWidth = rotated ? Math.min(viewportWidth, 640) : viewportWidth;

  return (
    <div ref={containerRef} className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
      {/* LEFT: Live Website Preview + Inspect + DOM Tree */}
      <section
        className="flex flex-col min-h-[380px] min-w-0 bg-[#090B0D]"
        style={{ flexBasis: `${splitPercent}%`, flexGrow: 0, flexShrink: 0 }}
      >
        {/* Canvas Toolbar */}
        <div className="px-3 py-2 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 text-[11px] shrink-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { w: 375, icon: Smartphone, label: '375' },
              { w: 768, icon: Tablet, label: '768' },
              { w: 1280, icon: Monitor, label: '1280' },
              { w: 1440, icon: Monitor, label: '1440' },
            ].map((p) => (
              <button
                key={p.w}
                type="button"
                onClick={() => {
                  setViewportWidth(p.w);
                  setRotated(false);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[var(--border-hairline)] tabular-nums"
                style={viewportWidth === p.w ? { backgroundColor: 'var(--pulsarity-accent-tint)', borderColor: 'var(--pulsarity-accent)' } : undefined}
              >
                <p.icon className="w-3 h-3" /> {p.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setRotated((v) => !v)}
              aria-label="Rotate viewport"
              className="p-1 rounded border border-[var(--border-hairline)]"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
            <select
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              aria-label="Canvas zoom"
              className="px-1.5 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-app)] font-mono text-[10px]"
            >
              {[50, 75, 90, 100, 125].map((z) => <option key={z} value={z}>{z}%</option>)}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowGrid((v) => !v)}
              aria-label="Toggle grid overlay"
              className="p-1.5 rounded border border-[var(--border-hairline)]"
              style={showGrid ? { backgroundColor: 'var(--pulsarity-accent-tint)', borderColor: 'var(--pulsarity-accent)' } : undefined}
            >
              <Grid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setTreeOpen((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--border-hairline)]"
              style={treeOpen ? { backgroundColor: 'var(--pulsarity-accent-tint)', borderColor: 'var(--pulsarity-accent)' } : undefined}
            >
              <FolderTree className="w-3.5 h-3.5" /> Tree
            </button>
            <button
              type="button"
              onClick={() => setInspectEnabled((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded font-semibold ${inspectEnabled ? 'text-white' : 'border border-[var(--border-hairline)]'}`}
              style={inspectEnabled ? { backgroundColor: 'var(--pulsarity-accent)' } : undefined}
            >
              <Crosshair className="w-3.5 h-3.5" /> Inspect
            </button>
          </div>
        </div>

        {/* Selected Node Breadcrumb + Quick Actions */}
        {selectedNodeId && (
          <div className="px-3 py-1.5 bg-[var(--bg-elevated)] border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 text-[10px] shrink-0">
            <div className="font-mono text-[var(--text-muted)] truncate">
              {breadcrumb.join(' › ') || `<${selectedTag}>`} <span className="opacity-70">[{selectedNodeId}]</span>
            </div>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => handleNodeAction('move-up')} aria-label="Move node up" className="p-1 rounded hover:bg-[var(--bg-surface)]"><ArrowUp className="w-3 h-3" /></button>
              <button type="button" onClick={() => handleNodeAction('move-down')} aria-label="Move node down" className="p-1 rounded hover:bg-[var(--bg-surface)]"><ArrowDown className="w-3 h-3" /></button>
              <button type="button" onClick={() => handleNodeAction('duplicate')} aria-label="Duplicate node" className="p-1 rounded hover:bg-[var(--bg-surface)]"><Copy className="w-3 h-3" /></button>
              <button type="button" onClick={() => handleNodeAction('wrap')} aria-label="Wrap node in div" className="p-1 rounded hover:bg-[var(--bg-surface)]"><Box className="w-3 h-3" /></button>
              <button type="button" onClick={handleSaveNodeToLibrary} aria-label="Save node to library" className="p-1 rounded hover:bg-[var(--bg-surface)]"><Save className="w-3 h-3" /></button>
              <button type="button" onClick={() => handleNodeAction('delete')} aria-label="Delete node" className="p-1 rounded text-rose-400 hover:bg-rose-500/10"><Trash2 className="w-3 h-3" /></button>
            </div>
          </div>
        )}

        {/* Canvas + optional DOM tree drawer */}
        <div className="flex-1 flex min-h-0 overflow-hidden relative">
          {treeOpen && (
            <div className="w-56 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-y-auto p-2 shrink-0">
              <div className="text-[10px] font-semibold text-[var(--text-subtle)] px-2 mb-1.5">DOM Layer Tree</div>
              {renderTree(domTree)}
            </div>
          )}
          <div className="flex-1 overflow-auto p-4 flex justify-center items-start">
            <div
              className="origin-top transition-all"
              style={{ width: `${effectiveWidth}px`, maxWidth: '100%', transform: `scale(${zoom / 100})` }}
            >
              <iframe
                ref={iframeRef}
                title="Live website canvas"
                sandbox="allow-scripts"
                srcDoc={srcDoc}
                onLoad={() => {
                  iframeRef.current?.contentWindow?.postMessage(
                    { type: MSG_SYNC_INSPECT, inspectEnabled, selectedNodeId },
                    '*'
                  );
                }}
                className="w-full min-h-[680px] rounded border border-[var(--border-hairline)] bg-[#0E1113] shadow-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Resizable Split Handle */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize split panels"
        onMouseDown={() => { draggingRef.current = true; }}
        className="hidden lg:block w-1.5 cursor-col-resize bg-[var(--border-hairline)] hover:bg-[var(--pulsarity-accent)] transition-colors shrink-0"
      />

      {/* RIGHT: Multi-tab Workspace Panel */}
      <aside className="flex-1 min-w-0 flex flex-col border-l border-[var(--border-hairline)] bg-[var(--bg-surface)] min-h-0 overflow-hidden">
        <div className="grid grid-cols-5 border-b border-[var(--border-hairline)] bg-[var(--bg-app)] shrink-0">
          {[
            { id: 'place', label: 'Place & AI #2' },
            { id: 'edit', label: 'Edit Element' },
            { id: 'library', label: 'Library' },
            { id: 'media', label: 'Media' },
            { id: 'audit', label: 'Tokens & Audit' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setRightTab(t.id as RightTab)}
              className={`px-1 py-2.5 text-[10px] font-semibold border-b-2 truncate ${
                rightTab === t.id ? 'text-[var(--text-primary)]' : 'border-transparent text-[var(--text-subtle)] hover:text-[var(--text-primary)]'
              }`}
              style={rightTab === t.id ? { borderBottomColor: 'var(--pulsarity-accent)' } : undefined}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto">
          {rightTab === 'place' && (
            <div className="p-4 space-y-4 text-xs">
              {/* Target + Direct Edit Selected */}
              <div className="p-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)] space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-[10px] font-semibold text-[var(--text-subtle)]">Selected DOM Target</div>
                  {selectedNodeId && (
                    <span className="text-[9px] font-mono text-[var(--text-subtle)]">local-context mode</span>
                  )}
                </div>
                {selectedNodeId ? (
                  <>
                    <div className="font-mono text-[11px]">
                      &lt;{selectedTag}&gt; <span style={{ color: 'var(--pulsarity-accent)' }}>{selectedNodeId}</span>
                    </div>
                    <textarea
                      value={directEditPrompt}
                      onChange={(e) => setDirectEditPrompt(e.target.value)}
                      rows={2}
                      aria-label="Direct edit prompt for selected element"
                      placeholder={`Describe edit for <${selectedTag}> (sends only this block + parent tag + Design Tokens)...`}
                      className="w-full px-2 py-1.5 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                    />
                    <button
                      type="button"
                      disabled={directEditing || !directEditPrompt.trim()}
                      onClick={handleDirectEditSelected}
                      className="w-full py-1.5 text-[11px] font-semibold rounded text-white disabled:opacity-50"
                      style={{ backgroundColor: 'var(--pulsarity-accent)' }}
                    >
                      {directEditing ? 'Patching Selected...' : 'Direct Edit Selected'}
                    </button>
                  </>
                ) : (
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Click any element in the live website (or DOM Tree) to target it. Otherwise inserts into page root.
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="text-[10px] text-[var(--text-subtle)]">
                  Element to Insert
                  <select
                    value={elementSourceId}
                    onChange={(e) => setElementSourceId(e.target.value)}
                    className="w-full mt-0.5 px-2 py-1.5 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                  >
                    <option value="__active__">Active: {activeElement.name}</option>
                    {library.map((item) => (
                      <option key={item.id} value={item.id}>Library: {item.name}</option>
                    ))}
                  </select>
                </label>
                <label className="text-[10px] text-[var(--text-subtle)]">
                  Placement Position
                  <select
                    value={insertPos}
                    onChange={(e) => setInsertPos(e.target.value as InsertPos)}
                    className="w-full mt-0.5 px-2 py-1.5 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                  >
                    <option value="inside-start">Inside (Start)</option>
                    <option value="inside-end">Inside (End)</option>
                    <option value="before">Before Selected</option>
                    <option value="after">After Selected</option>
                    <option value="replace">Replace Selected</option>
                  </select>
                </label>
              </div>

              <button
                type="button"
                onClick={handleDirectInsert}
                className="w-full py-2 text-xs font-semibold rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:opacity-90"
              >
                Direct Manual Insert (No AI)
              </button>

              <div className="border-t border-[var(--border-hairline)] pt-4 space-y-3">
                {/* Independent AI #2 Model Slot */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-semibold">AI #2 Site Layout Slot (Independent from AI #1)</span>
                    <button type="button" onClick={() => setApiModelsModalOpen(true)} className="hover:underline" style={{ color: 'var(--pulsarity-accent)' }}>
                      Manage APIs
                    </button>
                  </div>
                  <div className="flex gap-1.5">
                    <select
                      aria-label="AI #2 model"
                      value={slot2.modelId}
                      onChange={(e) => updateAISlotSettings('ai2', { modelId: e.target.value })}
                      className="flex-1 px-2 py-1.5 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                    >
                      {allModels.map((m) => (
                        <option key={m.id} value={m.id}>{m.name} · {m.provider}</option>
                      ))}
                    </select>
                    <select
                      value={slot2.scope}
                      onChange={(e) => updateAISlotSettings('ai2', { scope: e.target.value as 'project' | 'global' })}
                      aria-label="AI #2 model scope"
                      className="px-2 py-1.5 text-[10px] rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                    >
                      <option value="project">This Project</option>
                      <option value="global">All Projects</option>
                    </select>
                  </div>
                </div>

                {/* Element Mutation Guard */}
                <div className="p-2.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-app)] space-y-1.5">
                  <div className="text-[10px] font-semibold">Element Mutation Mode</div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => updateAISlotSettings('ai2', { mutationMode: 'preserve' })}
                      className="py-1.5 px-2 text-[10px] font-semibold rounded border"
                      style={{
                        borderColor: slot2.mutationMode !== 'adapt' ? 'var(--pulsarity-accent)' : 'var(--border-hairline)',
                        backgroundColor: slot2.mutationMode !== 'adapt' ? 'var(--pulsarity-accent-tint)' : 'transparent',
                      }}
                    >
                      Preserve Exact
                    </button>
                    <button
                      type="button"
                      onClick={() => updateAISlotSettings('ai2', { mutationMode: 'adapt' })}
                      className="py-1.5 px-2 text-[10px] font-semibold rounded border"
                      style={{
                        borderColor: slot2.mutationMode === 'adapt' ? 'var(--pulsarity-accent)' : 'var(--border-hairline)',
                        backgroundColor: slot2.mutationMode === 'adapt' ? 'var(--pulsarity-accent-tint)' : 'transparent',
                      }}
                    >
                      Allow AI to Adapt Instance
                    </button>
                  </div>
                  <p className="text-[10px] text-[var(--text-subtle)]">
                    Inserts a deep clone — original saved element in the Component Library remains 100% untouched.
                  </p>
                </div>

                {/* Locked Stack + Protected Auto-Fit Rule */}
                <div className="space-y-1.5 text-[10px]">
                  <label className="p-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-app)] flex items-start gap-2 cursor-not-allowed">
                    <input
                      type="checkbox"
                      checked
                      disabled
                      aria-label="Locked Stack Rule (AI #2 cannot turn off or delete)"
                      className="mt-0.5"
                    />
                    <span className="flex-1">
                      <span className="font-semibold inline-flex items-center gap-1" style={{ color: 'var(--pulsarity-accent)' }}>
                        <Lock className="w-3 h-3 shrink-0" />
                        Locked Stack: {activeProject.framework} · {activeProject.language} · {activeProject.styling}
                      </span>
                      <span className="block text-[var(--text-subtle)] mt-0.5">
                        System rule — cannot be turned off or deleted.
                      </span>
                    </span>
                  </label>
                  <label className="p-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-app)] flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      aria-label="Protected Auto-Fit & Layout Integrity"
                      checked={slot2.autoFitEnabled ?? true}
                      onChange={(e) => updateAISlotSettings('ai2', { autoFitEnabled: e.target.checked })}
                      className="mt-0.5"
                    />
                    <span className="flex-1">
                      <span className="font-semibold inline-flex items-center gap-1">
                        <Shield className="w-3 h-3" style={{ color: 'var(--pulsarity-accent)' }} />
                        Protected Auto-Fit &amp; Layout Integrity
                      </span>
                      <span className="block text-[var(--text-subtle)] mt-0.5">
                        Toggleable ON/OFF, non-deletable rule matching spacing, alignment, contrast, and responsiveness.
                      </span>
                    </span>
                  </label>
                  <label className="flex items-center gap-2 px-1">
                    <input
                      type="checkbox"
                      aria-label="Include code comments (AI #2)"
                      checked={slot2.includeComments}
                      onChange={(e) => updateAISlotSettings('ai2', { includeComments: e.target.checked })}
                    />
                    <span>Include code comments (AI #2)</span>
                  </label>
                </div>

                {/* Custom instructions toggles for AI #2 */}
                <div className="space-y-1">
                  <div className="text-[10px] font-semibold text-[var(--text-muted)]">Custom Instructions (AI #2)</div>
                  {instructions.map((inst) => (
                    <label key={inst.id} className="flex items-center gap-2 px-2 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-app)] text-[10px]">
                      <input
                        type="checkbox"
                        checked={inst.enabledForAI2}
                        onChange={(e) => updateInstruction(inst.id, { enabledForAI2: e.target.checked })}
                      />
                      <span className="truncate">{inst.title}</span>
                    </label>
                  ))}
                </div>

                <textarea
                  value={ai2Prompt}
                  onChange={(e) => setAi2Prompt(e.target.value)}
                  rows={3}
                  placeholder="e.g., place on the right side of the navbar aligned vertically, keep mobile spacing balanced..."
                  className="w-full px-2.5 py-2 text-xs rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                />

                <div className="flex items-center justify-between gap-2">
                  <input
                    ref={attachRef}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      const files = e.target.files;
                      if (!files) return;
                      Array.from(files).slice(0, 3).forEach((file) => {
                        const r = new FileReader();
                        r.onload = () => setAttachments((p) => [...p, { name: file.name, mimeType: file.type, textContent: String(r.result || '') }]);
                        r.readAsText(file);
                      });
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => attachRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
                  >
                    <Paperclip className="w-3 h-3" /> Attach ({attachments.length})
                  </button>
                  <button
                    type="button"
                    disabled={ai2Running}
                    onClick={handleRunAI2}
                    className="px-4 py-1.5 text-xs font-semibold rounded text-white disabled:opacity-50"
                    style={{ backgroundColor: 'var(--pulsarity-accent)' }}
                  >
                    {ai2Running ? 'Generating Patch...' : 'Smart AI #2 Place'}
                  </button>
                </div>

                {/* Before / After Diff Safety Gate */}
                {pendingDiff && (
                  <div className="p-3 rounded-md border bg-[var(--bg-app)] space-y-2.5" style={{ borderColor: 'var(--pulsarity-accent)' }}>
                    <div className="text-[11px] font-semibold">
                      {pendingDiff.mode === 'direct-edit' ? 'Direct Edit Before / After Review' : 'Pending AI #2 Diff Review'}
                    </div>
                    <p className="text-[10px] text-[var(--text-muted)]">{pendingDiff.summary}</p>
                    <div className="grid grid-cols-1 gap-1.5 text-[10px] font-mono">
                      <div className="rounded border border-rose-500/30 bg-rose-500/5 p-2 max-h-28 overflow-auto">
                        <div className="text-[9px] font-sans font-semibold text-rose-400 mb-1">Before</div>
                        <pre className="whitespace-pre-wrap break-all text-[var(--text-muted)]">{pendingDiff.beforeSnippet.slice(0, 1200)}</pre>
                      </div>
                      <div className="rounded border border-emerald-500/30 bg-emerald-500/5 p-2 max-h-28 overflow-auto">
                        <div className="text-[9px] font-sans font-semibold text-emerald-400 mb-1">After</div>
                        <pre className="whitespace-pre-wrap break-all text-[var(--text-primary)]">{pendingDiff.afterSnippet.slice(0, 1200)}</pre>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          updateActivePageHtml(pendingDiff.after, true);
                          setPendingDiff(null);
                          if (pendingDiff.mode === 'direct-edit') setDirectEditPrompt('');
                          notify('Changes accepted', 'Updated live canvas (use Undo/Redo in header to step back).', 'success');
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-semibold rounded text-white"
                        style={{ backgroundColor: 'var(--pulsarity-accent)' }}
                      >
                        <Check className="w-3.5 h-3.5" /> Accept Changes
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPendingDiff(null);
                          notify('Changes rejected & reverted');
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
                      >
                        <X className="w-3.5 h-3.5" /> Revert
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {rightTab === 'edit' && (
            <div className="h-full">
              <ElementInspectorTabs compact />
            </div>
          )}

          {rightTab === 'library' && (
            <div className="p-3 space-y-2">
              {library.map((item) => (
                <div key={item.id} className="p-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)] flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{item.name}</div>
                    <div className="text-[10px] text-[var(--text-subtle)]">{item.category} · {item.scope}</div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveElement(JSON.parse(JSON.stringify(item)));
                        setRightTab('edit');
                      }}
                      className="px-2 py-1 text-[10px] rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setElementSourceId(item.id);
                        setRightTab('place');
                      }}
                      className="px-2 py-1 text-[10px] font-semibold rounded text-white"
                      style={{ backgroundColor: 'var(--pulsarity-accent)' }}
                    >
                      Queue
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {rightTab === 'media' && (
            <div className="p-3">
              <MediaGalleryView
                compact
                onSelectAsset={(asset) => {
                  setActiveElement((prev) => ({
                    ...prev,
                    content: { ...prev.content, mediaUrl: asset.url, mediaAlt: asset.altText },
                  }));
                  notify('Media attached to active element', asset.name, 'success');
                }}
              />
            </div>
          )}

          {rightTab === 'audit' && (
            <div className="p-4 space-y-5 text-xs">
              <div className="space-y-2.5">
                <h3 className="font-semibold">Project Design Tokens</h3>
                {(['primary', 'accent', 'surface', 'text'] as const).map((k) => (
                  <div key={k} className="flex items-center justify-between">
                    <span className="capitalize text-[var(--text-muted)]">{k}</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={activeProject.tokens[k]}
                        onChange={(e) =>
                          updateProject(activeProject.id, (p) => ({
                            ...p,
                            tokens: { ...p.tokens, [k]: e.target.value },
                          }))
                        }
                        className="w-7 h-6 rounded border border-[var(--border-hairline)]"
                      />
                      <span className="font-mono text-[11px]">{activeProject.tokens[k]}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-[var(--border-hairline)] pt-4 space-y-2">
                <h3 className="font-semibold">Automated Quick Audit ({auditIssues.length})</h3>
                {auditIssues.length === 0 ? (
                  <div className="p-3 rounded border border-emerald-600/30 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 text-[11px]">
                    No issues detected on this page.
                  </div>
                ) : (
                  auditIssues.map((issue) => (
                    <button
                      key={issue.id}
                      type="button"
                      onClick={() => {
                        if (issue.nodeId) {
                          setSelectedNodeId(issue.nodeId);
                          setSelectedTag(issue.tag || '');
                          notify('Selected audit node', issue.nodeId);
                        }
                      }}
                      className="w-full text-left p-2.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-app)] hover:border-[var(--pulsarity-accent)]"
                    >
                      <div className="flex items-center gap-1.5 font-semibold text-[11px]">
                        <AlertTriangle
                          className={`w-3.5 h-3.5 shrink-0 ${
                            issue.severity === 'error' ? 'text-rose-400' : issue.severity === 'warning' ? 'text-amber-400' : 'text-[var(--text-subtle)]'
                          }`}
                        />
                        <span>{issue.title}</span>
                      </div>
                      <p className="text-[10px] text-[var(--text-muted)] mt-1">{issue.detail}</p>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
