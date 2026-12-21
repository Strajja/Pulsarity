import {
  STARTER_INSTRUCTIONS,
  STARTER_LIBRARY_ELEMENTS,
  STARTER_MEDIA_ASSETS,
  STARTER_PROJECT,
} from '../data/catalog';
import type {
  AIModelConfig,
  ColorSwatchMemory,
  CustomInstruction,
  MediaAsset,
  Project,
  StudioElement,
  UserPreferences,
} from '../types/pulsarity';
import { sanitizeSwatchMemory } from '../utils/aiRules';

const STORAGE_KEY = 'pulsarity_workspace_state_v1';

export interface PersistedWorkspaceState {
  projects: Project[];
  library: StudioElement[];
  media: MediaAsset[];
  customModels: AIModelConfig[];
  instructions: CustomInstruction[];
  globalSwatches: ColorSwatchMemory;
  preferences: UserPreferences;
  globalAISlotDefaults: {
    ai1ModelId: string;
    ai2ModelId: string;
    ai3ModelId: string;
  };
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'dark',
  textColorMode: 'auto',
  accentHex: '#3F876A',
  fontScale: 1,
  language: 'en',
  defaultAutoSave: true,
  defaultAutoSaveInterval: 30,
};

export function createInitialWorkspaceState(): PersistedWorkspaceState {
  return {
    projects: [STARTER_PROJECT],
    library: STARTER_LIBRARY_ELEMENTS,
    media: STARTER_MEDIA_ASSETS,
    customModels: [],
    instructions: STARTER_INSTRUCTIONS,
    globalSwatches: {
      recent: ['#3F876A', '#15191C', '#262E34', '#C7D0D6', '#F4F6F8'],
      favorites: ['#3F876A', '#4B6F99', '#B25D49', '#3B7E8C', '#7C5A86'],
    },
    preferences: DEFAULT_PREFERENCES,
    globalAISlotDefaults: {
      ai1ModelId: 'gemini-helium',
      ai2ModelId: 'pulsar-balanced',
      ai3ModelId: 'pulsar-ui-designer',
    },
  };
}

function hydrateProject(p: Project, fallback: PersistedWorkspaceState): Project {
  const defaultSlots = STARTER_PROJECT.aiSlots;
  return {
    ...p,
    swatches: sanitizeSwatchMemory(p.swatches, STARTER_PROJECT.swatches),
    aiSlots: {
      ai1: { ...defaultSlots.ai1, ...(p.aiSlots?.ai1 || {}) },
      ai2: { ...defaultSlots.ai2, ...(p.aiSlots?.ai2 || {}) },
      ai3: { ...defaultSlots.ai3, ...(p.aiSlots?.ai3 || {}) },
    },
    pages: Array.isArray(p.pages) && p.pages.length > 0 ? p.pages : fallback.projects[0].pages,
    snapshots: Array.isArray(p.snapshots) ? p.snapshots : [],
  };
}

export const projectStore = {
  load(): PersistedWorkspaceState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialWorkspaceState();
      const parsed = JSON.parse(raw) as Partial<PersistedWorkspaceState>;
      const fallback = createInitialWorkspaceState();
      const hydratedProjects =
        Array.isArray(parsed.projects) && parsed.projects.length > 0
          ? parsed.projects.map((p) => hydrateProject(p, fallback))
          : fallback.projects;
      return {
        projects: hydratedProjects,
        library: Array.isArray(parsed.library) ? parsed.library : fallback.library,
        media: Array.isArray(parsed.media) ? parsed.media : fallback.media,
        customModels: Array.isArray(parsed.customModels) ? parsed.customModels.slice(0, 5) : [],
        instructions: Array.isArray(parsed.instructions) ? parsed.instructions : fallback.instructions,
        globalSwatches: sanitizeSwatchMemory(parsed.globalSwatches, fallback.globalSwatches),
        preferences: { ...DEFAULT_PREFERENCES, ...(parsed.preferences || {}) },
        globalAISlotDefaults: { ...fallback.globalAISlotDefaults, ...(parsed.globalAISlotDefaults || {}) },
      };
    } catch {
      return createInitialWorkspaceState();
    }
  },

  save(state: PersistedWorkspaceState): boolean {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  },

  clear(): void {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  },
};
