import React, { useState } from 'react';
import { X, Plus, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
import { aiRouterService } from '../../services/aiRouterService';
import { useApp } from '../../store/AppContext';
import type { AIModelConfig } from '../../types/pulsarity';

const PROVIDERS: AIModelConfig['provider'][] = [
  'OpenAI',
  'Anthropic',
  'Google Gemini',
  'Groq',
  'Mistral',
  'OpenRouter',
  'Ollama/Local',
  'Custom OpenAI-Compatible',
];

export const ManageApiModelsModal: React.FC = () => {
  const {
    apiModelsModalOpen,
    setApiModelsModalOpen,
    customModels,
    addCustomModel,
    deleteCustomModel,
    allModels,
    askConfirm,
  } = useApp();

  const [name, setName] = useState('');
  const [provider, setProvider] = useState<AIModelConfig['provider']>('OpenAI');
  const [modelId, setModelId] = useState('gpt-4o-mini');
  const [baseUrl, setBaseUrl] = useState('https://api.openai.com/v1');
  const [apiKey, setApiKey] = useState('');
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  if (!apiModelsModalOpen) return null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !modelId.trim()) return;
    const ok = addCustomModel({
      name: name.trim(),
      provider,
      modelId: modelId.trim(),
      baseUrl: baseUrl.trim(),
      apiKey: apiKey.trim(),
      speedTag: 'Custom',
    });
    if (ok) {
      setName('');
      setApiKey('');
      setTestResult(null);
    }
  };

  const handleTest = async (model: AIModelConfig) => {
    const res = await aiRouterService.testConnection(model);
    setTestResult(res);
  };

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center bg-black/65 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-hairline)] sticky top-0 bg-[var(--bg-surface)]">
          <div>
            <h2 className="text-base font-semibold">Manage AI Model Pool</h2>
            <p className="text-xs text-[var(--text-muted)]">
              5 built-in models + up to 5 custom API models ({customModels.length}/5 used).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setApiModelsModalOpen(false)}
            aria-label="Close modal"
            className="p-1 text-[var(--text-subtle)] hover:text-[var(--text-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {testResult && (
            <div
              className={`flex items-start gap-2 text-xs px-3 py-2 rounded-md border ${
                testResult.ok
                  ? 'border-emerald-600/40 bg-emerald-600/10 text-emerald-400'
                  : 'border-amber-500/40 bg-amber-500/10 text-amber-400'
              }`}
            >
              {testResult.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
              <span>{testResult.message}</span>
            </div>
          )}

          <div>
            <h3 className="text-xs font-semibold text-[var(--text-muted)] mb-2">Active Model Pool</h3>
            <div className="divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] rounded-md">
              {allModels.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold flex items-center gap-2">
                      <span>{m.name}</span>
                      <span className="text-[10px] font-mono text-[var(--text-subtle)]">{m.provider}</span>
                    </div>
                    <div className="text-[11px] font-mono text-[var(--text-subtle)] truncate">{m.modelId}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleTest(m)}
                      className="px-2.5 py-1 text-[11px] rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:opacity-90"
                    >
                      Test
                    </button>
                    {!m.isBuiltIn && (
                      <button
                        type="button"
                        aria-label={`Remove ${m.name}`}
                        onClick={() =>
                          askConfirm({
                            title: `Remove "${m.name}"?`,
                            description: 'Any AI slot using this model will revert when switched.',
                            confirmLabel: 'Remove',
                            destructive: true,
                            onConfirm: () => deleteCustomModel(m.id),
                          })
                        }
                        className="p-1 text-[var(--text-subtle)] hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleAdd} className="border-t border-[var(--border-hairline)] pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold">Add Custom API Model</h3>
              <span className="text-[11px] text-[var(--text-subtle)] tabular-nums">{customModels.length} / 5 slots</span>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Display name (e.g., Team Claude Sonnet)"
                className="px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                required
              />
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as AIModelConfig['provider'])}
                className="px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
              >
                {PROVIDERS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
              <input
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder="Base URL (e.g., https://api.openai.com/v1)"
                className="px-3 py-2 font-mono text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
              />
              <input
                value={modelId}
                onChange={(e) => setModelId(e.target.value)}
                placeholder="Model ID"
                className="px-3 py-2 font-mono text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
                required
              />
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Masked API Key"
                className="sm:col-span-2 px-3 py-2 font-mono text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
              />
            </div>
            <p className="text-[11px] text-[var(--text-subtle)]">
              Note: Custom API keys are stored locally in this browser preview. Use a server-side proxy in production deployments. Built-in Gemini models always run securely via the server route.
            </p>
            <button
              type="submit"
              disabled={customModels.length >= 5}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md text-white disabled:opacity-50"
              style={{ backgroundColor: 'var(--pulsarity-accent)' }}
            >
              <Plus className="w-3.5 h-3.5" /> Add Custom Model
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
