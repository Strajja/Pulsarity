import React, { useState } from 'react';
import {
  Bell,
  Bot,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileCode2,
  GitBranch,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  LogOut,
  Menu,
  Moon,
  Palette,
  Search,
  Settings,
  Sun,
  Upload,
} from 'lucide-react';
import { PulsarityLogo } from '../../components/PulsarityLogo';
import { ACCENT_PRESETS } from '../../data/catalog';
import { useApp } from '../../store/AppContext';
import type { DashboardSection } from '../../types/pulsarity';
import { t } from '../../utils/i18n';
import { ProjectsOverview } from './ProjectsOverview';
import { ComponentLibraryView } from './ComponentLibraryView';
import { InstructionsLibraryView } from './InstructionsLibraryView';
import { TokensView } from './TokensView';
import { BillingView } from './BillingView';
import { SettingsView } from './SettingsView';
import { MediaGalleryView } from '../media/MediaGalleryView';
import { GitWorkspaceView } from '../git/GitWorkspaceView';
import { ImportProjectView } from '../importer/ImportProjectView';

const NAV_ITEMS: Array<{ id: DashboardSection; key: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'overview', key: 'overview', icon: LayoutGrid },
  { id: 'library', key: 'library', icon: Layers },
  { id: 'media', key: 'media', icon: ImageIcon },
  { id: 'models', key: 'models', icon: Bot },
  { id: 'instructions', key: 'instructions', icon: FileCode2 },
  { id: 'git', key: 'git', icon: GitBranch },
  { id: 'import', key: 'import', icon: Upload },
  { id: 'tokens', key: 'tokens', icon: Palette },
  { id: 'billing', key: 'billing', icon: CreditCard },
  { id: 'settings', key: 'settings', icon: Settings },
];

export const DashboardShell: React.FC = () => {
  const {
    user,
    signOut,
    dashboardSection,
    setDashboardSection,
    preferences,
    updatePreferences,
    setCommandPaletteOpen,
    notifications,
    markAllNotificationsRead,
    setApiModelsModalOpen,
    allModels,
    customModels,
    notify,
  } = useApp();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [accentPopover, setAccentPopover] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const renderSection = () => {
    switch (dashboardSection) {
      case 'overview':
        return <ProjectsOverview />;
      case 'library':
        return <ComponentLibraryView />;
      case 'media':
        return <MediaGalleryView />;
      case 'models':
        return (
          <div className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-xl font-bold tracking-tight">AI Models &amp; API Keys</h1>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Global model pool powering independent AI #1, AI #2, and AI #3 slots ({customModels.length}/5 custom API slots used).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApiModelsModalOpen(true)}
                className="px-4 py-2 text-xs font-semibold rounded-md text-white"
                style={{ backgroundColor: 'var(--pulsarity-accent)' }}
              >
                Manage API Models
              </button>
            </div>
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {allModels.map((m) => (
                <div
                  key={m.id}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-semibold">{m.name}</div>
                    <span className="text-[11px] font-mono text-[var(--text-subtle)]">{m.speedTag || (m.isBuiltIn ? 'Built-in' : 'Custom')}</span>
                  </div>
                  <div className="text-[11px] font-mono text-[var(--text-subtle)] mt-1">{m.provider} · {m.modelId}</div>
                  {m.description && <p className="text-xs text-[var(--text-muted)] mt-2">{m.description}</p>}
                </div>
              ))}
            </div>
          </div>
        );
      case 'instructions':
        return <InstructionsLibraryView />;
      case 'git':
        return <GitWorkspaceView />;
      case 'import':
        return <ImportProjectView />;
      case 'tokens':
        return <TokensView />;
      case 'billing':
        return <BillingView />;
      case 'settings':
        return <SettingsView />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Top Navbar */}
      <header className="h-14 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 flex items-center justify-between gap-4 shrink-0 sticky top-0 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileNavOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-1.5 rounded hover:bg-[var(--bg-elevated)]"
          >
            <Menu className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDashboardSection('overview')}
            className="flex items-center gap-2 shrink-0"
          >
            <PulsarityLogo size={26} showWordmark wordmarkClassName="text-sm font-bold tracking-tight" />
          </button>
          <span className="hidden sm:inline text-[var(--border-hairline)]">/</span>
          <span className="hidden sm:inline text-xs text-[var(--text-muted)] truncate">
            {t(dashboardSection, preferences.language)}
          </span>
          {user?.isDemo && (
            <button
              type="button"
              onClick={signOut}
              className="ml-1 px-2 sm:px-2.5 py-1 text-[10px] font-bold tracking-wide rounded border border-amber-600/40 dark:border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 whitespace-nowrap shrink-0"
            >
              DEMO<span className="hidden sm:inline"> MODE · Upgrade</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)] text-[var(--text-muted)] hover:text-[var(--text-primary)] whitespace-nowrap"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Search</span>
            <kbd className="font-mono text-[10px] px-1 rounded bg-[var(--bg-elevated)]">Ctrl+K</kbd>
          </button>

          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => {
                setAccentPopover((v) => !v);
                setNotifOpen(false);
                setAccountOpen(false);
              }}
              aria-label="Quick accent color"
              className="p-2 rounded-md hover:bg-[var(--bg-elevated)]"
            >
              <span
                className="block w-3.5 h-3.5 rounded-full border border-black/20"
                style={{ backgroundColor: 'var(--pulsarity-accent)' }}
              />
            </button>
            {accentPopover && (
              <div className="absolute right-0 top-11 z-40 w-48 p-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-xl">
                <div className="text-[11px] font-semibold mb-2 text-[var(--text-muted)]">Accent Color</div>
                <div className="grid grid-cols-4 gap-2">
                  {ACCENT_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      title={p.name}
                      aria-label={`Set accent to ${p.name}`}
                      onClick={() => {
                        updatePreferences({ accentHex: p.hex });
                        setAccentPopover(false);
                        notify('Accent updated', p.name);
                      }}
                      className="h-7 rounded border border-black/20"
                      style={{ backgroundColor: p.hex }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => updatePreferences({ theme: preferences.theme === 'dark' ? 'light' : 'dark' })}
            aria-label={`Switch to ${preferences.theme === 'dark' ? 'light' : 'dark'} theme`}
            className="p-2 rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            {preferences.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((v) => !v);
                setAccentPopover(false);
                setAccountOpen(false);
              }}
              aria-label="Notifications"
              className="p-2 rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] relative"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span
                  className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
                  style={{ backgroundColor: 'var(--pulsarity-accent)' }}
                />
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-0 top-11 z-40 w-72 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-xl overflow-hidden">
                <div className="flex items-center justify-between px-3 py-2 border-b border-[var(--border-hairline)] text-xs">
                  <span className="font-semibold">Notifications</span>
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-[11px] hover:underline"
                    style={{ color: 'var(--pulsarity-accent)' }}
                  >
                    Mark all read
                  </button>
                </div>
                <div className="divide-y divide-[var(--border-hairline)] max-h-60 overflow-y-auto">
                  {notifications.map((n) => (
                    <div key={n.id} className="px-3 py-2.5 text-xs">
                      <div className={n.read ? 'text-[var(--text-muted)]' : 'font-medium'}>{n.title}</div>
                      <div className="text-[10px] text-[var(--text-subtle)] mt-0.5">{n.time}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setAccountOpen((v) => !v);
                setNotifOpen(false);
                setAccentPopover(false);
              }}
              aria-label="Account menu"
              className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
              style={{ backgroundColor: 'var(--pulsarity-accent)' }}
            >
              {(user?.firstName?.[0] || 'U').toUpperCase()}
            </button>
            {accountOpen && (
              <div className="absolute right-0 top-11 z-40 w-56 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-xl py-1 text-xs">
                <div className="px-3 py-2 border-b border-[var(--border-hairline)]">
                  <div className="font-semibold">{user?.firstName} {user?.lastName}</div>
                  <div className="text-[11px] text-[var(--text-subtle)] truncate">{user?.email}</div>
                </div>
                <button
                  type="button"
                  onClick={() => { setDashboardSection('settings'); setAccountOpen(false); }}
                  className="w-full text-left px-3 py-2 hover:bg-[var(--bg-elevated)]"
                >
                  Profile &amp; 2FA Settings
                </button>
                <button
                  type="button"
                  onClick={() => { setDashboardSection('billing'); setAccountOpen(false); }}
                  className="w-full text-left px-3 py-2 hover:bg-[var(--bg-elevated)]"
                >
                  Billing &amp; Subscription
                </button>
                <button
                  type="button"
                  onClick={() => { setAccountOpen(false); signOut(); }}
                  className="w-full text-left px-3 py-2 text-rose-400 hover:bg-[var(--bg-elevated)] border-t border-[var(--border-hairline)]"
                >
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main layout */}
      <div className="flex-1 flex min-h-0 relative">
        {/* Sidebar */}
        <aside
          className={`${
            mobileNavOpen ? 'fixed inset-y-14 left-0 z-30 flex' : 'hidden lg:flex'
          } flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] shrink-0 transition-[width] duration-150 ${
            collapsed ? 'w-16' : 'w-60'
          }`}
        >
          <nav className="flex-1 overflow-y-auto p-2.5 space-y-0.5" aria-label="Dashboard navigation">
            {NAV_ITEMS.map((item) => {
              const active = dashboardSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setDashboardSection(item.id);
                    setMobileNavOpen(false);
                  }}
                  title={collapsed ? t(item.key, preferences.language) : undefined}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    active ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                  }`}
                  style={active ? { backgroundColor: 'var(--pulsarity-accent-tint)', color: 'var(--pulsarity-accent)' } : undefined}
                >
                  <item.icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{t(item.key, preferences.language)}</span>}
                </button>
              );
            })}
          </nav>

          <div className="p-2.5 border-t border-[var(--border-hairline)] space-y-1">
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:flex w-full items-center justify-center gap-2 px-2 py-1.5 rounded-md text-xs text-[var(--text-subtle)] hover:bg-[var(--bg-elevated)]"
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <><ChevronLeft className="w-4 h-4" /><span>Collapse</span></>}
            </button>
            <button
              type="button"
              onClick={signOut}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-rose-400"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              {!collapsed && <span>{t('logout', preferences.language)}</span>}
            </button>
          </div>
        </aside>

        {/* Main view */}
        <main className="flex-1 min-w-0 p-6 lg:p-8 overflow-y-auto">
          {renderSection()}
        </main>
      </div>

      {/* Footer */}
      <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[var(--text-subtle)] shrink-0">
        <div className="flex items-center gap-3">
          <PulsarityLogo size={16} />
          <span>Pulsarity v1.0</span>
          <span>·</span>
          <span>Visual Design IDE</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => setDashboardSection('settings')} className="hover:text-[var(--text-primary)]">Docs</button>
          <button type="button" onClick={() => setApiModelsModalOpen(true)} className="hover:text-[var(--text-primary)]">API Guide</button>
          <button type="button" onClick={() => notify('Terms of Service', 'Standard SaaS terms apply in preview mode.')} className="hover:text-[var(--text-primary)]">Terms</button>
          <button type="button" onClick={() => notify('Privacy Policy', 'Workspace data stays in your browser localStorage in preview mode.')} className="hover:text-[var(--text-primary)]">Privacy</button>
          <button type="button" onClick={() => notify('Support', 'Reach support@pulsarity.app for workspace assistance.')} className="hover:text-[var(--text-primary)]">Support</button>
          <button type="button" onClick={() => notify('Cookie Preferences', 'Only functional local storage is used.')} className="hover:text-[var(--text-primary)]">Cookies</button>
          <span>© 2026 Pulsarity</span>
        </div>
      </footer>
    </div>
  );
};
