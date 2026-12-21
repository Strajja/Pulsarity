import type {
  AISlotId,
  AISlotSettings,
  ColorSwatchMemory,
  CustomInstruction,
  StudioElement,
} from '../types/pulsarity';
import { normalizeHex } from './color';

export interface GlobalAISlotDefaults {
  ai1ModelId: string;
  ai2ModelId: string;
  ai3ModelId: string;
}

export const LOCKED_STACK_INSTRUCTION_ID = 'sys-locked-stack';
export const AI2_AUTOFIT_INSTRUCTION_ID = 'sys-ai2-autofit';

export function normalizeSwatchList(list: unknown, max = 5): string[] {
  if (!Array.isArray(list)) return [];
  const out: string[] = [];
  for (const item of list) {
    if (typeof item !== 'string') continue;
    const norm = normalizeHex(item);
    if (norm && !out.includes(norm)) {
      out.push(norm);
    }
    if (out.length >= max) break;
  }
  return out;
}

export function sanitizeSwatchMemory(
  input: Partial<ColorSwatchMemory> | undefined,
  fallback: ColorSwatchMemory
): ColorSwatchMemory {
  const recent = normalizeSwatchList(input?.recent, 5);
  const favorites = normalizeSwatchList(input?.favorites, 5);
  return {
    recent: recent.length > 0 ? recent : [...fallback.recent].slice(0, 5),
    favorites: favorites.length > 0 ? favorites : [...fallback.favorites].slice(0, 5),
  };
}

export function pushRecentColor(swatches: ColorSwatchMemory, hex: string): ColorSwatchMemory {
  const norm = normalizeHex(hex);
  if (!norm) return swatches;
  return {
    ...swatches,
    recent: [norm, ...swatches.recent.filter((c) => normalizeHex(c) !== norm)].slice(0, 5),
  };
}

export function updateFavoriteColor(
  swatches: ColorSwatchMemory,
  hex: string,
  slotIndex?: number
): ColorSwatchMemory {
  const norm = normalizeHex(hex);
  if (!norm) return swatches;
  const current = [...swatches.favorites];
  if (typeof slotIndex === 'number' && slotIndex >= 0 && slotIndex < 5) {
    current[slotIndex] = norm;
    return {
      ...swatches,
      favorites: current.filter(Boolean).slice(0, 5),
    };
  }
  if (current.some((c) => normalizeHex(c) === norm)) {
    return {
      ...swatches,
      favorites: current.filter((c) => normalizeHex(c) !== norm),
    };
  }
  if (current.length >= 5) {
    current[4] = norm;
    return {
      ...swatches,
      favorites: current.slice(0, 5),
    };
  }
  return {
    ...swatches,
    favorites: [norm, ...current].slice(0, 5),
  };
}

export function applyAISlotUpdate(
  projectSlots: Record<AISlotId, AISlotSettings>,
  globalDefaults: GlobalAISlotDefaults,
  slot: AISlotId,
  patch: Partial<AISlotSettings>
): {
  nextProjectSlots: Record<AISlotId, AISlotSettings>;
  nextGlobalDefaults: GlobalAISlotDefaults;
} {
  const currentSlot = projectSlots[slot];
  const nextSlot: AISlotSettings = {
    ...currentSlot,
    ...patch,
  };

  // Never allow mutating other AI slots
  const nextProjectSlots: Record<AISlotId, AISlotSettings> = {
    ai1: slot === 'ai1' ? nextSlot : { ...projectSlots.ai1 },
    ai2: slot === 'ai2' ? nextSlot : { ...projectSlots.ai2 },
    ai3: slot === 'ai3' ? nextSlot : { ...projectSlots.ai3 },
  };

  const nextGlobalDefaults: GlobalAISlotDefaults = { ...globalDefaults };

  // When switching scope to global OR changing model while in global scope,
  // sync only the targeted slot's global default modelId.
  if (nextSlot.scope === 'global' && (patch.modelId !== undefined || patch.scope === 'global')) {
    const modelToSync = patch.modelId ?? currentSlot.modelId;
    if (slot === 'ai1') nextGlobalDefaults.ai1ModelId = modelToSync;
    if (slot === 'ai2') nextGlobalDefaults.ai2ModelId = modelToSync;
    if (slot === 'ai3') nextGlobalDefaults.ai3ModelId = modelToSync;
    nextSlot.modelId = modelToSync;
  }

  return { nextProjectSlots, nextGlobalDefaults };
}

export function isProtectedInstruction(
  inst: Pick<CustomInstruction, 'id' | 'isProtected'>
): boolean {
  return Boolean(
    inst.isProtected ||
      inst.id === LOCKED_STACK_INSTRUCTION_ID ||
      inst.id === AI2_AUTOFIT_INSTRUCTION_ID
  );
}

export function canDeleteInstruction(
  inst: Pick<CustomInstruction, 'id' | 'isProtected'>
): boolean {
  return !isProtectedInstruction(inst);
}

export function canDisableInstruction(
  inst: Pick<CustomInstruction, 'id' | 'isProtected'>
): boolean {
  return inst.id !== LOCKED_STACK_INSTRUCTION_ID;
}

/**
 * Deep-clones a StudioElement so Mode 2 AI instance adaptation or placement
 * can never mutate the original element stored inside the Component Library.
 */
export function prepareElementInstanceForPlacement(source: StudioElement): StudioElement {
  return JSON.parse(JSON.stringify(source)) as StudioElement;
}
