import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AI2_AUTOFIT_INSTRUCTION_ID,
  LOCKED_STACK_INSTRUCTION_ID,
  applyAISlotUpdate,
  canDeleteInstruction,
  canDisableInstruction,
  prepareElementInstanceForPlacement,
  pushRecentColor,
  updateFavoriteColor,
} from './aiRules';
import type { AISlotSettings, ColorSwatchMemory, StudioElement } from '../types/pulsarity';

test('pushRecentColor keeps max 5 unique normalized hex colors newest first', () => {
  let swatches: ColorSwatchMemory = {
    recent: ['#3F876A', '#15191C', '#262E34', '#C7D0D6', '#0E1113'],
    favorites: ['#3F876A'],
  };
  swatches = pushRecentColor(swatches, '#ff5500');
  assert.equal(swatches.recent.length, 5);
  assert.equal(swatches.recent[0], '#FF5500');
  assert.ok(!swatches.recent.includes('#0E1113'));

  // Re-using an existing color moves it to index 0 without duplicating
  swatches = pushRecentColor(swatches, '#262e34');
  assert.equal(swatches.recent.length, 5);
  assert.equal(swatches.recent[0], '#262E34');
  assert.equal(new Set(swatches.recent).size, 5);
});

test('updateFavoriteColor supports pinning, slot replacement, and capping at 5', () => {
  let swatches: ColorSwatchMemory = {
    recent: [],
    favorites: ['#111111', '#222222', '#333333', '#444444', '#555555'],
  };
  // Replace slot 2 directly
  swatches = updateFavoriteColor(swatches, '#abcdef', 2);
  assert.equal(swatches.favorites[2], '#ABCDEF');
  assert.equal(swatches.favorites.length, 5);

  // Pinning a new color when full replaces slot 4
  swatches = updateFavoriteColor(swatches, '#998877');
  assert.equal(swatches.favorites[4], '#998877');
  assert.equal(swatches.favorites.length, 5);

  // Toggling an existing favorite removes it
  swatches = updateFavoriteColor(swatches, '#111111');
  assert.equal(swatches.favorites.length, 4);
  assert.ok(!swatches.favorites.includes('#111111'));
});

test('applyAISlotUpdate isolates AI #1, AI #2, and AI #3 models and comment toggles', () => {
  const projectSlots: Record<'ai1' | 'ai2' | 'ai3', AISlotSettings> = {
    ai1: { modelId: 'gemini-helium', scope: 'project', includeComments: true },
    ai2: { modelId: 'pulsar-balanced', scope: 'project', includeComments: true, autoFitEnabled: true, mutationMode: 'preserve' },
    ai3: { modelId: 'pulsar-ui-designer', scope: 'project', includeComments: true },
  };
  const globalDefaults = {
    ai1ModelId: 'gemini-helium',
    ai2ModelId: 'pulsar-balanced',
    ai3ModelId: 'pulsar-ui-designer',
  };

  // Change AI #1 model and comment toggle
  const step1 = applyAISlotUpdate(projectSlots, globalDefaults, 'ai1', {
    modelId: 'pulsar-compact',
    includeComments: false,
  });
  assert.equal(step1.nextProjectSlots.ai1.modelId, 'pulsar-compact');
  assert.equal(step1.nextProjectSlots.ai1.includeComments, false);
  // AI #2 and AI #3 stay untouched
  assert.equal(step1.nextProjectSlots.ai2.modelId, 'pulsar-balanced');
  assert.equal(step1.nextProjectSlots.ai2.includeComments, true);
  assert.equal(step1.nextProjectSlots.ai3.modelId, 'pulsar-ui-designer');
  assert.equal(step1.nextProjectSlots.ai3.includeComments, true);
  // Project-scoped change does not overwrite global default
  assert.equal(step1.nextGlobalDefaults.ai1ModelId, 'gemini-helium');

  // Switch AI #1 to global scope syncs ONLY ai1ModelId into global defaults
  const step2 = applyAISlotUpdate(step1.nextProjectSlots, step1.nextGlobalDefaults, 'ai1', {
    scope: 'global',
  });
  assert.equal(step2.nextGlobalDefaults.ai1ModelId, 'pulsar-compact');
  assert.equal(step2.nextGlobalDefaults.ai2ModelId, 'pulsar-balanced');
  assert.equal(step2.nextGlobalDefaults.ai3ModelId, 'pulsar-ui-designer');
});

test('protected instructions enforce non-deletability and locked stack immutability', () => {
  const locked = { id: LOCKED_STACK_INSTRUCTION_ID, isProtected: true };
  const autoFit = { id: AI2_AUTOFIT_INSTRUCTION_ID, isProtected: true };
  const custom = { id: 'inst-custom-1', isProtected: false };

  assert.equal(canDeleteInstruction(locked), false);
  assert.equal(canDisableInstruction(locked), false);

  assert.equal(canDeleteInstruction(autoFit), false);
  assert.equal(canDisableInstruction(autoFit), true);

  assert.equal(canDeleteInstruction(custom), true);
  assert.equal(canDisableInstruction(custom), true);
});

test('prepareElementInstanceForPlacement deep clones library element without mutating original', () => {
  const original = {
    id: 'lib-1',
    name: 'HeroPrimaryBtn',
    styles: { backgroundColor: '#3F876A', textColor: '#FFFFFF' },
    content: { text: 'Get Started' },
    motion: { preset: 'none' },
  } as unknown as StudioElement;

  const instance = prepareElementInstanceForPlacement(original);
  instance.styles.backgroundColor = '#B25D49';
  instance.content.text = 'Adapted CTA';

  assert.equal(original.styles.backgroundColor, '#3F876A');
  assert.equal(original.content.text, 'Get Started');
});
