import React, { useState } from 'react';
import { Lock, Plus, Shield, Trash2 } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { canDeleteInstruction } from '../../utils/aiRules';

export const InstructionsLibraryView: React.FC = () => {
  const { instructions, addInstruction, updateInstruction, deleteInstruction, askConfirm, activeProject, projects, updateProject } = useApp();
  const targetProject = activeProject ?? projects[0];
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Architecture');
  const [content, setContent] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    addInstruction(title, content, category);
    setTitle('');
    setContent('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Prompt Instruction Library</h1>
        <p className="text-xs text-[var(--text-muted)] mt-1">
          Reusable rules toggled independently across AI #1 (Element), AI #2 (Split Layout), and AI #3 (Pre-Export).
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3"
      >
        <div className="grid sm:grid-cols-3 gap-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Instruction title (e.g., BEM CSS Naming)"
            className="sm:col-span-2 px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
            required
          />
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category"
            className="px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
          />
        </div>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={2}
          placeholder="Describe the engineering or styling constraint AI agents must follow..."
          className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
          required
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md text-white"
          style={{ backgroundColor: 'var(--pulsarity-accent)' }}
        >
          <Plus className="w-3.5 h-3.5" /> Save Instruction
        </button>
      </form>

      <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <table className="w-full text-xs text-left">
          <thead className="bg-[var(--bg-elevated)] text-[var(--text-muted)] border-b border-[var(--border-hairline)]">
            <tr>
              <th className="px-4 py-2.5 font-semibold">Rule</th>
              <th className="px-3 py-2.5 font-semibold text-center">AI #1</th>
              <th className="px-3 py-2.5 font-semibold text-center">AI #2</th>
              <th className="px-3 py-2.5 font-semibold text-center">AI #3</th>
              <th className="px-4 py-2.5 font-semibold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            <tr className="bg-[var(--bg-app)]/60">
              <td className="px-4 py-3">
                <div className="font-semibold inline-flex items-center gap-1.5" style={{ color: 'var(--pulsarity-accent)' }}>
                  <Lock className="w-3.5 h-3.5" /> Mandatory Locked Stack Rule
                </div>
                <div className="text-[11px] text-[var(--text-muted)] mt-0.5 max-w-xl">
                  Forces AI #1, AI #2, and AI #3 to strictly follow each project&apos;s locked framework, language, and styling engine. Cannot be turned off or deleted.
                </div>
              </td>
              <td className="px-3 py-3 text-center">
                <input type="checkbox" checked disabled aria-label="Locked stack enabled for AI #1" />
              </td>
              <td className="px-3 py-3 text-center">
                <input type="checkbox" checked disabled aria-label="Locked stack enabled for AI #2" />
              </td>
              <td className="px-3 py-3 text-center">
                <input type="checkbox" checked disabled aria-label="Locked stack enabled for AI #3" />
              </td>
              <td className="px-4 py-3 text-right">
                <span className="text-[10px] font-mono text-[var(--text-subtle)]">Locked</span>
              </td>
            </tr>
            {targetProject && (
              <tr className="bg-[var(--bg-app)]/60">
                <td className="px-4 py-3">
                  <div className="font-semibold inline-flex items-center gap-1.5" style={{ color: 'var(--pulsarity-accent)' }}>
                    <Shield className="w-3.5 h-3.5" /> Protected Auto-Fit &amp; Layout Integrity
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] mt-0.5 max-w-xl">
                    Toggleable ON/OFF for AI #2 ({targetProject.name}) — preserves spacing, alignment, contrast, and responsiveness. Cannot be deleted.
                  </div>
                </td>
                <td className="px-3 py-3 text-center text-[var(--text-subtle)]">—</td>
                <td className="px-3 py-3 text-center">
                  <input
                    type="checkbox"
                    aria-label="Toggle Auto-Fit rule for AI #2"
                    checked={targetProject.aiSlots.ai2.autoFitEnabled ?? true}
                    onChange={(e) =>
                      updateProject(targetProject.id, (p) => ({
                        ...p,
                        aiSlots: {
                          ...p.aiSlots,
                          ai2: { ...p.aiSlots.ai2, autoFitEnabled: e.target.checked },
                        },
                      }))
                    }
                  />
                </td>
                <td className="px-3 py-3 text-center text-[var(--text-subtle)]">—</td>
                <td className="px-4 py-3 text-right">
                  <span className="text-[10px] font-mono text-[var(--text-subtle)]">Protected</span>
                </td>
              </tr>
            )}
            {instructions.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-3">
                  <div className="font-semibold">{item.title}</div>
                  <div className="text-[11px] text-[var(--text-muted)] mt-0.5 max-w-xl">{item.content}</div>
                </td>
                <td className="px-3 py-3 text-center">
                  <input
                    type="checkbox"
                    aria-label={`Enable ${item.title} for AI #1`}
                    checked={item.enabledForAI1}
                    onChange={(e) => updateInstruction(item.id, { enabledForAI1: e.target.checked })}
                  />
                </td>
                <td className="px-3 py-3 text-center">
                  <input
                    type="checkbox"
                    aria-label={`Enable ${item.title} for AI #2`}
                    checked={item.enabledForAI2}
                    onChange={(e) => updateInstruction(item.id, { enabledForAI2: e.target.checked })}
                  />
                </td>
                <td className="px-3 py-3 text-center">
                  <input
                    type="checkbox"
                    aria-label={`Enable ${item.title} for AI #3`}
                    checked={item.enabledForAI3}
                    onChange={(e) => updateInstruction(item.id, { enabledForAI3: e.target.checked })}
                  />
                </td>
                <td className="px-4 py-3 text-right">
                  {canDeleteInstruction(item) ? (
                    <button
                      type="button"
                      aria-label={`Delete ${item.title}`}
                      onClick={() =>
                        askConfirm({
                          title: `Delete "${item.title}"?`,
                          description: 'Removes this saved instruction from all AI slots.',
                          confirmLabel: 'Delete',
                          destructive: true,
                          onConfirm: () => deleteInstruction(item.id),
                        })
                      }
                      className="p-1 text-[var(--text-subtle)] hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <span className="text-[10px] font-mono text-[var(--text-subtle)]">Protected</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
