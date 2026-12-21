import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { PulsarityLogo } from '../../components/PulsarityLogo';
import { ACCENT_PRESETS } from '../../data/catalog';
import { useApp } from '../../store/AppContext';
import { contrastRatio } from '../../utils/color';

export const SettingsView: React.FC = () => {
  const { preferences, updatePreferences, user, setUser, resetAllLocalData, askConfirm, notify } = useApp();

  // Detect low contrast if user manually overrides text color against opposite surface
  const bgHex = preferences.theme === 'dark' ? '#0E1113' : '#F5F6F7';
  const fgHex =
    preferences.textColorMode === 'white'
      ? '#F4F6F8'
      : preferences.textColorMode === 'black'
      ? '#0F1214'
      : preferences.theme === 'dark'
      ? '#F4F6F8'
      : '#0F1214';
  const contrast = contrastRatio(fgHex, bgHex);
  const lowContrast = contrast < 4.5;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Settings</h1>
        <p className="text-xs text-[var(--text-muted)] mt-1">
          Configure appearance, dynamic logo accent color, text contrast, auto-save defaults, and account preferences.
        </p>
      </div>

      {/* Appearance & Accent Color */}
      <section className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-5">
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
          <div>
            <h2 className="text-sm font-semibold">Theme &amp; Dynamic Brand Accent</h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Changing the accent color immediately updates buttons, focus outlines, inspect highlights, and the Pulsarity logo mask.
            </p>
          </div>
          <PulsarityLogo size={38} />
        </div>

        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold mb-2">Theme mode</label>
            <div className="inline-flex p-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
              <button
                type="button"
                onClick={() => updatePreferences({ theme: 'dark' })}
                className={`px-4 py-1.5 text-xs font-semibold rounded ${
                  preferences.theme === 'dark' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                }`}
              >
                Dark
              </button>
              <button
                type="button"
                onClick={() => updatePreferences({ theme: 'light' })}
                className={`px-4 py-1.5 text-xs font-semibold rounded ${
                  preferences.theme === 'light' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                }`}
              >
                Light
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-2">UI Text Color Override</label>
            <div className="inline-flex p-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
              {[
                { id: 'auto', label: 'Auto' },
                { id: 'white', label: 'Crisp White' },
                { id: 'black', label: 'Deep Black' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updatePreferences({ textColorMode: opt.id as typeof preferences.textColorMode })}
                  className={`px-3 py-1.5 text-xs font-semibold rounded ${
                    preferences.textColorMode === opt.id ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {lowContrast && (
          <div className="flex items-start gap-2.5 text-xs p-3 rounded-md border border-amber-600/40 dark:border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Low contrast warning ({contrast.toFixed(1)}:1). Selected text color is difficult to read on the active{' '}
              {preferences.theme} surface. Switch back to Auto for accessible contrast.
            </span>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold mb-2">Global Pulsarity Accent Color</label>
          <div className="flex flex-wrap items-center gap-2">
            {ACCENT_PRESETS.map((preset) => {
              const active = preferences.accentHex.toUpperCase() === preset.hex.toUpperCase();
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    updatePreferences({ accentHex: preset.hex });
                    notify('Accent color updated', preset.name);
                  }}
                  className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors"
                  style={{
                    borderColor: active ? preset.hex : 'var(--border-hairline)',
                    backgroundColor: active ? 'var(--bg-elevated)' : 'var(--bg-app)',
                  }}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-sm border border-black/20"
                    style={{ backgroundColor: preset.hex }}
                  />
                  <span>{preset.name}</span>
                </button>
              );
            })}
            <label className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)] cursor-pointer">
              <input
                type="color"
                aria-label="Custom accent color"
                value={preferences.accentHex}
                onChange={(e) => updatePreferences({ accentHex: e.target.value.toUpperCase() })}
                className="w-5 h-5 border-0 bg-transparent p-0"
              />
              <span className="font-mono">{preferences.accentHex}</span>
            </label>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 pt-2 border-t border-[var(--border-hairline)]">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Language</label>
            <select
              value={preferences.language}
              onChange={(e) => updatePreferences({ language: e.target.value as 'en' | 'sr' })}
              className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
            >
              <option value="en">English (Default)</option>
              <option value="sr">Srpski</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">UI Font Scale ({Math.round(preferences.fontScale * 100)}%)</label>
            <input
              type="range"
              min={0.9}
              max={1.15}
              step={0.05}
              value={preferences.fontScale}
              onChange={(e) => updatePreferences({ fontScale: Number(e.target.value) })}
              className="w-full mt-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Default Auto-Save Interval</label>
            <select
              value={preferences.defaultAutoSaveInterval}
              onChange={(e) => updatePreferences({ defaultAutoSaveInterval: Number(e.target.value) })}
              className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
            >
              <option value={10}>Every 10s</option>
              <option value={30}>Every 30s</option>
              <option value={60}>Every 60s</option>
            </select>
          </div>
        </div>
      </section>

      {/* Account & 2FA */}
      {user && (
        <section className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3">
          <h2 className="text-sm font-semibold">Profile &amp; Two-Factor Security</h2>
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-md bg-[var(--bg-app)] border border-[var(--border-hairline)]">
              <div className="text-[var(--text-subtle)]">Signed in as</div>
              <div className="font-semibold mt-0.5">{user.firstName} {user.lastName}</div>
              <div className="text-[var(--text-muted)]">{user.email}</div>
            </div>
            <div className="p-3 rounded-md bg-[var(--bg-app)] border border-[var(--border-hairline)] flex items-center justify-between">
              <div>
                <div className="font-semibold">Authenticator 2FA</div>
                <div className="text-[var(--text-subtle)] mt-0.5">
                  {user.twoFactorEnabled ? 'Enabled for logins' : 'Disabled'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setUser({ ...user, twoFactorEnabled: !user.twoFactorEnabled });
                  notify('2FA setting updated', !user.twoFactorEnabled ? 'Enabled' : 'Disabled');
                }}
                className="px-3 py-1.5 text-xs font-semibold rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
              >
                Toggle
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Shortcuts */}
      <section className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <h2 className="text-sm font-semibold mb-3">Keyboard Shortcuts</h2>
        <div className="grid sm:grid-cols-2 gap-2 text-xs">
          {[
            { k: 'Ctrl / Cmd + K', d: 'Open Command Palette' },
            { k: 'Escape', d: 'Close active overlay / modal' },
            { k: 'Undo / Redo', d: 'Top bar controls (30-step stack)' },
            { k: 'Inspect Toggle', d: 'Click any iframe DOM node in Mode 2' },
          ].map((s) => (
            <div key={s.k} className="flex items-center justify-between px-3 py-2 rounded bg-[var(--bg-app)] border border-[var(--border-hairline)]">
              <span className="text-[var(--text-muted)]">{s.d}</span>
              <kbd className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">{s.k}</kbd>
            </div>
          ))}
        </div>
      </section>

      {/* Data reset */}
      <section className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold">Reset Local Workspace</h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Clears localStorage cache and restores the default Nordik Cloud starter project.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            askConfirm({
              title: 'Reset all local workspace data?',
              description: 'All unsynced local projects, library components, and custom settings will revert to starter defaults.',
              confirmLabel: 'Reset Data',
              destructive: true,
              onConfirm: resetAllLocalData,
            })
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md border border-rose-600/40 dark:border-rose-500/40 text-rose-700 dark:text-rose-400 hover:bg-rose-500/10 shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset Local Data
        </button>
      </section>
    </div>
  );
};
