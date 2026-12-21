import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  FolderPlus,
  LayoutGrid,
  Columns,
  Sun,
  Moon,
  Download,
  GitBranch,
  Upload,
  Settings,
  Layers,
  Image as ImageIcon,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';

interface CommandAction {
  id: string;
  label: string;
  group: string;
  icon: React.FC<{ className?: string }>;
  run: () => void;
}

export const CommandPalette: React.FC = () => {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    activeProject,
    projects,
    openProject,
    closeProject,
    setWorkspaceMode,
    setDashboardSection,
    setNewProjectModalOpen,
    setExportModalOpen,
    preferences,
    updatePreferences,
    setFullPreviewOpen,
  } = useApp();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (commandPaletteOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [commandPaletteOpen]);

  const actions = useMemo<CommandAction[]>(() => {
    const list: CommandAction[] = [
      {
        id: 'new-proj',
        label: 'Create New Project',
        group: 'Actions',
        icon: FolderPlus,
        run: () => setNewProjectModalOpen(true),
      },
      {
        id: 'toggle-theme',
        label: `Switch to ${preferences.theme === 'dark' ? 'Light' : 'Dark'} Theme`,
        group: 'Preferences',
        icon: preferences.theme === 'dark' ? Sun : Moon,
        run: () => updatePreferences({ theme: preferences.theme === 'dark' ? 'light' : 'dark' }),
      },
      {
        id: 'go-overview',
        label: 'Go to Dashboard / Projects',
        group: 'Navigation',
        icon: LayoutGrid,
        run: () => {
          closeProject();
          setDashboardSection('overview');
        },
      },
      {
        id: 'go-library',
        label: 'Open Component Library Vault',
        group: 'Navigation',
        icon: Layers,
        run: () => {
          closeProject();
          setDashboardSection('library');
        },
      },
      {
        id: 'go-media',
        label: 'Open Asset & Media Gallery',
        group: 'Navigation',
        icon: ImageIcon,
        run: () => {
          closeProject();
          setDashboardSection('media');
        },
      },
      {
        id: 'go-git',
        label: 'Open Git Repositories',
        group: 'Navigation',
        icon: GitBranch,
        run: () => {
          closeProject();
          setDashboardSection('git');
        },
      },
      {
        id: 'go-import',
        label: 'Import Existing Project',
        group: 'Navigation',
        icon: Upload,
        run: () => {
          closeProject();
          setDashboardSection('import');
        },
      },
      {
        id: 'go-settings',
        label: 'Open Global Settings',
        group: 'Navigation',
        icon: Settings,
        run: () => {
          closeProject();
          setDashboardSection('settings');
        },
      },
    ];

    if (activeProject) {
      list.unshift(
        {
          id: 'mode-studio',
          label: 'Switch to Mode 1: Element Studio',
          group: 'Workspace',
          icon: LayoutGrid,
          run: () => setWorkspaceMode('studio'),
        },
        {
          id: 'mode-split',
          label: 'Switch to Mode 2: Split Builder',
          group: 'Workspace',
          icon: Columns,
          run: () => setWorkspaceMode('split'),
        },
        {
          id: 'open-export',
          label: 'Open Pre-Export Center (AI #3)',
          group: 'Workspace',
          icon: Download,
          run: () => setExportModalOpen(true),
        },
        {
          id: 'open-preview',
          label: 'Preview Full Website',
          group: 'Workspace',
          icon: LayoutGrid,
          run: () => setFullPreviewOpen(true),
        }
      );
    }

    projects.forEach((p) => {
      list.push({
        id: `open-proj-${p.id}`,
        label: `Open Project: ${p.name}`,
        group: 'Projects',
        icon: LayoutGrid,
        run: () => openProject(p.id, 'studio'),
      });
    });

    const q = query.trim().toLowerCase();
    return q ? list.filter((a) => a.label.toLowerCase().includes(q) || a.group.toLowerCase().includes(q)) : list;
  }, [
    activeProject,
    projects,
    preferences.theme,
    query,
    closeProject,
    openProject,
    setDashboardSection,
    setExportModalOpen,
    setFullPreviewOpen,
    setNewProjectModalOpen,
    setWorkspaceMode,
    updatePreferences,
  ]);

  if (!commandPaletteOpen) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => (actions.length ? (i + 1) % actions.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) => (actions.length ? (i - 1 + actions.length) % actions.length : 0));
    } else if (e.key === 'Enter' && actions[selectedIndex]) {
      e.preventDefault();
      actions[selectedIndex].run();
      setCommandPaletteOpen(false);
    } else if (e.key === 'Escape') {
      setCommandPaletteOpen(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] bg-black/60 flex items-start justify-center pt-[14vh] p-4"
      onClick={() => setCommandPaletteOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="w-full max-w-lg rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--border-hairline)]">
          <Search className="w-4 h-4 text-[var(--text-subtle)] shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Search commands, pages, projects..."
            className="w-full bg-transparent text-sm outline-none text-[var(--text-primary)] placeholder:text-[var(--text-subtle)]"
          />
          <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-[var(--border-hairline)] text-[var(--text-subtle)]">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto py-1.5">
          {actions.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-[var(--text-subtle)]">
              No matching commands found.
            </div>
          ) : (
            actions.map((action, idx) => (
              <button
                key={action.id}
                type="button"
                onClick={() => {
                  action.run();
                  setCommandPaletteOpen(false);
                }}
                onMouseEnter={() => setSelectedIndex(idx)}
                className={`w-full flex items-center justify-between gap-3 px-4 py-2 text-left text-xs transition-colors ${
                  idx === selectedIndex ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <action.icon className="w-3.5 h-3.5 shrink-0 opacity-80" />
                  <span className="truncate font-medium">{action.label}</span>
                </span>
                <span className="text-[10px] text-[var(--text-subtle)] shrink-0">{action.group}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
