import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { BUILT_IN_AI_MODELS, ELEMENT_CATALOG, createElementFromCatalog } from '../data/catalog';
import { authService } from '../services/authService';
import { projectStore, type PersistedWorkspaceState } from '../services/projectStore';
import type {
  AIModelConfig,
  AISlotId,
  AISlotSettings,
  CustomInstruction,
  DashboardSection,
  MediaAsset,
  NotificationItem,
  Project,
  StudioElement,
  ToastMessage,
  UserPreferences,
  UserProfile,
  WorkspaceMode,
} from '../types/pulsarity';
import {
  applyAISlotUpdate,
  canDeleteInstruction,
  pushRecentColor,
  updateFavoriteColor,
} from '../utils/aiRules';
import { applyGlobalAccentCssVars, normalizeHex } from '../utils/color';
import { ensureDataNodeIds } from '../utils/sanitize';

export interface ConfirmState {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
}

interface AppContextValue {
  // Auth & Navigation
  user: UserProfile | null;
  setUser: (user: UserProfile | null) => void;
  signOut: () => void;
  dashboardSection: DashboardSection;
  setDashboardSection: (s: DashboardSection) => void;
  activeProjectId: string | null;
  activeProject: Project | null;
  openProject: (id: string, mode?: WorkspaceMode) => void;
  closeProject: () => void;
  workspaceMode: WorkspaceMode;
  setWorkspaceMode: (m: WorkspaceMode) => void;

  // Data
  projects: Project[];
  createProject: (project: Project) => void;
  updateProject: (id: string, updater: (p: Project) => Project) => void;
  deleteProject: (id: string) => void;
  duplicateProject: (id: string) => void;
  updateActivePageHtml: (html: string, pushHistory?: boolean) => void;
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  createSnapshot: (label: string) => void;
  restoreSnapshot: (snapshotId: string) => void;

  // Studio element
  activeElement: StudioElement;
  setActiveElement: React.Dispatch<React.SetStateAction<StudioElement>>;
  pendingSplitSourceId: string;
  setPendingSplitSourceId: (id: string) => void;
  library: StudioElement[];
  saveElementToLibrary: (el: StudioElement, scope: 'project' | 'global', opts?: { silent?: boolean }) => boolean;
  deleteLibraryElement: (id: string) => void;
  duplicateLibraryElement: (id: string) => void;

  // Media
  media: MediaAsset[];
  addMediaAsset: (asset: MediaAsset) => void;
  deleteMediaAsset: (id: string) => void;

  // AI Models & Instructions
  allModels: AIModelConfig[];
  customModels: AIModelConfig[];
  addCustomModel: (model: Omit<AIModelConfig, 'id' | 'isBuiltIn'>) => boolean;
  updateCustomModel: (id: string, patch: Partial<AIModelConfig>) => void;
  deleteCustomModel: (id: string) => void;
  getAISlotSettings: (slot: AISlotId) => AISlotSettings;
  updateAISlotSettings: (slot: AISlotId, patch: Partial<AISlotSettings>) => void;
  globalAISlotDefaults: PersistedWorkspaceState['globalAISlotDefaults'];

  instructions: CustomInstruction[];
  addInstruction: (title: string, content: string, category: string) => void;
  updateInstruction: (id: string, patch: Partial<CustomInstruction>) => void;
  deleteInstruction: (id: string) => void;

  // Color swatches
  trackRecentColor: (hex: string, scope: 'project' | 'global') => void;
  toggleFavoriteColor: (hex: string, scope: 'project' | 'global', slotIndex?: number) => void;
  globalSwatches: PersistedWorkspaceState['globalSwatches'];

  // Preferences
  preferences: UserPreferences;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  resetAllLocalData: () => void;

  // Autosave indicator
  saveState: 'saved' | 'saving';
  lastSavedAt: string;

  // UI Overlays & helpers
  toasts: ToastMessage[];
  notify: (title: string, description?: string, variant?: ToastMessage['variant']) => void;
  dismissToast: (id: string) => void;
  notifications: NotificationItem[];
  markAllNotificationsRead: () => void;

  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (v: boolean) => void;
  newProjectModalOpen: boolean;
  setNewProjectModalOpen: (v: boolean) => void;
  exportModalOpen: boolean;
  setExportModalOpen: (v: boolean) => void;
  apiModelsModalOpen: boolean;
  setApiModelsModalOpen: (v: boolean) => void;
  fullPreviewOpen: boolean;
  setFullPreviewOpen: (v: boolean) => void;
  snapshotsModalOpen: boolean;
  setSnapshotsModalOpen: (v: boolean) => void;

  demoGateReason: string | null;
  requireNonDemo: (actionDescription: string) => boolean;
  closeDemoGate: () => void;

  confirmState: ConfirmState | null;
  askConfirm: (opts: Omit<ConfirmState, 'open'>) => void;
  closeConfirm: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initial] = useState<PersistedWorkspaceState>(() => projectStore.load());

  const [user, setUserState] = useState<UserProfile | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return authService.createDemoUser();
      }
    }
    return authService.getSession();
  });

  const [projects, setProjects] = useState<Project[]>(initial.projects);
  const [library, setLibrary] = useState<StudioElement[]>(initial.library);
  const [media, setMedia] = useState<MediaAsset[]>(initial.media);
  const [customModels, setCustomModels] = useState<AIModelConfig[]>(initial.customModels);
  const [instructions, setInstructions] = useState<CustomInstruction[]>(initial.instructions);
  const [globalSwatches, setGlobalSwatches] = useState(initial.globalSwatches);
  const [preferences, setPreferences] = useState<UserPreferences>(initial.preferences);
  const [globalAISlotDefaults, setGlobalAISlotDefaults] = useState(initial.globalAISlotDefaults);

  const [dashboardSection, setDashboardSection] = useState<DashboardSection>('overview');
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('studio');

  const [activeElement, setActiveElement] = useState<StudioElement>(() =>
    createElementFromCatalog(ELEMENT_CATALOG[0], 'project', initial.projects[0]?.id)
  );
  const [pendingSplitSourceId, setPendingSplitSourceId] = useState<string>('__active__');

  // Undo / Redo stacks (30 steps)
  const [historyPast, setHistoryPast] = useState<string[]>([]);
  const [historyFuture, setHistoryFuture] = useState<string[]>([]);

  // Saving status
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');
  const [lastSavedAt, setLastSavedAt] = useState<string>(() => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  const saveTimer = useRef<number | null>(null);

  // Overlays
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    { id: 'n1', title: 'Workspace initialized with Nordik Cloud starter project', time: '2m ago', read: false },
    { id: 'n2', title: 'Server-side Gemini Flash Fast model slot ready', time: '10m ago', read: false },
  ]);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [newProjectModalOpen, setNewProjectModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [apiModelsModalOpen, setApiModelsModalOpen] = useState(false);
  const [fullPreviewOpen, setFullPreviewOpen] = useState(false);
  const [snapshotsModalOpen, setSnapshotsModalOpen] = useState(false);
  const [demoGateReason, setDemoGateReason] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? null,
    [projects, activeProjectId]
  );

  const allModels = useMemo(
    () => [...BUILT_IN_AI_MODELS, ...customModels],
    [customModels]
  );

  const notify = useCallback(
    (title: string, description?: string, variant: ToastMessage['variant'] = 'info') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Apply theme, text color override, accent color, and font scale to DOM
  useEffect(() => {
    const root = document.documentElement;
    if (preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    if (preferences.textColorMode === 'auto') {
      root.removeAttribute('data-text-override');
    } else {
      root.setAttribute('data-text-override', preferences.textColorMode);
    }
    root.style.setProperty('--ui-font-scale', String(preferences.fontScale || 1));
    applyGlobalAccentCssVars(preferences.accentHex);
  }, [preferences]);

  // Latest state ref for immediate synchronous flushes (swatches, AI slot changes)
  const latestStateRef = useRef<PersistedWorkspaceState>({
    projects,
    library,
    media,
    customModels,
    instructions,
    globalSwatches,
    preferences,
    globalAISlotDefaults,
  });
  latestStateRef.current = {
    projects,
    library,
    media,
    customModels,
    instructions,
    globalSwatches,
    preferences,
    globalAISlotDefaults,
  };

  const flushSave = useCallback((override?: Partial<PersistedWorkspaceState>) => {
    const nextState: PersistedWorkspaceState = {
      ...latestStateRef.current,
      ...override,
    };
    latestStateRef.current = nextState;
    projectStore.save(nextState);
    setSaveState('saved');
    setLastSavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  }, []);

  // Debounced auto-save to localStorage
  useEffect(() => {
    setSaveState('saving');
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      flushSave({
        projects,
        library,
        media,
        customModels,
        instructions,
        globalSwatches,
        preferences,
        globalAISlotDefaults,
      });
    }, 250);
    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
    };
  }, [projects, library, media, customModels, instructions, globalSwatches, preferences, globalAISlotDefaults, flushSave]);

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((v) => !v);
      }
      if (e.key === 'Escape') {
        setCommandPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const setUser = useCallback((next: UserProfile | null) => {
    setUserState(next);
    authService.saveSession(next);
  }, []);

  const signOut = useCallback(() => {
    authService.signOut();
    setUserState(null);
    setActiveProjectId(null);
    setDashboardSection('overview');
  }, []);

  const requireNonDemo = useCallback(
    (actionDescription: string) => {
      if (user?.isDemo) {
        setDemoGateReason(actionDescription);
        return false;
      }
      return true;
    },
    [user]
  );

  const openProject = useCallback((id: string, mode: WorkspaceMode = 'studio') => {
    setActiveProjectId(id);
    setWorkspaceMode(mode);
    setHistoryPast([]);
    setHistoryFuture([]);
  }, []);

  const closeProject = useCallback(() => {
    setActiveProjectId(null);
  }, []);

  const createProject = useCallback(
    (project: Project) => {
      setProjects((prev) => [project, ...prev]);
      setActiveProjectId(project.id);
      setWorkspaceMode('studio');
      setHistoryPast([]);
      setHistoryFuture([]);
      notify('Project created', `${project.name} (${project.framework} · ${project.styling})`, 'success');
    },
    [notify]
  );

  const updateProject = useCallback((id: string, updater: (p: Project) => Project) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === id ? { ...updater(p), updatedAt: new Date().toISOString() } : p))
    );
  }, []);

  const deleteProject = useCallback(
    (id: string) => {
      setProjects((prev) => prev.filter((p) => p.id !== id));
      if (activeProjectId === id) setActiveProjectId(null);
      notify('Project deleted', undefined, 'warning');
    },
    [activeProjectId, notify]
  );

  const duplicateProject = useCallback(
    (id: string) => {
      const target = projects.find((p) => p.id === id);
      if (!target) return;
      const copy: Project = {
        ...JSON.parse(JSON.stringify(target)),
        id: `proj-${Date.now().toString(36)}`,
        name: `${target.name} Copy`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setProjects((prev) => [copy, ...prev]);
      notify('Project duplicated', copy.name, 'success');
    },
    [projects, notify]
  );

  const updateActivePageHtml = useCallback(
    (html: string, pushHistory = true) => {
      if (!activeProjectId) return;
      const safeHtml = ensureDataNodeIds(html);
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== activeProjectId) return p;
          const activePage = p.pages.find((pg) => pg.id === p.activePageId);
          if (pushHistory && activePage && activePage.html !== safeHtml) {
            setHistoryPast((past) => [...past.slice(-29), activePage.html]);
            setHistoryFuture([]);
          }
          return {
            ...p,
            updatedAt: new Date().toISOString(),
            pages: p.pages.map((pg) =>
              pg.id === p.activePageId ? { ...pg, html: safeHtml, updatedAt: new Date().toISOString() } : pg
            ),
          };
        })
      );
    },
    [activeProjectId]
  );

  const undo = useCallback(() => {
    if (!activeProject || historyPast.length === 0) return;
    const prevHtml = historyPast[historyPast.length - 1];
    const currentHtml = activeProject.pages.find((pg) => pg.id === activeProject.activePageId)?.html ?? '';
    setHistoryPast((past) => past.slice(0, -1));
    setHistoryFuture((fut) => [currentHtml, ...fut.slice(0, 29)]);
    updateActivePageHtml(prevHtml, false);
    notify('Undid last change');
  }, [activeProject, historyPast, updateActivePageHtml, notify]);

  const redo = useCallback(() => {
    if (!activeProject || historyFuture.length === 0) return;
    const nextHtml = historyFuture[0];
    const currentHtml = activeProject.pages.find((pg) => pg.id === activeProject.activePageId)?.html ?? '';
    setHistoryFuture((fut) => fut.slice(1));
    setHistoryPast((past) => [...past.slice(-29), currentHtml]);
    updateActivePageHtml(nextHtml, false);
    notify('Redid change');
  }, [activeProject, historyFuture, updateActivePageHtml, notify]);

  const createSnapshot = useCallback(
    (label: string) => {
      if (!activeProject) return;
      const snap = {
        id: `snap-${Date.now().toString(36)}`,
        label: label.trim() || `Checkpoint ${new Date().toLocaleTimeString()}`,
        createdAt: new Date().toISOString(),
        pages: JSON.parse(JSON.stringify(activeProject.pages)),
      };
      updateProject(activeProject.id, (p) => ({
        ...p,
        snapshots: [snap, ...p.snapshots].slice(0, 20),
      }));
      notify('Snapshot saved', snap.label, 'success');
    },
    [activeProject, updateProject, notify]
  );

  const restoreSnapshot = useCallback(
    (snapshotId: string) => {
      if (!activeProject) return;
      const snap = activeProject.snapshots.find((s) => s.id === snapshotId);
      if (!snap) return;
      updateProject(activeProject.id, (p) => ({
        ...p,
        pages: JSON.parse(JSON.stringify(snap.pages)),
        activePageId: snap.pages[0]?.id ?? p.activePageId,
      }));
      notify('Snapshot restored', snap.label, 'success');
    },
    [activeProject, updateProject, notify]
  );

  const saveElementToLibrary = useCallback(
    (el: StudioElement, scope: 'project' | 'global', opts?: { silent?: boolean }) => {
      if (scope === 'global' && !requireNonDemo('saving components to your global account library')) {
        return false;
      }
      const saved: StudioElement = {
        ...JSON.parse(JSON.stringify(el)),
        id: `lib-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        scope,
        projectId: scope === 'project' ? el.projectId ?? activeProjectId ?? undefined : undefined,
        updatedAt: new Date().toISOString(),
      };
      setLibrary((prev) => [saved, ...prev]);
      if (!opts?.silent) {
        notify('Saved to Component Library', `${saved.name} (${scope})`, 'success');
      }
      return true;
    },
    [activeProjectId, notify, requireNonDemo]
  );

  const deleteLibraryElement = useCallback(
    (id: string) => {
      setLibrary((prev) => prev.filter((item) => item.id !== id));
      notify('Element removed from library', undefined, 'warning');
    },
    [notify]
  );

  const duplicateLibraryElement = useCallback(
    (id: string) => {
      const target = library.find((item) => item.id === id);
      if (!target) return;
      const dup: StudioElement = {
        ...JSON.parse(JSON.stringify(target)),
        id: `lib-${Date.now().toString(36)}`,
        name: `${target.name}Copy`,
        updatedAt: new Date().toISOString(),
      };
      setLibrary((prev) => [dup, ...prev]);
      notify('Element duplicated', dup.name, 'success');
    },
    [library, notify]
  );

  const addMediaAsset = useCallback(
    (asset: MediaAsset) => {
      setMedia((prev) => [asset, ...prev]);
      notify('Asset added to gallery', asset.name, 'success');
    },
    [notify]
  );

  const deleteMediaAsset = useCallback(
    (id: string) => {
      setMedia((prev) => prev.filter((m) => m.id !== id));
      notify('Asset removed', undefined, 'warning');
    },
    [notify]
  );

  const addCustomModel = useCallback(
    (model: Omit<AIModelConfig, 'id' | 'isBuiltIn'>) => {
      if (customModels.length >= 5) {
        notify('Custom API slot limit reached', 'Maximum of 5 custom models allowed. Remove one first.', 'warning');
        return false;
      }
      const created: AIModelConfig = {
        ...model,
        id: `custom-${Date.now().toString(36)}`,
        isBuiltIn: false,
      };
      setCustomModels((prev) => [...prev, created]);
      notify('Custom AI model added', created.name, 'success');
      return true;
    },
    [customModels.length, notify]
  );

  const updateCustomModel = useCallback((id: string, patch: Partial<AIModelConfig>) => {
    setCustomModels((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  }, []);

  const deleteCustomModel = useCallback(
    (id: string) => {
      setCustomModels((prev) => prev.filter((m) => m.id !== id));
      notify('Custom AI model removed', undefined, 'warning');
    },
    [notify]
  );

  const getAISlotSettings = useCallback(
    (slot: AISlotId): AISlotSettings => {
      const globalModelId =
        slot === 'ai1'
          ? globalAISlotDefaults.ai1ModelId
          : slot === 'ai2'
          ? globalAISlotDefaults.ai2ModelId
          : globalAISlotDefaults.ai3ModelId;

      if (!activeProject) {
        return {
          modelId: globalModelId,
          scope: 'global',
          includeComments: true,
          autoFitEnabled: true,
          mutationMode: 'preserve',
        };
      }
      const projSlot = activeProject.aiSlots[slot];
      return {
        ...projSlot,
        modelId: projSlot.scope === 'global' ? globalModelId : projSlot.modelId,
      };
    },
    [activeProject, globalAISlotDefaults]
  );

  const updateAISlotSettings = useCallback(
    (slot: AISlotId, patch: Partial<AISlotSettings>) => {
      if (!activeProjectId) {
        if (patch.modelId) {
          const nextDefaults = {
            ...latestStateRef.current.globalAISlotDefaults,
            ...(slot === 'ai1' ? { ai1ModelId: patch.modelId } : {}),
            ...(slot === 'ai2' ? { ai2ModelId: patch.modelId } : {}),
            ...(slot === 'ai3' ? { ai3ModelId: patch.modelId } : {}),
          };
          setGlobalAISlotDefaults(nextDefaults);
          flushSave({ globalAISlotDefaults: nextDefaults });
        }
        return;
      }

      const targetProj = latestStateRef.current.projects.find((p) => p.id === activeProjectId);
      if (!targetProj) return;
      const { nextProjectSlots, nextGlobalDefaults } = applyAISlotUpdate(
        targetProj.aiSlots,
        latestStateRef.current.globalAISlotDefaults,
        slot,
        patch
      );

      const nextProjects = latestStateRef.current.projects.map((p) =>
        p.id === activeProjectId
          ? { ...p, aiSlots: nextProjectSlots, updatedAt: new Date().toISOString() }
          : p
      );

      setGlobalAISlotDefaults(nextGlobalDefaults);
      setProjects(nextProjects);
      flushSave({ projects: nextProjects, globalAISlotDefaults: nextGlobalDefaults });
    },
    [activeProjectId, flushSave]
  );

  const addInstruction = useCallback(
    (title: string, content: string, category: string) => {
      const item: CustomInstruction = {
        id: `inst-${Date.now().toString(36)}`,
        title: title.trim(),
        content: content.trim(),
        category: category.trim() || 'General',
        enabledForAI1: true,
        enabledForAI2: false,
        enabledForAI3: false,
        isProtected: false,
        updatedAt: new Date().toISOString(),
      };
      setInstructions((prev) => {
        const next = [item, ...prev];
        flushSave({ instructions: next });
        return next;
      });
      notify('Instruction saved', item.title, 'success');
    },
    [notify, flushSave]
  );

  const updateInstruction = useCallback(
    (id: string, patch: Partial<CustomInstruction>) => {
      setInstructions((prev) => {
        const next = prev.map((item) =>
          item.id === id ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item
        );
        flushSave({ instructions: next });
        return next;
      });
    },
    [flushSave]
  );

  const deleteInstruction = useCallback(
    (id: string) => {
      const target = latestStateRef.current.instructions.find((item) => item.id === id);
      if (target && !canDeleteInstruction(target)) {
        notify('Protected rule', 'System safety rules cannot be deleted.', 'warning');
        return;
      }
      setInstructions((prev) => {
        const next = prev.filter((item) => item.id !== id || !canDeleteInstruction(item));
        flushSave({ instructions: next });
        return next;
      });
      notify('Instruction deleted', undefined, 'warning');
    },
    [notify, flushSave]
  );

  const trackRecentColor = useCallback(
    (hex: string, scope: 'project' | 'global') => {
      const norm = normalizeHex(hex);
      if (!norm) return;
      if (scope === 'global' || !activeProjectId) {
        const nextGlobal = pushRecentColor(latestStateRef.current.globalSwatches, norm);
        setGlobalSwatches(nextGlobal);
        flushSave({ globalSwatches: nextGlobal });
      } else {
        const nextProjects = latestStateRef.current.projects.map((p) =>
          p.id === activeProjectId
            ? { ...p, swatches: pushRecentColor(p.swatches, norm), updatedAt: new Date().toISOString() }
            : p
        );
        setProjects(nextProjects);
        flushSave({ projects: nextProjects });
      }
    },
    [activeProjectId, flushSave]
  );

  const toggleFavoriteColor = useCallback(
    (hex: string, scope: 'project' | 'global', slotIndex?: number) => {
      const norm = normalizeHex(hex);
      if (!norm) return;
      if (scope === 'global' || !activeProjectId) {
        const nextGlobal = updateFavoriteColor(latestStateRef.current.globalSwatches, norm, slotIndex);
        setGlobalSwatches(nextGlobal);
        flushSave({ globalSwatches: nextGlobal });
      } else {
        const nextProjects = latestStateRef.current.projects.map((p) =>
          p.id === activeProjectId
            ? { ...p, swatches: updateFavoriteColor(p.swatches, norm, slotIndex), updatedAt: new Date().toISOString() }
            : p
        );
        setProjects(nextProjects);
        flushSave({ projects: nextProjects });
      }
      notify('Favorite color updated', `${norm} (${scope === 'global' ? 'All Projects' : 'This Project'})`);
    },
    [activeProjectId, flushSave, notify]
  );

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setPreferences((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetAllLocalData = useCallback(() => {
    projectStore.clear();
    const fresh = projectStore.load();
    setProjects(fresh.projects);
    setLibrary(fresh.library);
    setMedia(fresh.media);
    setCustomModels([]);
    setInstructions(fresh.instructions);
    setGlobalSwatches(fresh.globalSwatches);
    setPreferences(fresh.preferences);
    setGlobalAISlotDefaults(fresh.globalAISlotDefaults);
    setActiveProjectId(null);
    notify('Local workspace reset', 'Starter data restored cleanly.', 'success');
  }, [notify]);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const askConfirm = useCallback((opts: Omit<ConfirmState, 'open'>) => {
    setConfirmState({ ...opts, open: true });
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmState(null);
  }, []);

  const value: AppContextValue = {
    user,
    setUser,
    signOut,
    dashboardSection,
    setDashboardSection,
    activeProjectId,
    activeProject,
    openProject,
    closeProject,
    workspaceMode,
    setWorkspaceMode,
    projects,
    createProject,
    updateProject,
    deleteProject,
    duplicateProject,
    updateActivePageHtml,
    canUndo: historyPast.length > 0,
    canRedo: historyFuture.length > 0,
    undo,
    redo,
    createSnapshot,
    restoreSnapshot,
    activeElement,
    setActiveElement,
    pendingSplitSourceId,
    setPendingSplitSourceId,
    library,
    saveElementToLibrary,
    deleteLibraryElement,
    duplicateLibraryElement,
    media,
    addMediaAsset,
    deleteMediaAsset,
    allModels,
    customModels,
    addCustomModel,
    updateCustomModel,
    deleteCustomModel,
    getAISlotSettings,
    updateAISlotSettings,
    globalAISlotDefaults,
    instructions,
    addInstruction,
    updateInstruction,
    deleteInstruction,
    trackRecentColor,
    toggleFavoriteColor,
    globalSwatches,
    preferences,
    updatePreferences,
    resetAllLocalData,
    saveState,
    lastSavedAt,
    toasts,
    notify,
    dismissToast,
    notifications,
    markAllNotificationsRead,
    commandPaletteOpen,
    setCommandPaletteOpen,
    newProjectModalOpen,
    setNewProjectModalOpen,
    exportModalOpen,
    setExportModalOpen,
    apiModelsModalOpen,
    setApiModelsModalOpen,
    fullPreviewOpen,
    setFullPreviewOpen,
    snapshotsModalOpen,
    setSnapshotsModalOpen,
    demoGateReason,
    requireNonDemo,
    closeDemoGate: () => setDemoGateReason(null),
    confirmState,
    askConfirm,
    closeConfirm,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
