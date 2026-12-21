import React, { useMemo, useState } from 'react';
import { Download, FileText, Lock, X } from 'lucide-react';
import { aiRouterService, buildMandatoryStackInstruction } from '../../services/aiRouterService';
import { buildExportFileTree, exportService, generateImagePlacementGuideText } from '../../services/exportService';
import { useApp } from '../../store/AppContext';

export const ExportPreFlightModal: React.FC = () => {
  const {
    exportModalOpen,
    setExportModalOpen,
    activeProject,
    allModels,
    getAISlotSettings,
    updateAISlotSettings,
    instructions,
    updateInstruction,
    library,
    setApiModelsModalOpen,
    requireNonDemo,
    notify,
  } = useApp();

  const [autoOrganize, setAutoOrganize] = useState(true);
  const [includeImageGuide, setIncludeImageGuide] = useState(true);
  const [insertImageSlotComments, setInsertImageSlotComments] = useState(true);
  const [customTask, setCustomTask] = useState('');
  const [ai3Running, setAi3Running] = useState(false);
  const [ai3Output, setAi3Output] = useState('');

  const slot3 = getAISlotSettings('ai3');
  const includeComments = slot3.includeComments;
  const tree = useMemo(
    () =>
      activeProject
        ? buildExportFileTree(activeProject, {
            autoOrganize,
            includeComments,
            includeImageGuide,
            insertImageSlotComments,
          })
        : [],
    [activeProject, autoOrganize, includeComments, includeImageGuide, insertImageSlotComments]
  );

  if (!exportModalOpen || !activeProject) return null;

  const selectedModel = allModels.find((m) => m.id === slot3.modelId) ?? allModels[0];

  const handleRunAI3 = async () => {
    setAi3Running(true);
    setAi3Output('');
    try {
      const res = await aiRouterService.run({
        model: selectedModel,
        prompt: `Review this project before export and return a concise checklist of improvements & SEO/structure notes.\nProject: ${activeProject.name}\nPages: ${activeProject.pages.map((p) => p.route).join(', ')}\nCustom request: ${customTask || 'Organize folders cleanly, verify SEO metadata, and keep strict stack fidelity.'}`,
        systemInstruction: buildMandatoryStackInstruction(activeProject),
        includeComments,
        customInstructions: instructions.filter((i) => i.enabledForAI3),
      });
      setAi3Output(res.text);
      notify('AI #3 review ready', `Reviewed by ${res.modelName}`, 'success');
    } catch (err: unknown) {
      setAi3Output(`AI #3 Error: ${(err as Error).message}`);
      notify('AI #3 error', (err as Error).message, 'error');
    } finally {
      setAi3Running(false);
    }
  };

  const handleZipExport = async () => {
    if (!requireNonDemo('downloading full framework project exports (.zip)')) return;
    try {
      const count = await exportService.downloadProjectZip(activeProject, {
        autoOrganize,
        includeComments,
        includeImageGuide,
        insertImageSlotComments,
        customTaskNote: customTask,
      });
      notify('Project exported', `Downloaded ${count} files as .zip`, 'success');
    } catch (err: unknown) {
      notify('Export failed', (err as Error).message || 'Could not generate ZIP archive.', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-hairline)] sticky top-0 bg-[var(--bg-surface)] z-10">
          <div>
            <h2 className="text-base font-semibold">Pre-Export Engineer (AI #3) &amp; Export Center</h2>
            <p className="text-xs text-[var(--text-muted)]">
              {activeProject.name} · Locked Stack: {activeProject.framework} · {activeProject.language} · {activeProject.styling}
            </p>
          </div>
          <button type="button" onClick={() => setExportModalOpen(false)} aria-label="Close export modal">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid md:grid-cols-12 gap-5 p-5">
          <div className="md:col-span-7 space-y-4">
            <div className="p-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)] text-xs space-y-1">
              <label className="flex items-start gap-2 cursor-not-allowed">
                <input
                  type="checkbox"
                  checked
                  disabled
                  aria-label="Locked Stack Rule (AI #3 cannot turn off or delete)"
                  className="mt-0.5"
                />
                <span>
                  <span className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--pulsarity-accent)' }}>
                    <Lock className="w-3.5 h-3.5" /> Locked Stack Rule (AI #3 cannot disable or delete)
                  </span>
                  <span className="block text-[11px] text-[var(--text-muted)] mt-0.5">
                    Strictly output {activeProject.framework} using {activeProject.language} and {activeProject.styling}.
                  </span>
                </span>
              </label>
            </div>

            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label className="block text-xs font-semibold mb-1">Independent AI #3 Model Slot</label>
                <div className="flex gap-1.5">
                  <select
                    aria-label="AI #3 model"
                    value={slot3.modelId}
                    onChange={(e) => updateAISlotSettings('ai3', { modelId: e.target.value })}
                    className="flex-1 px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                  >
                    {allModels.map((m) => (
                      <option key={m.id} value={m.id}>{m.name} ({m.provider})</option>
                    ))}
                  </select>
                  <select
                    aria-label="AI #3 model scope"
                    value={slot3.scope}
                    onChange={(e) => updateAISlotSettings('ai3', { scope: e.target.value as 'project' | 'global' })}
                    className="px-2 py-2 text-[11px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                  >
                    <option value="project">This Project</option>
                    <option value="global">All Projects</option>
                  </select>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setApiModelsModalOpen(true)}
                className="px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
              >
                Manage APIs
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Pre-export custom task (optional)</label>
              <textarea
                value={customTask}
                onChange={(e) => setCustomTask(e.target.value)}
                rows={3}
                placeholder="e.g., Add SEO metadata and OpenGraph tags, extract config constants, include Dockerfile & README..."
                className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
              />
            </div>

            <div className="space-y-2 text-xs">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={autoOrganize} onChange={(e) => setAutoOrganize(e.target.checked)} />
                Auto-organize folder structure &amp; clean file names
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  aria-label="Include code comments (AI #3)"
                  checked={includeComments}
                  onChange={(e) => updateAISlotSettings('ai3', { includeComments: e.target.checked })}
                />
                Include code comments in exported codebase (AI #3)
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={includeImageGuide} onChange={(e) => setIncludeImageGuide(e.target.checked)} />
                Generate downloadable Image Placement Guide (.txt)
              </label>
              <label className="flex items-center gap-2 pl-5 text-[var(--text-muted)]">
                <input
                  type="checkbox"
                  checked={insertImageSlotComments}
                  disabled={!includeImageGuide}
                  onChange={(e) => setInsertImageSlotComments(e.target.checked)}
                />
                Insert PULSARITY_IMAGE_SLOT markers inside code
              </label>
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="text-[11px] font-semibold text-[var(--text-muted)]">Custom Instructions (AI #3)</div>
              <div className="grid sm:grid-cols-2 gap-1.5">
                {instructions.map((inst) => (
                  <label key={inst.id} className="flex items-center gap-2 px-2.5 py-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-app)] text-[11px]">
                    <input
                      type="checkbox"
                      checked={inst.enabledForAI3}
                      onChange={(e) => updateInstruction(inst.id, { enabledForAI3: e.target.checked })}
                    />
                    <span className="truncate">{inst.title}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={ai3Running}
                onClick={handleRunAI3}
                className="px-4 py-2 text-xs font-semibold rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
              >
                {ai3Running ? 'Running AI #3 Review...' : 'Run AI #3 Pre-Export Check'}
              </button>
            </div>

            {ai3Output && (
              <pre className="p-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)] text-[11px] font-mono whitespace-pre-wrap max-h-40 overflow-y-auto text-[var(--text-muted)]">
                {ai3Output}
              </pre>
            )}
          </div>

          <div className="md:col-span-5 space-y-4">
            <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)] p-3.5">
              <div className="flex items-center justify-between text-xs font-semibold mb-2">
                <span>File Tree Preview</span>
                <span className="font-mono text-[10px] font-normal text-[var(--text-subtle)]">{tree.length} files</span>
              </div>
              <ul className="font-mono text-[11px] text-[var(--text-muted)] space-y-1 max-h-52 overflow-y-auto">
                {tree.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={handleZipExport}
                className="w-full py-2.5 text-xs font-semibold rounded-md text-white inline-flex items-center justify-center gap-2"
                style={{ backgroundColor: 'var(--pulsarity-accent)' }}
              >
                <Download className="w-4 h-4" /> Download Full Project (.zip)
              </button>
              <button
                type="button"
                onClick={() => {
                  exportService.downloadImageGuide(activeProject);
                  notify('Downloaded guide', 'Image Placement Guide (.txt)', 'success');
                }}
                className="w-full py-2 text-xs font-medium rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] inline-flex items-center justify-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" /> Download Image Guide (.txt)
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    exportService.downloadStandaloneHtml(activeProject);
                    notify('Exported HTML', undefined, 'success');
                  }}
                  className="py-2 text-[11px] font-medium rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                >
                  Standalone .html
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exportService.downloadTokensJson(activeProject);
                    exportService.downloadTokensCss(activeProject);
                    notify('Exported tokens', 'tokens.json & variables.css', 'success');
                  }}
                  className="py-2 text-[11px] font-medium rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                >
                  Design Tokens
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  exportService.downloadLibraryBackup(library);
                  notify('Exported library backup', undefined, 'success');
                }}
                className="w-full py-1.5 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-md"
              >
                Export Component Library (.json)
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(generateImagePlacementGuideText(activeProject));
                  notify('Copied image guide to clipboard');
                }}
                className="w-full py-1 text-[11px] text-[var(--text-subtle)] hover:text-[var(--text-primary)]"
              >
                Copy Guide Summary
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
