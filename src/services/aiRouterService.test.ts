import test from 'node:test';
import assert from 'node:assert/strict';
import type { Project } from '../types/pulsarity';
import {
  assembleSystemPrompt,
  buildDesignTokensInstruction,
  buildMandatoryStackInstruction,
  formatServerAiError,
} from './aiRouterService';

const sampleProject = {
  id: 'p1',
  name: 'Token Test',
  description: 'desc',
  type: 'Website',
  framework: 'React',
  language: 'TypeScript',
  styling: 'Tailwind CSS',
  tags: [],
  favorite: false,
  autoSave: true,
  autoSaveInterval: 30,
  saveDestination: 'local',
  breakpoints: [375, 768, 1280, 1440],
  pages: [],
  activePageId: 'pg1',
  snapshots: [],
  tokens: {
    primary: '#1E6F5C',
    accent: '#E07A5F',
    surface: '#141A1E',
    text: '#F2F5F7',
    fontDisplay: '"Space Grotesk", sans-serif',
    fontBody: '"Inter", sans-serif',
    fontMono: '"JetBrains Mono", monospace',
    radiusBase: 10,
    spacingUnit: 8,
  },
  swatches: { recent: [], favorites: [] },
  aiSlots: {
    ai1: { modelId: 'gemini-helium', scope: 'project', includeComments: true },
    ai2: { modelId: 'pulsar-balanced', scope: 'project', includeComments: true, autoFitEnabled: true, mutationMode: 'preserve' },
    ai3: { modelId: 'pulsar-ui-designer', scope: 'project', includeComments: true },
  },
  createdAt: '',
  updatedAt: '',
} as Project;

test('buildDesignTokensInstruction includes colors, fonts, radius, spacing, and theme', () => {
  const block = buildDesignTokensInstruction(sampleProject, 'light');
  assert.ok(block.includes('#1E6F5C'));
  assert.ok(block.includes('#E07A5F'));
  assert.ok(block.includes('#141A1E'));
  assert.ok(block.includes('#F2F5F7'));
  assert.ok(block.includes('Space Grotesk'));
  assert.ok(block.includes('Inter'));
  assert.ok(block.includes('JetBrains Mono'));
  assert.ok(block.includes('10px'));
  assert.ok(block.includes('8px'));
  assert.ok(block.includes('Theme: light'));

  const assembled = assembleSystemPrompt(
    `${buildMandatoryStackInstruction(sampleProject)}\n\n${block}`,
    true,
    []
  );
  assert.ok(assembled.includes('MANDATORY PROJECT STACK'));
  assert.ok(assembled.includes('ACTIVE PROJECT DESIGN TOKENS'));
});

test('formatServerAiError maps upstream error codes to actionable UI messages', () => {
  const q = formatServerAiError(429, { code: 'UPSTREAM_QUOTA_EXCEEDED', retryAfterSeconds: 30 }, 'Gemini Pro Balanced');
  assert.match(q, /quota exceeded/i);
  assert.match(q, /Gemini Flash Fast/);
  assert.match(q, /30s/);

  const o = formatServerAiError(503, { code: 'UPSTREAM_OVERLOADED' }, 'Pulsar UI Designer');
  assert.match(o, /overloaded/i);
  assert.match(o, /Gemini Flash Fast/);

  const m = formatServerAiError(502, { code: 'UPSTREAM_MODEL_UNAVAILABLE' }, 'Custom Slot');
  assert.match(m, /unavailable/i);
  assert.match(m, /Gemini Flash Fast/);
});
