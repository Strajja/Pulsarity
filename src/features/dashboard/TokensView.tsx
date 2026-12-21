import React from 'react';
import { Download } from 'lucide-react';
import { exportService } from '../../services/exportService';
import { useApp } from '../../store/AppContext';

export const TokensView: React.FC = () => {
  const { projects, updateProject, notify } = useApp();
  const project = projects[0];
  if (!project) return null;

  const setToken = (key: keyof typeof project.tokens, value: string | number) => {
    updateProject(project.id, (p) => ({
      ...p,
      tokens: { ...p.tokens, [key]: value },
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Design Tokens &amp; Brand Kits</h1>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Editing token kit for <span className="font-semibold text-[var(--text-primary)]">{project.name}</span>.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              exportService.downloadTokensJson(project);
              notify('Downloaded tokens.json', undefined, 'success');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
          >
            <Download className="w-3.5 h-3.5" /> tokens.json
          </button>
          <button
            type="button"
            onClick={() => {
              exportService.downloadTokensCss(project);
              notify('Downloaded variables.css', undefined, 'success');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
          >
            <Download className="w-3.5 h-3.5" /> variables.css
          </button>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4">
          <h2 className="text-sm font-semibold">Color Palette Tokens</h2>
          {[
            { key: 'primary' as const, label: 'Primary Color' },
            { key: 'accent' as const, label: 'Accent Color' },
            { key: 'surface' as const, label: 'Surface Background' },
            { key: 'text' as const, label: 'Base Text Color' },
          ].map((row) => (
            <div key={row.key} className="flex items-center justify-between gap-3">
              <span className="text-xs text-[var(--text-muted)]">{row.label}</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label={row.label}
                  value={project.tokens[row.key]}
                  onChange={(e) => setToken(row.key, e.target.value)}
                  className="w-8 h-7 rounded border border-[var(--border-hairline)] bg-transparent"
                />
                <input
                  value={project.tokens[row.key]}
                  onChange={(e) => setToken(row.key, e.target.value)}
                  className="w-24 px-2 py-1 text-xs font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4">
          <h2 className="text-sm font-semibold">Typography &amp; Spacing</h2>
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">Display Font</label>
            <input
              value={project.tokens.fontDisplay}
              onChange={(e) => setToken('fontDisplay', e.target.value)}
              className="w-full px-3 py-1.5 text-xs font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">Monospace Font</label>
            <input
              value={project.tokens.fontMono}
              onChange={(e) => setToken('fontMono', e.target.value)}
              className="w-full px-3 py-1.5 text-xs font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">Base Radius (px)</label>
              <input
                type="number"
                value={project.tokens.radiusBase}
                onChange={(e) => setToken('radiusBase', Number(e.target.value))}
                className="w-full px-3 py-1.5 text-xs font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">Spacing Unit (px)</label>
              <input
                type="number"
                value={project.tokens.spacingUnit}
                onChange={(e) => setToken('spacingUnit', Number(e.target.value))}
                className="w-full px-3 py-1.5 text-xs font-mono rounded border border-[var(--border-hairline)] bg-[var(--bg-app)]"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
