import React, { useState } from 'react';
import { History, Plus, RotateCcw, X } from 'lucide-react';
import { useApp } from '../../store/AppContext';

export const SnapshotsModal: React.FC = () => {
  const { snapshotsModalOpen, setSnapshotsModalOpen, activeProject, createSnapshot, restoreSnapshot } = useApp();
  const [label, setLabel] = useState('');

  if (!snapshotsModalOpen || !activeProject) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    createSnapshot(label);
    setLabel('');
  };

  return (
    <div className="fixed inset-0 z-[88] bg-black/65 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-hairline)]">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <History className="w-4 h-4" style={{ color: 'var(--pulsarity-accent)' }} />
            Project Snapshots
          </div>
          <button type="button" onClick={() => setSnapshotsModalOpen(false)} aria-label="Close snapshots">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-4 border-b border-[var(--border-hairline)] flex gap-2">
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Checkpoint name (e.g., Before pricing edit)"
            className="flex-1 px-3 py-1.5 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md text-white"
            style={{ backgroundColor: 'var(--pulsarity-accent)' }}
          >
            <Plus className="w-3.5 h-3.5" /> Save
          </button>
        </form>

        <div className="max-h-72 overflow-y-auto divide-y divide-[var(--border-hairline)]">
          {activeProject.snapshots.length === 0 ? (
            <div className="p-6 text-center text-xs text-[var(--text-subtle)]">No snapshots saved yet.</div>
          ) : (
            activeProject.snapshots.map((snap) => (
              <div key={snap.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold truncate">{snap.label}</div>
                  <div className="text-[11px] text-[var(--text-subtle)] tabular-nums">
                    {new Date(snap.createdAt).toLocaleString()} · {snap.pages.length} page{snap.pages.length === 1 ? '' : 's'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    restoreSnapshot(snap.id);
                    setSnapshotsModalOpen(false);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)] shrink-0"
                >
                  <RotateCcw className="w-3 h-3" /> Restore
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
