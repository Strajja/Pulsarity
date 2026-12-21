import React, { useMemo, useState } from 'react';
import {
  Copy,
  Download,
  ExternalLink,
  GitBranch,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';

type FilterTab = 'all' | 'websites' | 'apps' | 'services' | 'favorites';

export const ProjectsOverview: React.FC = () => {
  const {
    projects,
    openProject,
    setNewProjectModalOpen,
    updateProject,
    duplicateProject,
    deleteProject,
    askConfirm,
    setDashboardSection,
    setExportModalOpen,
    notify,
    saveState,
    lastSavedAt,
  } = useApp();

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filter, setFilter] = useState<FilterTab>('all');
  const [sortBy, setSortBy] = useState<'updated' | 'name'>('updated');
  const [search, setSearch] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...projects]
      .filter((p) => {
        if (filter === 'favorites' && !p.favorite) return false;
        if (filter === 'websites' && !['Website', 'Landing Page', 'Portfolio', 'Blog / Content Site', 'Documentation Site'].includes(p.type)) {
          return false;
        }
        if (filter === 'apps' && !['Web Application', 'SaaS Dashboard', 'E-commerce Storefront', 'Admin Panel', 'Mobile-First PWA'].includes(p.type)) {
          return false;
        }
        if (filter === 'services' && p.type !== 'Web Service / API Dashboard') return false;
        if (q && !p.name.toLowerCase().includes(q) && !p.framework.toLowerCase().includes(q) && !p.description.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) =>
        sortBy === 'name'
          ? a.name.localeCompare(b.name)
          : new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
  }, [projects, filter, search, sortBy]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Projects</h1>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {projects.length} workspace{projects.length === 1 ? '' : 's'} · Auto-save {saveState === 'saving' ? 'syncing…' : `saved at ${lastSavedAt}`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNewProjectModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md text-white whitespace-nowrap shrink-0"
          style={{ backgroundColor: 'var(--pulsarity-accent)' }}
        >
          <Plus className="w-3.5 h-3.5" />
          Create New Project
        </button>
      </div>

      {/* Controls bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border-hairline)]">
        <div className="flex items-center gap-1 p-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-hairline)] overflow-x-auto">
          {[
            { id: 'all', label: 'All' },
            { id: 'websites', label: 'Websites' },
            { id: 'apps', label: 'Apps' },
            { id: 'services', label: 'Services' },
            { id: 'favorites', label: 'Favorites' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as FilterTab)}
              className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter projects..."
              aria-label="Filter projects"
              className="pl-8 pr-3 py-1.5 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] w-48"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'updated' | 'name')}
            aria-label="Sort projects"
            className="px-2.5 py-1.5 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
          >
            <option value="updated">Recent</option>
            <option value="name">Name A–Z</option>
          </select>
          <div className="inline-flex border border-[var(--border-hairline)] rounded-md overflow-hidden">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`p-1.5 ${viewMode === 'grid' ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-subtle)]'}`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`p-1.5 ${viewMode === 'list' ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-subtle)]'}`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center">
          <h2 className="text-sm font-semibold">No projects match your filter</h2>
          <p className="text-xs text-[var(--text-muted)] mt-1">Adjust search terms or create a new project workspace.</p>
          <button
            type="button"
            onClick={() => setNewProjectModalOpen(true)}
            className="mt-4 px-4 py-2 text-xs font-semibold rounded-md text-white"
            style={{ backgroundColor: 'var(--pulsarity-accent)' }}
          >
            Create Project
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((project) => (
            <div
              key={project.id}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-4 hover:border-[var(--text-subtle)] transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] text-[var(--text-subtle)] mb-1">
                      {project.type} · {project.pages.length} page{project.pages.length === 1 ? '' : 's'}
                    </div>
                    {renamingId === project.id ? (
                      <input
                        autoFocus
                        value={renameVal}
                        onChange={(e) => setRenameVal(e.target.value)}
                        onBlur={() => {
                          if (renameVal.trim()) {
                            updateProject(project.id, (p) => ({ ...p, name: renameVal.trim() }));
                            notify('Project renamed', renameVal.trim());
                          }
                          setRenamingId(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                        }}
                        className="px-2 py-0.5 text-sm font-semibold rounded border border-[var(--pulsarity-accent)] bg-[var(--bg-app)] w-full"
                      />
                    ) : (
                      <h2 className="text-sm font-semibold truncate">{project.name}</h2>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => updateProject(project.id, (p) => ({ ...p, favorite: !p.favorite }))}
                    aria-label={project.favorite ? `Unfavorite ${project.name}` : `Favorite ${project.name}`}
                    className="p-1 text-[var(--text-subtle)] hover:text-amber-400"
                  >
                    <Star className={`w-4 h-4 ${project.favorite ? 'fill-amber-400 text-amber-400' : ''}`} />
                  </button>
                </div>

                <p className="text-xs text-[var(--text-muted)] mt-2 line-clamp-2 leading-relaxed">
                  {project.description}
                </p>

                <div className="text-[11px] font-mono text-[var(--text-subtle)] mt-3">
                  {project.framework} · {project.language} · {project.styling}
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openProject(project.id, 'studio')}
                    className="px-3 py-1.5 text-xs font-semibold rounded-md text-white whitespace-nowrap"
                    style={{ backgroundColor: 'var(--pulsarity-accent)' }}
                  >
                    Element Studio
                  </button>
                  <button
                    type="button"
                    onClick={() => openProject(project.id, 'split')}
                    className="px-3 py-1.5 text-xs font-medium rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] whitespace-nowrap"
                  >
                    Split Builder
                  </button>
                </div>

                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    aria-label={`Rename ${project.name}`}
                    onClick={() => {
                      setRenamingId(project.id);
                      setRenameVal(project.name);
                    }}
                    className="p-1.5 text-[var(--text-subtle)] hover:text-[var(--text-primary)]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Duplicate ${project.name}`}
                    onClick={() => duplicateProject(project.id)}
                    className="p-1.5 text-[var(--text-subtle)] hover:text-[var(--text-primary)]"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Export ${project.name}`}
                    onClick={() => {
                      openProject(project.id, 'split');
                      setExportModalOpen(true);
                    }}
                    className="p-1.5 text-[var(--text-subtle)] hover:text-[var(--text-primary)]"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Git sync ${project.name}`}
                    onClick={() => setDashboardSection('git')}
                    className="p-1.5 text-[var(--text-subtle)] hover:text-[var(--text-primary)]"
                  >
                    <GitBranch className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${project.name}`}
                    onClick={() =>
                      askConfirm({
                        title: `Delete "${project.name}"?`,
                        description: 'This removes the project and all its pages from local workspace storage.',
                        confirmLabel: 'Delete Project',
                        destructive: true,
                        onConfirm: () => deleteProject(project.id),
                      })
                    }
                    className="p-1.5 text-[var(--text-subtle)] hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <table className="w-full text-xs text-left">
            <thead className="bg-[var(--bg-elevated)] text-[var(--text-muted)] border-b border-[var(--border-hairline)]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Project</th>
                <th className="px-4 py-2.5 font-semibold">Type</th>
                <th className="px-4 py-2.5 font-semibold">Stack</th>
                <th className="px-4 py-2.5 font-semibold">Updated</th>
                <th className="px-4 py-2.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {filtered.map((project) => (
                <tr key={project.id} className="hover:bg-[var(--bg-elevated)]/60">
                  <td className="px-4 py-2.5 font-semibold">{project.name}</td>
                  <td className="px-4 py-2.5 text-[var(--text-muted)]">{project.type}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-[var(--text-muted)]">
                    {project.framework} · {project.language} · {project.styling}
                  </td>
                  <td className="px-4 py-2.5 tabular-nums text-[var(--text-subtle)]">
                    {new Date(project.updatedAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() => openProject(project.id, 'studio')}
                      className="inline-flex items-center gap-1 font-semibold hover:underline"
                      style={{ color: 'var(--pulsarity-accent)' }}
                    >
                      Open <ExternalLink className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateProject(project.id)}
                      className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        askConfirm({
                          title: `Delete "${project.name}"?`,
                          description: 'This cannot be undone.',
                          confirmLabel: 'Delete',
                          destructive: true,
                          onConfirm: () => deleteProject(project.id),
                        })
                      }
                      className="text-rose-400 hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
