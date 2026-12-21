import React, { useEffect, useRef, useState } from 'react';
import { Check, Trash2, Upload } from 'lucide-react';
import { DEFAULT_ELEMENT_STYLES, DEFAULT_MOTION } from '../../data/catalog';
import { importService, type ImportScanResult } from '../../services/importService';
import { useApp } from '../../store/AppContext';
import type { Project } from '../../types/pulsarity';

export const ImportProjectView: React.FC = () => {
  const { createProject, saveElementToLibrary, setWorkspaceMode, preferences, notify } = useApp();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [pasteSnippet, setPasteSnippet] = useState('');
  const [scan, setScan] = useState<ImportScanResult | null>(null);
  const [projectName, setProjectName] = useState('Imported Web Project');
  const zipRef = useRef<HTMLInputElement>(null);
  const folderRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (folderRef.current) {
      folderRef.current.setAttribute('webkitdirectory', '');
      folderRef.current.setAttribute('directory', '');
    }
  }, [step]);

  const runScanFromEntries = (entries: Array<{ path: string; content: string }>) => {
    if (entries.length === 0) {
      notify('No supported files detected', 'Try uploading a .zip or pasting HTML/TSX snippets.', 'warning');
      return;
    }
    const result = importService.analyzeFiles(entries);
    setScan(result);
    setStep(2);
    notify('Project scan complete', `Detected ${result.framework} · ${result.styling}`, 'success');
  };

  const handleZipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const entries = await importService.readZipFile(file);
      setProjectName(file.name.replace(/\.zip$/i, ''));
      runScanFromEntries(entries);
    } catch {
      notify('Invalid zip archive', 'Could not read uploaded archive.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleFolderUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    try {
      const entries = await importService.readFileList(e.target.files);
      runScanFromEntries(entries);
    } catch {
      notify('Folder read failed', 'Could not read selected directory files.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleDeleteComponent = (id: string) => {
    if (!scan) return;
    const removed = scan.components.find((c) => c.id === id);
    setScan({ ...scan, components: scan.components.filter((c) => c.id !== id) });
    if (removed) {
      notify('Component removed', `${removed.name} excluded from import.`, 'info');
    }
  };

  const handleConfirmImport = () => {
    if (!scan) return;
    const now = new Date().toISOString();
    const newProjectId = `proj-imp-${Date.now().toString(36)}`;
    const kept = scan.components.filter((c) => c.keep);

    kept.forEach((c) => {
      saveElementToLibrary(
        {
          id: `imp-el-${Date.now()}-${c.id}`,
          name: c.name.trim() || c.originalName,
          catalogType: c.type.toLowerCase(),
          category: c.category,
          tag: 'div',
          stylingOverride: scan.styling,
          styles: { ...DEFAULT_ELEMENT_STYLES },
          content: { text: c.name.trim() || c.originalName },
          motion: { ...DEFAULT_MOTION },
          supportsMedia: false,
          customHtmlOverride: c.htmlSnippet,
          scope: 'project',
          projectId: newProjectId,
          updatedAt: now,
        },
        'project',
        { silent: true }
      );
    });

    const project: Project = {
      id: newProjectId,
      name: projectName.trim() || 'Imported Project',
      description: `Imported and scanned from external codebase (${scan.framework} · ${scan.styling}).`,
      type: 'Website',
      framework: scan.framework,
      language: scan.language,
      styling: scan.styling,
      tags: ['Imported'],
      favorite: false,
      autoSave: true,
      autoSaveInterval: 30,
      saveDestination: 'local',
      breakpoints: [375, 768, 1280, 1440],
      activePageId: 'page-home',
      pages: [
        {
          id: 'page-home',
          name: 'Home',
          route: '/',
          html: scan.homeHtml,
          updatedAt: now,
        },
      ],
      snapshots: [],
      tokens: {
        primary: scan.extractedColors[0] || preferences.accentHex,
        accent: scan.extractedColors[0] || preferences.accentHex,
        surface: '#15191C',
        text: '#F4F6F8',
        fontDisplay: scan.extractedFonts[0] || '"Plus Jakarta Sans", sans-serif',
        fontBody: scan.extractedFonts[0] || '"Plus Jakarta Sans", sans-serif',
        fontMono: '"JetBrains Mono", monospace',
        radiusBase: 6,
        spacingUnit: 4,
      },
      swatches: {
        recent: scan.extractedColors.slice(0, 5),
        favorites: [preferences.accentHex, '#4B6F99', '#B25D49', '#3B7E8C', '#7C5A86'],
      },
      aiSlots: {
        ai1: { modelId: 'gemini-helium', scope: 'project', includeComments: true },
        ai2: { modelId: 'pulsar-balanced', scope: 'project', includeComments: true, autoFitEnabled: true, mutationMode: 'preserve' },
        ai3: { modelId: 'pulsar-ui-designer', scope: 'project', includeComments: true },
      },
      createdAt: now,
      updatedAt: now,
    };

    createProject(project);
    setStep(3);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Import Existing Project</h1>
        <p className="text-xs text-[var(--text-muted)] mt-1">
          Reverse-engineer any `.zip` archive, folder, or code snippet into editable Pulsarity elements and pages.
        </p>
      </div>

      {/* Stepper */}
      <div className="flex flex-wrap items-center gap-6 text-xs border-b border-[var(--border-hairline)] pb-3">
        {['1. Upload & Scan', '2. Review Extracted Components', '3. Confirm Import'].map((label, idx) => (
          <span
            key={label}
            className={step === idx + 1 ? 'font-bold text-[var(--text-primary)]' : 'text-[var(--text-subtle)]'}
          >
            {label}
          </span>
        ))}
      </div>

      {step === 1 && (
        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="rounded-lg border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-center space-y-3">
              <Upload className="w-6 h-6 mx-auto" style={{ color: 'var(--pulsarity-accent)' }} />
              <div className="text-sm font-semibold">Upload .zip Archive</div>
              <p className="text-xs text-[var(--text-muted)]">Reads React, Next.js, Vue, Svelte, Astro, HTML, and CSS files locally.</p>
              <input ref={zipRef} type="file" accept=".zip" className="hidden" onChange={handleZipUpload} aria-label="Upload project zip archive" />
              <button
                type="button"
                onClick={() => zipRef.current?.click()}
                className="px-4 py-2 text-xs font-semibold rounded-md text-white"
                style={{ backgroundColor: 'var(--pulsarity-accent)' }}
              >
                Choose .zip File
              </button>
            </div>

            <div className="rounded-lg border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-center space-y-3">
              <Upload className="w-6 h-6 mx-auto text-[var(--text-muted)]" />
              <div className="text-sm font-semibold">Select Project Folder</div>
              <p className="text-xs text-[var(--text-muted)]">Import source files directly from your workstation directory.</p>
              <input
                ref={folderRef}
                type="file"
                multiple
                className="hidden"
                onChange={handleFolderUpload}
                aria-label="Select project folder"
              />
              <button
                type="button"
                onClick={() => folderRef.current?.click()}
                className="px-4 py-2 text-xs font-semibold rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
              >
                Select Folder
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3">
            <label className="block text-xs font-semibold" htmlFor="import-paste-snippet">Or paste HTML / JSX snippet</label>
            <textarea
              id="import-paste-snippet"
              value={pasteSnippet}
              onChange={(e) => setPasteSnippet(e.target.value)}
              rows={5}
              placeholder="<header>...</header><main><h1>My Imported Site</h1></main>"
              className="w-full px-3 py-2 font-mono text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
            />
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  runScanFromEntries([{ path: 'index.html', content: pasteSnippet || '<header class="px-6 py-4 flex justify-between border-b border-[#262E34]"><span class="font-bold">Sample Site</span></header><section class="p-10 bg-[#0E1113] text-[#F4F6F8]"><h1 class="text-3xl font-bold">Sample Imported App</h1><button class="mt-4 px-4 py-2 rounded bg-[#3F876A] text-white">Get Started</button></section>' }])
                }
                className="px-4 py-2 text-xs font-semibold rounded-md text-white"
                style={{ backgroundColor: 'var(--pulsarity-accent)' }}
              >
                Analyze Snippet
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 2 && scan && (
        <div className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-3 text-xs">
            <div className="p-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
              <div className="text-[var(--text-subtle)]">Detected Stack</div>
              <div className="font-semibold mt-1">{scan.framework} · {scan.language} · {scan.styling}</div>
            </div>
            <div className="p-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
              <div className="text-[var(--text-subtle)]">Routes Found</div>
              <div className="font-mono mt-1">{scan.routes.join(', ')}</div>
            </div>
            <div className="p-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
              <div className="text-[var(--text-subtle)] mb-1">Extracted Colors</div>
              <div className="flex flex-wrap gap-1.5">
                {scan.extractedColors.map((hex) => (
                  <span key={hex} className="w-5 h-5 rounded border border-black/20" style={{ backgroundColor: hex }} title={hex} />
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-x-auto">
            <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold">Extracted Components Review ({scan.components.length})</span>
              <button
                type="button"
                onClick={() => {
                  setScan({ ...scan, components: importService.autoNameComponents(scan.components) });
                  notify('Components auto-named', 'Assigned semantic PascalCase names.', 'success');
                }}
                className="px-3 py-1 text-[11px] font-semibold rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
              >
                Auto-Name All with AI
              </button>
            </div>
            {scan.components.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--text-subtle)]">
                All extracted components removed. The page canvas will still import cleanly.
              </div>
            ) : (
              <table className="w-full text-xs text-left min-w-[520px]">
                <thead className="bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Keep</th>
                    <th className="px-3 py-2 font-semibold">Semantic Name</th>
                    <th className="px-3 py-2 font-semibold">Detected Type</th>
                    <th className="px-3 py-2 font-semibold">Category</th>
                    <th className="px-3 py-2 font-semibold text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {scan.components.map((comp, idx) => (
                    <tr key={comp.id}>
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          aria-label={`Keep ${comp.name}`}
                          checked={comp.keep}
                          onChange={(e) => {
                            const next = [...scan.components];
                            next[idx] = { ...comp, keep: e.target.checked };
                            setScan({ ...scan, components: next });
                          }}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          value={comp.name}
                          aria-label={`Rename ${comp.originalName}`}
                          onChange={(e) => {
                            const next = [...scan.components];
                            next[idx] = { ...comp, name: e.target.value };
                            setScan({ ...scan, components: next });
                          }}
                          className="px-2 py-1 text-xs font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-app)] w-full max-w-[200px]"
                        />
                      </td>
                      <td className="px-3 py-2 text-[var(--text-muted)]">{comp.type}</td>
                      <td className="px-3 py-2 text-[var(--text-subtle)]">{comp.category}</td>
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteComponent(comp.id)}
                          aria-label={`Delete extracted component ${comp.name}`}
                          className="p-1 rounded text-rose-700 dark:text-rose-400 hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              className="px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] w-64"
              aria-label="Imported project name"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold rounded-md text-white"
                style={{ backgroundColor: 'var(--pulsarity-accent)' }}
              >
                <Check className="w-3.5 h-3.5" /> Confirm &amp; Open Project
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center space-y-4">
          <div className="text-sm font-semibold">Import Complete</div>
          <p className="text-xs text-[var(--text-muted)]">
            {projectName} is ready with editable data-node-id inspection.
          </p>
          <div className="flex justify-center gap-2">
            <button
              type="button"
              onClick={() => setWorkspaceMode('studio')}
              className="px-4 py-2 text-xs font-semibold rounded-md text-white"
              style={{ backgroundColor: 'var(--pulsarity-accent)' }}
            >
              Open Element Studio
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceMode('split')}
              className="px-4 py-2 text-xs font-semibold rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
            >
              Open Split Builder
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
