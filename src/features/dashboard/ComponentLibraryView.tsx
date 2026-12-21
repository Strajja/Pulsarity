import React, { useState } from 'react';
import { Copy, Download, Pencil, Search, Trash2 } from 'lucide-react';
import { exportService } from '../../services/exportService';
import { useApp } from '../../store/AppContext';
import { computeReactStyle } from '../../utils/elementCodeGen';

export const ComponentLibraryView: React.FC = () => {
  const {
    library,
    deleteLibraryElement,
    duplicateLibraryElement,
    setActiveElement,
    projects,
    openProject,
    askConfirm,
    notify,
  } = useApp();

  const [search, setSearch] = useState('');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'global' | 'project'>('all');

  const filtered = library.filter((el) => {
    if (scopeFilter !== 'all' && el.scope !== scopeFilter) return false;
    const q = search.trim().toLowerCase();
    if (q && !el.name.toLowerCase().includes(q) && !el.category.toLowerCase().includes(q)) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Component Library</h1>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {library.length} reusable element{library.length === 1 ? '' : 's'} across global and project vaults.
          </p>
        </div>
        <button
          type="button"
          onClick={() => exportService.downloadLibraryBackup(library)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)]"
        >
          <Download className="w-3.5 h-3.5" /> Export Backup (.json)
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border-hairline)]">
        <div className="inline-flex p-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
          {(['all', 'global', 'project'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setScopeFilter(s)}
              className={`px-3 py-1 text-xs font-medium rounded capitalize ${
                scopeFilter === s ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search library..."
            className="pl-8 pr-3 py-1.5 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] w-52"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--border-hairline)] p-12 text-center text-xs text-[var(--text-muted)]">
          No saved components match your filter. Save an element inside Element Studio to add it here.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((el) => (
            <div
              key={el.id}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden flex flex-col"
            >
              <div className="h-28 checkerboard-bg flex items-center justify-center p-4 overflow-hidden border-b border-[var(--border-hairline)]">
                <div
                  className="max-w-full truncate pointer-events-none"
                  style={{
                    ...computeReactStyle(el.styles, { ...el.motion, category: 'none', preset: 'none' }),
                    width: el.styles.width === '100%' ? '90%' : 'auto',
                    maxHeight: '80px',
                    fontSize: `${Math.min(el.styles.fontSize, 13)}px`,
                    padding: '6px 12px',
                  }}
                >
                  {el.content.text || el.name}
                </div>
              </div>
              <div className="p-4 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">{el.name}</div>
                  <div className="text-[11px] text-[var(--text-subtle)]">
                    {el.category} · {el.scope}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`Edit ${el.name} in Studio`}
                    onClick={() => {
                      setActiveElement(JSON.parse(JSON.stringify(el)));
                      if (projects[0]) openProject(projects[0].id, 'studio');
                      notify('Loaded into Element Studio', el.name);
                    }}
                    className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Duplicate ${el.name}`}
                    onClick={() => duplicateLibraryElement(el.id)}
                    className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${el.name}`}
                    onClick={() =>
                      askConfirm({
                        title: `Delete "${el.name}"?`,
                        description: 'Removes this component from your saved library vault.',
                        confirmLabel: 'Delete',
                        destructive: true,
                        onConfirm: () => deleteLibraryElement(el.id),
                      })
                    }
                    className="p-1.5 text-[var(--text-muted)] hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
