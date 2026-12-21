import React, { useState } from 'react';
import { Monitor, RotateCcw, Smartphone, Tablet, X } from 'lucide-react';
import { buildStandaloneHtml } from '../../services/exportService';
import { useApp } from '../../store/AppContext';
import { sanitizeHtml } from '../../utils/sanitize';

export const FullPreviewModal: React.FC = () => {
  const { fullPreviewOpen, setFullPreviewOpen, activeProject } = useApp();
  const [width, setWidth] = useState(1280);
  const [rotated, setRotated] = useState(false);

  if (!fullPreviewOpen || !activeProject) return null;

  const activePage = activeProject.pages.find((p) => p.id === activeProject.activePageId) ?? activeProject.pages[0];
  const srcDoc = buildStandaloneHtml(activeProject, sanitizeHtml(activePage?.html || ''));
  const displayWidth = rotated ? Math.min(width, 640) : width;

  return (
    <div className="fixed inset-0 z-[92] bg-black/80 flex flex-col" role="dialog" aria-modal="true">
      <div className="h-12 px-4 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex items-center justify-between gap-3">
        <div className="text-xs font-semibold">
          Full Website Preview · {activeProject.name} ({activePage?.route})
        </div>
        <div className="flex items-center gap-1.5">
          {[
            { w: 375, label: 'Mobile', icon: Smartphone },
            { w: 768, label: 'Tablet', icon: Tablet },
            { w: 1280, label: 'Laptop', icon: Monitor },
            { w: 1440, label: 'Desktop', icon: Monitor },
          ].map((preset) => (
            <button
              key={preset.w}
              type="button"
              onClick={() => {
                setWidth(preset.w);
                setRotated(false);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] rounded border border-[var(--border-hairline)]"
              style={width === preset.w ? { backgroundColor: 'var(--pulsarity-accent-tint)', borderColor: 'var(--pulsarity-accent)' } : undefined}
            >
              <preset.icon className="w-3 h-3" /> {preset.w}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setRotated((v) => !v)}
            aria-label="Rotate orientation"
            className="p-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => setFullPreviewOpen(false)}
          aria-label="Close preview"
          className="p-1.5 rounded hover:bg-[var(--bg-elevated)]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="flex-1 overflow-auto p-6 flex justify-center bg-[#090B0D]">
        <iframe
          title="Full website preview"
          sandbox="allow-scripts"
          srcDoc={srcDoc}
          className="bg-[#0E1113] rounded-md border border-[var(--border-hairline)] shadow-2xl transition-all h-full min-h-[620px]"
          style={{ width: `${displayWidth}px`, maxWidth: '100%' }}
        />
      </div>
    </div>
  );
};
