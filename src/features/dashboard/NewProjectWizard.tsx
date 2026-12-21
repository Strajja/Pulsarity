import React, { useState } from 'react';
import { Lock, X } from 'lucide-react';
import { STARTER_TEMPLATES } from '../../data/catalog';
import { useApp } from '../../store/AppContext';
import type {
  FrameworkType,
  LanguageType,
  Project,
  ProjectType,
  StylingEngine,
} from '../../types/pulsarity';

const PROJECT_TYPES: ProjectType[] = [
  'Website',
  'Web Application',
  'SaaS Dashboard',
  'E-commerce Storefront',
  'Landing Page',
  'Portfolio',
  'Blog / Content Site',
  'Admin Panel',
  'Documentation Site',
  'Web Service / API Dashboard',
  'Mobile-First PWA',
  'Email Template',
];

const FRAMEWORKS: FrameworkType[] = [
  'React',
  'Next.js (App Router)',
  'Vue.js 3',
  'Nuxt',
  'SvelteKit',
  'Angular',
  'Astro',
  'SolidJS',
  'Vanilla HTML5',
];

const LANGUAGES: LanguageType[] = ['TypeScript', 'JavaScript', 'TSX/JSX'];

const STYLINGS: StylingEngine[] = [
  'Tailwind CSS',
  'Bootstrap 5',
  'Pure CSS',
  'CSS Modules',
  'SCSS / Sass',
  'Styled Components',
  'Unstyled Semantic',
];

export const NewProjectWizard: React.FC = () => {
  const { newProjectModalOpen, setNewProjectModalOpen, createProject, preferences, globalAISlotDefaults } = useApp();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<ProjectType>('Web Application');
  const [framework, setFramework] = useState<FrameworkType>('React');
  const [backendHint, setBackendHint] = useState('Node.js / Express');
  const [language, setLanguage] = useState<LanguageType>('TypeScript');
  const [styling, setStyling] = useState<StylingEngine>('Tailwind CSS');
  const [tagsText, setTagsText] = useState('Production, UI');
  const [templateKey, setTemplateKey] = useState<'blank' | 'hero' | 'dashboard' | 'landing'>('hero');
  const [autoSave, setAutoSave] = useState(preferences.defaultAutoSave);
  const [autoSaveInterval, setAutoSaveInterval] = useState(preferences.defaultAutoSaveInterval);
  const [saveDestination, setSaveDestination] = useState<'local' | 'cloud' | 'git'>('local');
  const [error, setError] = useState('');

  if (!newProjectModalOpen) return null;

  const isService = type === 'Web Service / API Dashboard';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Project name is required.');
      return;
    }
    const id = `proj-${Date.now().toString(36)}`;
    const now = new Date().toISOString();
    const project: Project = {
      id,
      name: name.trim(),
      description: description.trim() || `${type} built with ${framework} and ${styling}.`,
      type,
      framework,
      language,
      backendHint: isService ? backendHint : undefined,
      styling,
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      favorite: false,
      autoSave,
      autoSaveInterval,
      saveDestination,
      breakpoints: [375, 768, 1280, 1440],
      activePageId: 'page-home',
      pages: [
        {
          id: 'page-home',
          name: 'Home',
          route: '/',
          html: STARTER_TEMPLATES[templateKey],
          updatedAt: now,
        },
      ],
      snapshots: [],
      tokens: {
        primary: preferences.accentHex,
        accent: preferences.accentHex,
        surface: '#15191C',
        text: '#F4F6F8',
        fontDisplay: '"Plus Jakarta Sans", sans-serif',
        fontBody: '"Plus Jakarta Sans", sans-serif',
        fontMono: '"JetBrains Mono", monospace',
        radiusBase: 6,
        spacingUnit: 4,
      },
      swatches: {
        recent: [preferences.accentHex, '#15191C', '#262E34', '#C7D0D6', '#F4F6F8'],
        favorites: [preferences.accentHex, '#4B6F99', '#B25D49', '#3B7E8C', '#7C5A86'],
      },
      aiSlots: {
        ai1: { modelId: globalAISlotDefaults.ai1ModelId, scope: 'project', includeComments: true },
        ai2: {
          modelId: globalAISlotDefaults.ai2ModelId,
          scope: 'project',
          includeComments: true,
          autoFitEnabled: true,
          mutationMode: 'preserve',
        },
        ai3: { modelId: globalAISlotDefaults.ai3ModelId, scope: 'project', includeComments: true },
      },
      createdAt: now,
      updatedAt: now,
    };

    createProject(project);
    setNewProjectModalOpen(false);
    setName('');
    setDescription('');
    setError('');
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/65 p-4" role="dialog" aria-modal="true">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-hairline)] sticky top-0 bg-[var(--bg-surface)] z-10">
          <div>
            <h2 className="text-base font-semibold">Create New Project</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Stack choices are locked into mandatory AI instructions for this workspace.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setNewProjectModalOpen(false)}
            aria-label="Close wizard"
            className="p-1 text-[var(--text-subtle)] hover:text-[var(--text-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {error && (
            <div className="text-xs px-3 py-2 rounded-md border border-rose-500/40 bg-rose-500/10 text-rose-400">
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">Project name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Meridian Analytics"
                className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Project type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as ProjectType)}
                className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
              >
                {PROJECT_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Description</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short summary of goals and audience"
              className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
            />
          </div>

          <div className="p-3.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)] space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--pulsarity-accent)' }}>
              <Lock className="w-3.5 h-3.5" />
              <span>Locked Stack Settings (enforced on AI #1, AI #2, and AI #3)</span>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">Framework</label>
                <select
                  value={framework}
                  onChange={(e) => setFramework(e.target.value as FrameworkType)}
                  className="w-full px-2.5 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                >
                  {FRAMEWORKS.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">Language</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as LanguageType)}
                  className="w-full px-2.5 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                >
                  {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">Default styling</label>
                <select
                  value={styling}
                  onChange={(e) => setStyling(e.target.value as StylingEngine)}
                  className="w-full px-2.5 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                >
                  {STYLINGS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            {isService && (
              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">
                  Companion backend stack tag
                </label>
                <select
                  value={backendHint}
                  onChange={(e) => setBackendHint(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                >
                  <option>Node.js / Express</option>
                  <option>Spring Boot</option>
                  <option>FastAPI</option>
                  <option>Go Gin</option>
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Starter canvas</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { key: 'blank', label: 'Blank White' },
                { key: 'hero', label: 'Header + Hero + Footer' },
                { key: 'dashboard', label: 'Dashboard Shell' },
                { key: 'landing', label: 'Landing Skeleton' },
              ].map((tpl) => (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() => setTemplateKey(tpl.key as typeof templateKey)}
                  className="p-2.5 rounded-md border text-xs font-medium text-left"
                  style={{
                    borderColor: templateKey === tpl.key ? 'var(--pulsarity-accent)' : 'var(--border-hairline)',
                    backgroundColor: templateKey === tpl.key ? 'var(--pulsarity-accent-tint)' : 'var(--bg-app)',
                  }}
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Tags (comma separated)</label>
              <input
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Auto-save interval</label>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={autoSave}
                  onChange={(e) => setAutoSave(e.target.checked)}
                  aria-label="Enable auto-save"
                />
                <select
                  value={autoSaveInterval}
                  disabled={!autoSave}
                  onChange={(e) => setAutoSaveInterval(Number(e.target.value))}
                  className="flex-1 px-2.5 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)] disabled:opacity-50"
                >
                  <option value={0}>On change</option>
                  <option value={10}>10s</option>
                  <option value={30}>30s</option>
                  <option value={60}>60s</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Save destination</label>
              <select
                value={saveDestination}
                onChange={(e) => setSaveDestination(e.target.value as typeof saveDestination)}
                className="w-full px-2.5 py-2 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-app)]"
              >
                <option value="local">Local Browser Storage</option>
                <option value="cloud">Account Cloud Vault</option>
                <option value="git">Link Git Repo later</option>
              </select>
            </div>
          </div>

          <div className="text-[11px] text-[var(--text-subtle)]">
            Default responsive breakpoints: Mobile 375px · Tablet 768px · Laptop 1280px · Desktop 1440px
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] sticky bottom-0">
          <button
            type="button"
            onClick={() => setNewProjectModalOpen(false)}
            className="px-4 py-2 text-xs font-medium rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 text-xs font-semibold rounded-md text-white"
            style={{ backgroundColor: 'var(--pulsarity-accent)' }}
          >
            Create Project
          </button>
        </div>
      </form>
    </div>
  );
};
