import React, { useState } from 'react';
import {
  ArrowLeft,
  Columns,
  Download,
  Eye,
  GitBranch,
  History,
  Layers,
  LayoutGrid,
  Plus,
  Redo2,
  Search,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import { PulsarityLogo } from '../../components/PulsarityLogo';
import { useApp } from '../../store/AppContext';

export const WorkspaceHeader: React.FC = () => {
  const {
    user,
    signOut,
    activeProject,
    closeProject,
    workspaceMode,
    setWorkspaceMode,
    updateProject,
    canUndo,
    canRedo,
    undo,
    redo,
    setSnapshotsModalOpen,
    setFullPreviewOpen,
    setCommandPaletteOpen,
    setExportModalOpen,
    setDashboardSection,
    saveState,
    lastSavedAt,
    notify,
    askConfirm,
  } = useApp();

  const [addingPage, setAddingPage] = useState(false);
  const [newPageName, setNewPageName] = useState('');

  if (!activeProject) return null;

  const handleAddPage = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newPageName.trim();
    if (!clean) return;
    const slug = '/' + clean.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const newPg = {
      id: `pg-${Date.now().toString(36)}`,
      name: clean,
      route: slug,
      html: `<div class="min-h-screen bg-[#0E1113] text-[#F4F6F8] p-10" data-node-id="pg-root-${Date.now()}"><h1 class="text-3xl font-bold mb-3">${clean}</h1><p class="text-sm text-[#C7D0D6]">Edit this page in Mode 2 Split Builder or assemble via AI Page Composer.</p></div>`,
      updatedAt: new Date().toISOString(),
    };
    updateProject(activeProject.id, (p) => ({
      ...p,
      pages: [...p.pages, newPg],
      activePageId: newPg.id,
    }));
    setNewPageName('');
    setAddingPage(false);
    notify('Page created', `${clean} (${slug})`, 'success');
  };

  const handleDeleteActivePage = () => {
    if (activeProject.pages.length <= 1) {
      notify('Cannot delete last page', 'Projects require at least one page.', 'warning');
      return;
    }
    const target = activeProject.pages.find((pg) => pg.id === activeProject.activePageId);
    if (!target) return;
    askConfirm({
      title: `Delete page "${target.name}"?`,
      description: `Removes ${target.route} from this project.`,
      confirmLabel: 'Delete Page',
      destructive: true,
      onConfirm: () => {
        updateProject(activeProject.id, (p) => {
          const remaining = p.pages.filter((pg) => pg.id !== target.id);
          return { ...p, pages: remaining, activePageId: remaining[0].id };
        });
      },
    });
  };

  return (
    <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0 z-30">
      {/* Left: Back, Project, Locked Stack */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={closeProject}
          aria-label="Back to Dashboard"
          className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-md hover:bg-[var(--bg-elevated)] text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <PulsarityLogo size={18} />
        </button>
        <div className="min-w-0">
          <div className="text-xs font-bold truncate max-w-[160px]">{activeProject.name}</div>
          <div className="text-[10px] font-mono text-[var(--text-subtle)] truncate">
            {activeProject.framework.split(' ')[0]} · {activeProject.language} · {activeProject.styling.split(' ')[0]}
          </div>
        </div>
        {user?.isDemo && (
          <button
            type="button"
            onClick={signOut}
            className="hidden sm:inline px-2 py-0.5 text-[10px] font-bold rounded border border-amber-600/40 dark:border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 whitespace-nowrap"
          >
            DEMO
          </button>
        )}
      </div>

      {/* Center: Mode Switcher + Multi-Page Selector */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="inline-flex p-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => setWorkspaceMode('studio')}
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
              workspaceMode === 'studio'
                ? 'text-white'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
            style={workspaceMode === 'studio' ? { backgroundColor: 'var(--pulsarity-accent)' } : undefined}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Element Studio
          </button>
          <button
            type="button"
            onClick={() => setWorkspaceMode('split')}
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
              workspaceMode === 'split'
                ? 'text-white'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
            style={workspaceMode === 'split' ? { backgroundColor: 'var(--pulsarity-accent)' } : undefined}
          >
            <Columns className="w-3.5 h-3.5" />
            Split Builder
          </button>
        </div>

        <div className="flex items-center gap-1 border border-[var(--border-hairline)] rounded-md bg-[var(--bg-app)] px-1.5 py-0.5">
          <select
            value={activeProject.activePageId}
            onChange={(e) => updateProject(activeProject.id, (p) => ({ ...p, activePageId: e.target.value }))}
            aria-label="Active page"
            className="bg-transparent text-[11px] font-mono outline-none py-0.5 max-w-[130px]"
          >
            {activeProject.pages.map((pg) => (
              <option key={pg.id} value={pg.id} className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                {pg.route} ({pg.name})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setAddingPage((v) => !v)}
            aria-label="Add page"
            className="p-1 text-[var(--text-subtle)] hover:text-[var(--text-primary)]"
          >
            <Plus className="w-3 h-3" />
          </button>
          {activeProject.pages.length > 1 && (
            <button
              type="button"
              onClick={handleDeleteActivePage}
              aria-label="Delete current page"
              className="p-1 text-[var(--text-subtle)] hover:text-rose-400"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>

        {addingPage && (
          <form onSubmit={handleAddPage} className="flex items-center gap-1">
            <input
              autoFocus
              value={newPageName}
              onChange={(e) => setNewPageName(e.target.value)}
              placeholder="Page name"
              className="px-2 py-1 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-app)] w-28"
            />
            <button
              type="submit"
              className="px-2 py-1 text-[11px] font-semibold rounded text-white"
              style={{ backgroundColor: 'var(--pulsarity-accent)' }}
            >
              Add
            </button>
          </form>
        )}
      </div>

      {/* Right: Undo/Redo, Snapshots, Preview, Quick Nav, Export */}
      <div className="flex items-center gap-1 shrink-0">
        <span className="hidden xl:inline text-[10px] text-[var(--text-subtle)] mr-1 tabular-nums">
          {saveState === 'saving' ? 'Saving…' : `Saved ${lastSavedAt}`}
        </span>
        <button
          type="button"
          onClick={undo}
          disabled={!canUndo}
          aria-label="Undo"
          className="p-1.5 rounded hover:bg-[var(--bg-elevated)] disabled:opacity-35"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={!canRedo}
          aria-label="Redo"
          className="p-1.5 rounded hover:bg-[var(--bg-elevated)] disabled:opacity-35"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setSnapshotsModalOpen(true)}
          aria-label="Snapshots"
          title="Snapshots"
          className="p-1.5 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          <History className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setFullPreviewOpen(true)}
          aria-label="Preview full website"
          title="Preview Full Website"
          className="p-1.5 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          <Eye className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          aria-label="Command palette"
          title="Ctrl+K"
          className="p-1.5 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          <Search className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => { closeProject(); setDashboardSection('import'); }}
          aria-label="Import project"
          title="Import"
          className="hidden md:inline-flex p-1.5 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          <Upload className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => { closeProject(); setDashboardSection('git'); }}
          aria-label="Git repository"
          title="Git"
          className="hidden md:inline-flex p-1.5 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          <GitBranch className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => { closeProject(); setDashboardSection('library'); }}
          aria-label="Component Library"
          title="Library"
          className="hidden md:inline-flex p-1.5 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          <Layers className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setExportModalOpen(true)}
          className="ml-1 inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold rounded-md text-white whitespace-nowrap"
          style={{ backgroundColor: 'var(--pulsarity-accent)' }}
        >
          <Download className="w-3.5 h-3.5" />
          Pre-Export (AI #3)
        </button>
      </div>
    </header>
  );
};
