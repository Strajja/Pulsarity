import type {
  AIModelConfig,
  AccentPreset,
  CustomInstruction,
  ElementCategory,
  ElementMotion,
  ElementStyles,
  MediaAsset,
  Project,
  StudioElement,
  SubscriptionPlanId,
} from '../types/pulsarity';

export const ACCENT_PRESETS: AccentPreset[] = [
  { id: 'muted-green', name: 'Muted Green', hex: '#3F876A', hoverHex: '#35735A' },
  { id: 'slate-blue', name: 'Slate Blue', hex: '#4B6F99', hoverHex: '#3E5E83' },
  { id: 'terracotta', name: 'Terracotta', hex: '#B25D49', hoverHex: '#9A4E3C' },
  { id: 'warm-amber', name: 'Warm Amber', hex: '#B37A32', hoverHex: '#996728' },
  { id: 'steel-teal', name: 'Steel Teal', hex: '#3B7E8C', hoverHex: '#316A76' },
  { id: 'plum-mute', name: 'Plum Mute', hex: '#7C5A86', hoverHex: '#694B72' },
  { id: 'graphite', name: 'Graphite', hex: '#5A6570', hoverHex: '#4A545E' },
  { id: 'burgundy', name: 'Burgundy', hex: '#8F4052', hoverHex: '#7A3545' },
];

export const BUILT_IN_AI_MODELS: AIModelConfig[] = [
  {
    id: 'gemini-helium',
    name: 'Gemini Flash Fast',
    provider: 'Pulsarity Built-in',
    modelId: 'gemini-3.1-flash-lite',
    isBuiltIn: true,
    speedTag: 'Fast',
    description: 'Fastest UI element synthesis and DOM edits via server-side Gemini 3.1 Flash Lite.',
  },
  {
    id: 'pulsar-balanced',
    name: 'Gemini Pro Balanced',
    provider: 'Pulsarity Built-in',
    modelId: 'gemini-3.5-flash-lite',
    isBuiltIn: true,
    speedTag: 'Balanced',
    description: 'Reliable structured layout composition and responsive refactoring via Gemini 3.5 Flash Lite.',
  },
  {
    id: 'pulsar-lite-coder',
    name: 'Pulsar Lite Coder',
    provider: 'Pulsarity Built-in',
    modelId: 'gemini-3.5-flash-lite',
    isBuiltIn: true,
    speedTag: 'Ultra Fast',
    description: 'Rapid micro-edits, Tailwind conversions, and commit summaries via Gemini 3.5 Flash Lite.',
  },
  {
    id: 'pulsar-ui-designer',
    name: 'Pulsar UI Designer',
    provider: 'Pulsarity Built-in',
    modelId: 'gemini-3.5-flash',
    isBuiltIn: true,
    speedTag: 'Design',
    description: 'Focused on contrast, hierarchy, spacing rhythm, and motion curves via Gemini 3.5 Flash.',
  },
  {
    id: 'pulsar-compact',
    name: 'Pulsar Compact',
    provider: 'Pulsarity Built-in',
    modelId: 'gemini-3.1-flash-lite',
    isBuiltIn: true,
    speedTag: 'Compact',
    description: 'Minimal token footprint for quick audits and image placement guides via Gemini 3.1 Flash Lite.',
  },
];

export const COUNTRIES = [
  'Serbia',
  'Germany',
  'United Kingdom',
  'United States',
  'France',
  'Netherlands',
  'Sweden',
  'Switzerland',
  'Austria',
  'Croatia',
  'Slovenia',
  'Poland',
  'Spain',
  'Italy',
  'Canada',
  'Australia',
  'Japan',
  'Singapore',
];

export interface PlanDefinition {
  id: SubscriptionPlanId;
  name: string;
  tagline: string;
  monthlyPrice: number;
  annualPrice: number;
  projects: string;
  exports: string;
  customApiSlots: string;
  libraryItems: string;
  assetStorage: string;
  gitSync: string;
  ai3PreExport: string;
}

export const PLANS: PlanDefinition[] = [
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'For solo builders shipping early products',
    monthlyPrice: 12,
    annualPrice: 9,
    projects: '5 active projects',
    exports: 'HTML & CSS exports',
    customApiSlots: '1 custom API key',
    libraryItems: '50 saved elements',
    assetStorage: '2 GB media vault',
    gitSync: '1 repository',
    ai3PreExport: 'Basic cleanup',
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'Full IDE, 5 custom API models, unlimited libraries',
    monthlyPrice: 29,
    annualPrice: 24,
    projects: 'Unlimited projects',
    exports: 'Full framework .zip + guides',
    customApiSlots: '5 custom API models',
    libraryItems: 'Unlimited elements',
    assetStorage: '25 GB media vault',
    gitSync: '10 repositories',
    ai3PreExport: 'Full AI #3 engineer',
  },
  {
    id: 'studio',
    name: 'Studio / Team',
    tagline: 'Shared org libraries, team roles, unlimited Git',
    monthlyPrice: 69,
    annualPrice: 55,
    projects: 'Unlimited shared projects',
    exports: 'Full .zip + CI templates',
    customApiSlots: '5 per member',
    libraryItems: 'Shared org vault',
    assetStorage: '100 GB media vault',
    gitSync: 'Unlimited repos',
    ai3PreExport: 'Team policy presets',
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    tagline: 'SSO, custom SLA, and private deployment',
    monthlyPrice: 180,
    annualPrice: 149,
    projects: 'Unlimited + audit logs',
    exports: 'Custom export pipelines',
    customApiSlots: 'Dedicated proxy',
    libraryItems: 'Org governance',
    assetStorage: '1 TB+ private bucket',
    gitSync: 'Enterprise Git/SSO',
    ai3PreExport: 'Private LLM routing',
  },
];

export const DEFAULT_ELEMENT_STYLES: ElementStyles = {
  backgroundColor: '#3F876A',
  backgroundType: 'solid',
  gradientAngle: 135,
  gradientStops: [
    { id: 's1', color: '#3F876A', position: 0 },
    { id: 's2', color: '#2B5B4A', position: 100 },
  ],
  textColor: '#F4F6F8',
  borderColor: 'rgba(255,255,255,0.14)',
  outlineColor: '#3F876A',
  iconColor: '#F4F6F8',
  hoverBackgroundColor: '#35735A',
  hoverTextColor: '#FFFFFF',
  borderStyle: 'solid',
  borderTopWidth: 1,
  borderRightWidth: 1,
  borderBottomWidth: 1,
  borderLeftWidth: 1,
  borderLinked: true,
  outlineWidth: 0,
  outlineStyle: 'none',
  outlineOffset: 2,
  radiusTopLeft: 6,
  radiusTopRight: 6,
  radiusBottomRight: 6,
  radiusBottomLeft: 6,
  radiusLinked: true,
  radiusUnit: 'px',
  shadows: [],
  backdropBlur: 0,
  brightness: 100,
  contrast: 100,
  saturate: 100,
  grayscale: 0,
  filterBlur: 0,
  opacity: 1,
  cursor: 'pointer',
  visibility: 'visible',
  hideMobile: false,
  hideTablet: false,
  hideDesktop: false,
  paddingTop: 10,
  paddingRight: 20,
  paddingBottom: 10,
  paddingLeft: 20,
  paddingLinked: false,
  marginTop: 0,
  marginRight: 0,
  marginBottom: 0,
  marginLeft: 0,
  marginLinked: true,
  width: 'auto',
  minWidth: '',
  maxWidth: '100%',
  height: 'auto',
  minHeight: '',
  maxHeight: '',
  display: 'inline-flex',
  flexDirection: 'row',
  justifyContent: 'center',
  alignItems: 'center',
  flexWrap: 'nowrap',
  gap: 8,
  gridColumns: 2,
  position: 'static',
  top: '',
  right: '',
  bottom: '',
  left: '',
  zIndex: 1,
  overflow: 'visible',
  fontFamily: '"Plus Jakarta Sans", sans-serif',
  fontWeight: 600,
  fontSize: 14,
  lineHeight: 1.4,
  letterSpacing: 0,
  textAlign: 'center',
  textTransform: 'none',
  textDecoration: 'none',
  textShadow: '',
  truncate: false,
};

export const DEFAULT_MOTION: ElementMotion = {
  category: 'none',
  preset: 'none',
  scrollReveal: false,
  durationMs: 320,
  delayMs: 0,
  easing: 'ease-out',
  cubicBezier: [0.16, 1, 0.3, 1],
  iterationCount: '1',
  direction: 'normal',
  fillMode: 'both',
  transformOrigin: 'center',
  customKeyframes: '',
};

export interface CatalogItem {
  type: string;
  label: string;
  category: ElementCategory;
  tag: string;
  supportsMedia: boolean;
  defaultText: string;
  defaultSubtext?: string;
  defaultPlaceholder?: string;
  defaultOptions?: string[];
  stylePatch?: Partial<ElementStyles>;
}

export const ELEMENT_CATALOG: CatalogItem[] = [
  // Actions & Basics
  { type: 'button', label: 'Button', category: 'Actions & Basics', tag: 'button', supportsMedia: true, defaultText: 'Get Started' },
  { type: 'icon-button', label: 'Icon Button', category: 'Actions & Basics', tag: 'button', supportsMedia: true, defaultText: '+', stylePatch: { paddingTop: 10, paddingBottom: 10, paddingLeft: 12, paddingRight: 12 } },
  { type: 'button-group', label: 'Button Group', category: 'Actions & Basics', tag: 'div', supportsMedia: false, defaultText: 'Day / Week / Month', defaultOptions: ['Day', 'Week', 'Month'], stylePatch: { backgroundColor: '#1C2226', borderColor: '#262E34', paddingTop: 4, paddingBottom: 4, paddingLeft: 4, paddingRight: 4 } },
  { type: 'split-button', label: 'Split Button', category: 'Actions & Basics', tag: 'button', supportsMedia: false, defaultText: 'Deploy ▾' },
  { type: 'link', label: 'Link', category: 'Actions & Basics', tag: 'a', supportsMedia: false, defaultText: 'Read documentation →', stylePatch: { backgroundColor: 'transparent', textColor: '#3F876A', borderStyle: 'none', paddingLeft: 2, paddingRight: 2, paddingTop: 2, paddingBottom: 2 } },
  { type: 'badge', label: 'Badge', category: 'Actions & Basics', tag: 'span', supportsMedia: false, defaultText: 'Release 2.4', stylePatch: { fontSize: 12, paddingTop: 3, paddingBottom: 3, paddingLeft: 10, paddingRight: 10, backgroundColor: '#1C2226', borderColor: '#262E34', textColor: '#C7D0D6' } },
  { type: 'chip', label: 'Chip / Tag', category: 'Actions & Basics', tag: 'span', supportsMedia: false, defaultText: 'TypeScript', stylePatch: { fontSize: 12, radiusTopLeft: 99, radiusTopRight: 99, radiusBottomLeft: 99, radiusBottomRight: 99, paddingTop: 4, paddingBottom: 4, paddingLeft: 12, paddingRight: 12, backgroundColor: 'rgba(63,135,106,0.16)', textColor: '#69B596', borderColor: 'rgba(63,135,106,0.38)' } },
  { type: 'tooltip', label: 'Tooltip', category: 'Actions & Basics', tag: 'div', supportsMedia: false, defaultText: 'Copy element HTML (Ctrl+C)', stylePatch: { fontSize: 12, backgroundColor: '#0F1214', textColor: '#F4F6F8', paddingTop: 6, paddingBottom: 6, paddingLeft: 10, paddingRight: 10 } },
  { type: 'popover', label: 'Popover', category: 'Actions & Basics', tag: 'div', supportsMedia: false, defaultText: 'Export settings', defaultSubtext: 'Configure zip folder layout and asset paths.', stylePatch: { backgroundColor: '#15191C', borderColor: '#262E34', textColor: '#F4F6F8', paddingTop: 14, paddingBottom: 14, paddingLeft: 16, paddingRight: 16, width: '260px', display: 'block', textAlign: 'left' } },
  { type: 'divider', label: 'Divider', category: 'Actions & Basics', tag: 'hr', supportsMedia: false, defaultText: '', stylePatch: { width: '100%', height: '1px', backgroundColor: '#262E34', borderStyle: 'none', paddingTop: 0, paddingBottom: 0, paddingLeft: 0, paddingRight: 0 } },

  // Navigation
  { type: 'navbar', label: 'Navbar', category: 'Navigation', tag: 'header', supportsMedia: true, defaultText: 'Acme Cloud', defaultOptions: ['Product', 'Pricing', 'Docs', 'Changelog'], stylePatch: { width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#15191C', borderColor: '#262E34', paddingTop: 14, paddingBottom: 14, paddingLeft: 24, paddingRight: 24, textAlign: 'left' } },
  { type: 'sidebar', label: 'Sidebar', category: 'Navigation', tag: 'aside', supportsMedia: false, defaultText: 'Workspace Navigation', defaultOptions: ['Overview', 'Analytics', 'Users', 'Settings'], stylePatch: { width: '240px', backgroundColor: '#15191C', borderColor: '#262E34', display: 'flex', flexDirection: 'column', alignItems: 'stretch', textAlign: 'left', paddingTop: 16, paddingBottom: 16, paddingLeft: 14, paddingRight: 14 } },
  { type: 'drawer', label: 'Drawer', category: 'Navigation', tag: 'aside', supportsMedia: false, defaultText: 'Details Drawer', defaultSubtext: 'Slide-over container for contextual inspection.', stylePatch: { width: '320px', backgroundColor: '#15191C', borderColor: '#262E34', display: 'block', textAlign: 'left', paddingTop: 20, paddingBottom: 20, paddingLeft: 20, paddingRight: 20 } },
  { type: 'footer', label: 'Footer', category: 'Navigation', tag: 'footer', supportsMedia: true, defaultText: 'Acme Systems', defaultSubtext: '© 2026 Acme Systems. All rights reserved.', stylePatch: { width: '100%', display: 'flex', justifyContent: 'space-between', backgroundColor: '#15191C', borderColor: '#262E34', paddingTop: 20, paddingBottom: 20, paddingLeft: 24, paddingRight: 24 } },
  { type: 'breadcrumbs', label: 'Breadcrumbs', category: 'Navigation', tag: 'nav', supportsMedia: false, defaultText: 'Projects / Core Web / Pricing', stylePatch: { backgroundColor: 'transparent', borderStyle: 'none', textColor: '#C7D0D6', fontSize: 13, fontWeight: 500 } },
  { type: 'tabs', label: 'Tabs', category: 'Navigation', tag: 'div', supportsMedia: false, defaultText: 'Overview', defaultOptions: ['Overview', 'Specs', 'Changelog'], stylePatch: { backgroundColor: '#1C2226', borderColor: '#262E34', paddingTop: 4, paddingBottom: 4, paddingLeft: 4, paddingRight: 4 } },
  { type: 'pagination', label: 'Pagination', category: 'Navigation', tag: 'nav', supportsMedia: false, defaultText: 'Page 2 of 12', stylePatch: { backgroundColor: '#15191C', borderColor: '#262E34', fontSize: 13 } },
  { type: 'stepper', label: 'Stepper', category: 'Navigation', tag: 'div', supportsMedia: false, defaultText: '1 Account · 2 Plan · 3 Confirm', stylePatch: { backgroundColor: '#15191C', borderColor: '#262E34', fontSize: 13 } },
  { type: 'dropdown-menu', label: 'Dropdown Menu', category: 'Navigation', tag: 'div', supportsMedia: false, defaultText: 'Actions ▾', defaultOptions: ['Duplicate', 'Rename', 'Export', 'Delete'], stylePatch: { backgroundColor: '#15191C', borderColor: '#262E34' } },
  { type: 'command-palette', label: 'Command Palette', category: 'Navigation', tag: 'div', supportsMedia: false, defaultText: 'Jump to page, command, or element…', stylePatch: { width: '380px', backgroundColor: '#15191C', borderColor: '#262E34', justifyContent: 'flex-start', textAlign: 'left', textColor: '#8C98A1' } },

  // Forms & Inputs
  { type: 'input', label: 'Textbox (Input)', category: 'Forms & Inputs', tag: 'input', supportsMedia: false, defaultText: '', defaultPlaceholder: 'Enter work email...', stylePatch: { width: '280px', backgroundColor: '#0E1113', borderColor: '#262E34', textColor: '#F4F6F8', fontWeight: 400, textAlign: 'left', paddingLeft: 12, paddingRight: 12 } },
  { type: 'textarea', label: 'Textarea', category: 'Forms & Inputs', tag: 'textarea', supportsMedia: false, defaultText: 'Write your release notes here...', stylePatch: { width: '320px', height: '92px', backgroundColor: '#0E1113', borderColor: '#262E34', fontWeight: 400, textAlign: 'left' } },
  { type: 'password-input', label: 'Password Input', category: 'Forms & Inputs', tag: 'input', supportsMedia: false, defaultText: '••••••••••••', defaultPlaceholder: 'Password', stylePatch: { width: '260px', backgroundColor: '#0E1113', borderColor: '#262E34', textAlign: 'left' } },
  { type: 'search-bar', label: 'Search Bar', category: 'Forms & Inputs', tag: 'input', supportsMedia: false, defaultText: '', defaultPlaceholder: 'Search documentation...', stylePatch: { width: '300px', backgroundColor: '#15191C', borderColor: '#262E34', textAlign: 'left', radiusTopLeft: 99, radiusTopRight: 99, radiusBottomLeft: 99, radiusBottomRight: 99 } },
  { type: 'number-stepper', label: 'Number Stepper', category: 'Forms & Inputs', tag: 'div', supportsMedia: false, defaultText: '-   42   +', stylePatch: { backgroundColor: '#15191C', borderColor: '#262E34' } },
  { type: 'select', label: 'Select Dropdown', category: 'Forms & Inputs', tag: 'select', supportsMedia: false, defaultText: 'Production', defaultOptions: ['Production', 'Staging', 'Development'], stylePatch: { width: '240px', backgroundColor: '#0E1113', borderColor: '#262E34', textAlign: 'left' } },
  { type: 'multi-select', label: 'Multi-Select', category: 'Forms & Inputs', tag: 'div', supportsMedia: false, defaultText: 'React, TypeScript +2', stylePatch: { width: '260px', backgroundColor: '#0E1113', borderColor: '#262E34', justifyContent: 'space-between' } },
  { type: 'checkbox', label: 'Checkbox', category: 'Forms & Inputs', tag: 'label', supportsMedia: false, defaultText: 'Enable auto-save every 30s', stylePatch: { backgroundColor: 'transparent', borderStyle: 'none', textColor: '#F4F6F8', fontWeight: 500 } },
  { type: 'radio-group', label: 'Radio Group', category: 'Forms & Inputs', tag: 'div', supportsMedia: false, defaultText: 'Monthly / Annual', defaultOptions: ['Monthly billing', 'Annual billing (save 20%)'], stylePatch: { backgroundColor: 'transparent', borderStyle: 'none', display: 'flex', flexDirection: 'column', alignItems: 'flex-start' } },
  { type: 'toggle-switch', label: 'Toggle Switch', category: 'Forms & Inputs', tag: 'button', supportsMedia: false, defaultText: 'Live sync enabled', stylePatch: { backgroundColor: '#1C2226', borderColor: '#262E34', radiusTopLeft: 99, radiusTopRight: 99, radiusBottomLeft: 99, radiusBottomRight: 99 } },
  { type: 'range-slider', label: 'Range Slider', category: 'Forms & Inputs', tag: 'input', supportsMedia: false, defaultText: 'Volume 68%', stylePatch: { width: '260px', backgroundColor: '#15191C', borderColor: '#262E34' } },
  { type: 'date-picker', label: 'Date / Time Picker', category: 'Forms & Inputs', tag: 'input', supportsMedia: false, defaultText: '2026-12-21', stylePatch: { width: '220px', backgroundColor: '#0E1113', borderColor: '#262E34' } },
  { type: 'color-picker', label: 'Color Picker', category: 'Forms & Inputs', tag: 'div', supportsMedia: false, defaultText: '#3F876A', stylePatch: { backgroundColor: '#15191C', borderColor: '#262E34' } },
  { type: 'file-dropzone', label: 'File Dropzone', category: 'Forms & Inputs', tag: 'div', supportsMedia: true, defaultText: 'Drop files here or click to browse', defaultSubtext: 'PNG, JPG, SVG, ZIP up to 50MB', stylePatch: { width: '320px', backgroundColor: '#15191C', borderStyle: 'dashed', borderColor: '#3F876A', paddingTop: 28, paddingBottom: 28, display: 'block' } },
  { type: 'otp-input', label: 'OTP / PIN Input', category: 'Forms & Inputs', tag: 'div', supportsMedia: false, defaultText: '4  8  2  9  1  0', stylePatch: { backgroundColor: '#0E1113', borderColor: '#262E34', fontFamily: '"JetBrains Mono", monospace', letterSpacing: 4 } },
  { type: 'rating-stars', label: 'Rating Stars', category: 'Forms & Inputs', tag: 'div', supportsMedia: false, defaultText: '★ ★ ★ ★ ☆  4.0', stylePatch: { backgroundColor: 'transparent', borderStyle: 'none', textColor: '#D4A13E' } },
  { type: 'rich-text', label: 'Rich Text Editor', category: 'Forms & Inputs', tag: 'div', supportsMedia: false, defaultText: 'B  I  U  |  Heading  Link  Code', defaultSubtext: 'Compose structured documentation with live markdown.', stylePatch: { width: '360px', backgroundColor: '#15191C', borderColor: '#262E34', display: 'block', textAlign: 'left' } },

  // Layout & Sections
  { type: 'section', label: 'Section', category: 'Layout & Sections', tag: 'section', supportsMedia: true, defaultText: 'Structured Section', defaultSubtext: 'Consistent horizontal rhythm and calm vertical spacing.', stylePatch: { width: '100%', backgroundColor: '#15191C', borderColor: '#262E34', paddingTop: 32, paddingBottom: 32, paddingLeft: 28, paddingRight: 28, display: 'block', textAlign: 'left' } },
  { type: 'container', label: 'Container', category: 'Layout & Sections', tag: 'div', supportsMedia: false, defaultText: 'Max-Width Container (1200px)', stylePatch: { width: '100%', maxWidth: '520px', backgroundColor: '#15191C', borderColor: '#262E34', paddingTop: 24, paddingBottom: 24 } },
  { type: 'card', label: 'Card', category: 'Layout & Sections', tag: 'div', supportsMedia: true, defaultText: 'Deployment Pipeline', defaultSubtext: 'Automated preview builds triggered on every pull request with strict type verification.', stylePatch: { width: '320px', backgroundColor: '#15191C', borderColor: '#262E34', paddingTop: 20, paddingBottom: 20, paddingLeft: 20, paddingRight: 20, display: 'block', textAlign: 'left' } },
  { type: 'hero-section', label: 'Hero Section', category: 'Layout & Sections', tag: 'section', supportsMedia: true, defaultText: 'Precision software infrastructure.', defaultSubtext: 'Design, verify, and ship production interfaces with deterministic layout control.', stylePatch: { width: '100%', backgroundColor: '#15191C', borderColor: '#262E34', paddingTop: 36, paddingBottom: 36, paddingLeft: 32, paddingRight: 32, display: 'block', textAlign: 'left' } },
  { type: 'pricing-card', label: 'Pricing Card', category: 'Layout & Sections', tag: 'div', supportsMedia: false, defaultText: 'Pro · $24 / month', defaultSubtext: 'Unlimited projects, 5 custom API slots, full framework zip exports, and Git sync.', stylePatch: { width: '280px', backgroundColor: '#15191C', borderColor: '#3F876A', paddingTop: 22, paddingBottom: 22, paddingLeft: 22, paddingRight: 22, display: 'block', textAlign: 'left' } },
  { type: 'feature-grid', label: 'Feature Grid', category: 'Layout & Sections', tag: 'div', supportsMedia: false, defaultText: 'Deterministic Grid', defaultOptions: ['Fast Builds', 'WCAG Audits', 'Git Sync'], stylePatch: { width: '100%', display: 'grid', gridColumns: 3, gap: 12, backgroundColor: '#15191C', borderColor: '#262E34', paddingTop: 18, paddingBottom: 18 } },
  { type: 'testimonial-card', label: 'Testimonial Card', category: 'Layout & Sections', tag: 'blockquote', supportsMedia: true, defaultText: '“Cut our front-end handoff cycle in half.”', defaultSubtext: 'Nikola Petrovic, Staff Engineer at Nordik Systems', stylePatch: { width: '340px', backgroundColor: '#15191C', borderColor: '#262E34', display: 'block', textAlign: 'left', paddingTop: 20, paddingBottom: 20 } },
  { type: 'stats-kpi', label: 'Stats / KPI Card', category: 'Layout & Sections', tag: 'div', supportsMedia: false, defaultText: '99.94% uptime', defaultSubtext: 'Last 30 days · 142ms median response', stylePatch: { width: '240px', backgroundColor: '#15191C', borderColor: '#262E34', display: 'block', textAlign: 'left' } },
  { type: 'accordion', label: 'Accordion', category: 'Layout & Sections', tag: 'details', supportsMedia: false, defaultText: 'How does export work?', defaultSubtext: 'Exports clean framework folders with optional image placement guides.', stylePatch: { width: '340px', backgroundColor: '#15191C', borderColor: '#262E34', display: 'block', textAlign: 'left' } },
  { type: 'modal', label: 'Modal / Dialog', category: 'Layout & Sections', tag: 'dialog', supportsMedia: false, defaultText: 'Confirm Archive', defaultSubtext: 'This project will move to read-only archives.', stylePatch: { width: '340px', backgroundColor: '#15191C', borderColor: '#262E34', display: 'block', textAlign: 'left', paddingTop: 20, paddingBottom: 20 } },
  { type: 'alert', label: 'Alert / Banner', category: 'Layout & Sections', tag: 'div', supportsMedia: false, defaultText: 'All changes synced to local workspace.', stylePatch: { width: '360px', backgroundColor: 'rgba(63,135,106,0.14)', borderColor: 'rgba(63,135,106,0.45)', textColor: '#90D0B4', textAlign: 'left', justifyContent: 'flex-start' } },
  { type: 'toast', label: 'Toast / Snackbar', category: 'Layout & Sections', tag: 'div', supportsMedia: false, defaultText: 'Saved to Component Library', stylePatch: { backgroundColor: '#1C2226', borderColor: '#262E34', textColor: '#F4F6F8' } },
  { type: 'empty-state', label: 'Empty State', category: 'Layout & Sections', tag: 'div', supportsMedia: true, defaultText: 'No components yet', defaultSubtext: 'Create your first element in Element Studio to populate this vault.', stylePatch: { width: '320px', backgroundColor: '#15191C', borderStyle: 'dashed', borderColor: '#262E34', display: 'block', paddingTop: 28, paddingBottom: 28 } },

  // Media & Complex Data
  { type: 'image-frame', label: 'Image Frame', category: 'Media & Complex Data', tag: 'img', supportsMedia: true, defaultText: 'Studio preview image', stylePatch: { width: '280px', height: '160px', paddingTop: 0, paddingBottom: 0, paddingLeft: 0, paddingRight: 0, backgroundColor: '#1C2226', borderColor: '#262E34', overflow: 'hidden' } },
  { type: 'avatar', label: 'Avatar / Group', category: 'Media & Complex Data', tag: 'div', supportsMedia: true, defaultText: 'MP', stylePatch: { width: '48px', height: '48px', radiusTopLeft: 99, radiusTopRight: 99, radiusBottomLeft: 99, radiusBottomRight: 99, paddingTop: 0, paddingBottom: 0, paddingLeft: 0, paddingRight: 0 } },
  { type: 'video-player', label: 'Video Player', category: 'Media & Complex Data', tag: 'div', supportsMedia: true, defaultText: '00:42 / 03:18 · Demo walkthrough', stylePatch: { width: '320px', height: '160px', backgroundColor: '#0E1113', borderColor: '#262E34' } },
  { type: 'audio-player', label: 'Audio Player', category: 'Media & Complex Data', tag: 'div', supportsMedia: true, defaultText: '▶  Release Briefing — 04:12', stylePatch: { width: '300px', backgroundColor: '#15191C', borderColor: '#262E34' } },
  { type: 'carousel', label: 'Slideshow / Carousel', category: 'Media & Complex Data', tag: 'div', supportsMedia: true, defaultText: 'Slide 1 of 3 · Architecture Overview', stylePatch: { width: '340px', height: '140px', backgroundColor: '#15191C', borderColor: '#262E34' } },
  { type: 'map-widget', label: 'Interactive Map Widget', category: 'Media & Complex Data', tag: 'div', supportsMedia: true, defaultText: 'Belgrade HQ · 44.8125° N, 20.4612° E', stylePatch: { width: '320px', height: '150px', backgroundColor: '#182226', borderColor: '#262E34' } },
  { type: 'data-table', label: 'Data Table', category: 'Media & Complex Data', tag: 'div', supportsMedia: false, defaultText: 'Name · Status · Updated', defaultOptions: ['Auth Service · Healthy · 2m', 'API Gateway · Healthy · 5m', 'Worker Pool · Syncing · 1m'], stylePatch: { width: '380px', backgroundColor: '#15191C', borderColor: '#262E34', display: 'block', textAlign: 'left' } },
  { type: 'list-group', label: 'List Group', category: 'Media & Complex Data', tag: 'ul', supportsMedia: false, defaultText: 'Design Tokens', defaultOptions: ['Color Variables', 'Typography Scale', 'Motion Presets'], stylePatch: { width: '260px', backgroundColor: '#15191C', borderColor: '#262E34', display: 'block', textAlign: 'left' } },
  { type: 'progress-bar', label: 'Progress Bar', category: 'Media & Complex Data', tag: 'div', supportsMedia: false, defaultText: '72% complete', stylePatch: { width: '280px', backgroundColor: '#1C2226', borderColor: '#262E34' } },
  { type: 'ring-progress', label: 'Circular Ring Progress', category: 'Media & Complex Data', tag: 'div', supportsMedia: false, defaultText: '84%', stylePatch: { width: '88px', height: '88px', radiusTopLeft: 99, radiusTopRight: 99, radiusBottomLeft: 99, radiusBottomRight: 99, backgroundColor: '#15191C', borderColor: '#3F876A', borderTopWidth: 6, borderRightWidth: 6, borderBottomWidth: 6, borderLeftWidth: 6 } },
  { type: 'spinner', label: 'Spinner', category: 'Media & Complex Data', tag: 'div', supportsMedia: false, defaultText: '', stylePatch: { width: '36px', height: '36px', radiusTopLeft: 99, radiusTopRight: 99, radiusBottomLeft: 99, radiusBottomRight: 99, backgroundColor: 'transparent', borderColor: '#3F876A', borderTopWidth: 3, borderRightWidth: 3, borderBottomWidth: 3, borderLeftWidth: 3, borderStyle: 'solid' } },
  { type: 'skeleton', label: 'Skeleton Loader', category: 'Media & Complex Data', tag: 'div', supportsMedia: false, defaultText: '', stylePatch: { width: '260px', height: '20px', backgroundColor: '#262E34', borderStyle: 'none' } },
  { type: 'timeline', label: 'Timeline', category: 'Media & Complex Data', tag: 'div', supportsMedia: false, defaultText: 'v1.0 Shipped · Dec 2026', stylePatch: { width: '300px', backgroundColor: '#15191C', borderColor: '#262E34', display: 'block', textAlign: 'left' } },
  { type: 'kanban-card', label: 'Kanban Card', category: 'Media & Complex Data', tag: 'div', supportsMedia: true, defaultText: 'Refactor token exporter', defaultSubtext: 'Assigned to Elena · High priority', stylePatch: { width: '260px', backgroundColor: '#15191C', borderColor: '#262E34', display: 'block', textAlign: 'left' } },
  { type: 'calendar-widget', label: 'Calendar Widget', category: 'Media & Complex Data', tag: 'div', supportsMedia: false, defaultText: 'December 2026', stylePatch: { width: '280px', backgroundColor: '#15191C', borderColor: '#262E34', display: 'block' } },
  { type: 'code-block', label: 'Code Block', category: 'Media & Complex Data', tag: 'pre', supportsMedia: false, defaultText: 'export const accent = "#3F876A";', stylePatch: { width: '320px', backgroundColor: '#0E1113', borderColor: '#262E34', fontFamily: '"JetBrains Mono", monospace', fontSize: 12, textAlign: 'left' } },
  { type: 'chart-container', label: 'Chart Container', category: 'Media & Complex Data', tag: 'div', supportsMedia: false, defaultText: 'Quarterly Revenue (Bar)', stylePatch: { width: '340px', height: '160px', backgroundColor: '#15191C', borderColor: '#262E34' } },
  { type: 'chat-bubble', label: 'Chat Bubble', category: 'Media & Complex Data', tag: 'div', supportsMedia: true, defaultText: 'Can we shift the hero CTA alignment left?', stylePatch: { maxWidth: '280px', backgroundColor: '#1C2226', borderColor: '#262E34', textAlign: 'left' } },
];

export const ELEMENT_CATEGORIES: ElementCategory[] = [
  'Actions & Basics',
  'Navigation',
  'Forms & Inputs',
  'Layout & Sections',
  'Media & Complex Data',
];

export function createElementFromCatalog(item: CatalogItem, scope: 'project' | 'global' = 'project', projectId?: string): StudioElement {
  return {
    id: `el-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: item.label.replace(/[^a-zA-Z0-9]/g, ''),
    catalogType: item.type,
    category: item.category,
    tag: item.tag,
    stylingOverride: null,
    styles: {
      ...DEFAULT_ELEMENT_STYLES,
      ...(item.stylePatch || {}),
    },
    content: {
      text: item.defaultText,
      subtext: item.defaultSubtext,
      placeholder: item.defaultPlaceholder,
      options: item.defaultOptions ? [...item.defaultOptions] : undefined,
      ariaLabel: item.label,
      mediaFit: 'cover',
    },
    motion: { ...DEFAULT_MOTION },
    supportsMedia: item.supportsMedia,
    scope,
    projectId,
    updatedAt: new Date().toISOString(),
  };
}

export const STARTER_LIBRARY_ELEMENTS: StudioElement[] = [
  {
    ...createElementFromCatalog(ELEMENT_CATALOG.find((c) => c.type === 'button')!, 'global'),
    id: 'lib-hero-btn',
    name: 'HeroPrimaryBtn',
    styles: {
      ...DEFAULT_ELEMENT_STYLES,
      backgroundColor: '#3F876A',
      hoverBackgroundColor: '#35735A',
      textColor: '#F4F6F8',
      paddingTop: 11,
      paddingBottom: 11,
      paddingLeft: 22,
      paddingRight: 22,
      radiusTopLeft: 6,
      radiusTopRight: 6,
      radiusBottomLeft: 6,
      radiusBottomRight: 6,
    },
    content: { text: 'Start building free', ariaLabel: 'Start building free' },
  },
  {
    ...createElementFromCatalog(ELEMENT_CATALOG.find((c) => c.type === 'card')!, 'global'),
    id: 'lib-feature-card',
    name: 'FeatureMetricCard',
    content: {
      text: 'Zero-latency previews',
      subtext: 'Every style slider, token change, and motion preset renders instantaneously in isolation.',
      ariaLabel: 'Feature metric card',
    },
  },
  {
    ...createElementFromCatalog(ELEMENT_CATALOG.find((c) => c.type === 'navbar')!, 'global'),
    id: 'lib-main-nav',
    name: 'MainNavbar',
    content: {
      text: 'Nordik UI',
      options: ['Features', 'Pricing', 'Docs', 'Changelog'],
      ariaLabel: 'Primary navigation',
    },
  },
  {
    ...createElementFromCatalog(ELEMENT_CATALOG.find((c) => c.type === 'pricing-card')!, 'global'),
    id: 'lib-pricing-pro',
    name: 'PricingProCard',
    content: {
      text: 'Pro Plan · $24 / mo',
      subtext: 'Full IDE access, 5 custom API models, unlimited libraries, and framework .zip exports.',
      ariaLabel: 'Pro plan pricing card',
    },
  },
];

export const STARTER_INSTRUCTIONS: CustomInstruction[] = [
  {
    id: 'inst-a11y',
    title: 'Strict WCAG AA Accessibility',
    content: 'Ensure minimum 4.5:1 text contrast, explicit aria-labels for icon buttons, semantic HTML5 landmarks, and keyboard focus outlines.',
    category: 'Accessibility',
    enabledForAI1: true,
    enabledForAI2: true,
    enabledForAI3: true,
    updatedAt: '2026-12-20T10:00:00Z',
  },
  {
    id: 'inst-responsive',
    title: 'Mobile-First Responsive Grid',
    content: 'Author layouts mobile-first from 375px up through 768px, 1280px, and 1440px without horizontal overflow.',
    category: 'Layout',
    enabledForAI1: false,
    enabledForAI2: true,
    enabledForAI3: true,
    updatedAt: '2026-12-19T14:20:00Z',
  },
  {
    id: 'inst-clean-code',
    title: 'Concise Semantic Naming',
    content: 'Use clean PascalCase component names and descriptive camelCase props; avoid generic wrappers or unnecessary utility bloat.',
    category: 'Architecture',
    enabledForAI1: true,
    enabledForAI2: false,
    enabledForAI3: true,
    updatedAt: '2026-12-18T09:15:00Z',
  },
];

const svgDataUrl = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

export const STARTER_MEDIA_ASSETS: MediaAsset[] = [
  {
    id: 'media-grid-hero',
    name: 'architectural-grid-backdrop.svg',
    folder: 'SVGs',
    mimeType: 'image/svg+xml',
    url: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450"><rect width="800" height="450" fill="#12171A"/><g stroke="#263138" stroke-width="1"><path d="M0 90H800M0 180H800M0 270H800M0 360H800M160 0V450M320 0V450M480 0V450M640 0V450"/></g><circle cx="580" cy="210" r="110" fill="none" stroke="#3F876A" stroke-width="2" stroke-opacity="0.7"/><line x1="420" y1="340" x2="720" y2="90" stroke="#3F876A" stroke-width="1.5" stroke-opacity="0.5"/></svg>`),
    width: 800,
    height: 450,
    sizeBytes: 4120,
    altText: 'Minimal architectural wireframe backdrop in muted sage and slate',
    usageCount: 2,
    createdAt: '2026-12-20T12:00:00Z',
  },
  {
    id: 'media-device-frame',
    name: 'workspace-elevation-study.svg',
    folder: 'Images',
    mimeType: 'image/svg+xml',
    url: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480"><rect width="640" height="480" fill="#15191C"/><rect x="64" y="64" width="512" height="352" rx="10" fill="#1C2226" stroke="#262E34" stroke-width="2"/><rect x="92" y="96" width="120" height="288" rx="6" fill="#15191C" stroke="#262E34"/><rect x="236" y="96" width="312" height="140" rx="6" fill="#12171A" stroke="#3F876A" stroke-opacity="0.6"/><rect x="236" y="256" width="148" height="128" rx="6" fill="#15191C" stroke="#262E34"/><rect x="400" y="256" width="148" height="128" rx="6" fill="#15191C" stroke="#262E34"/></svg>`),
    width: 640,
    height: 480,
    sizeBytes: 3480,
    altText: 'Minimalist workspace panel elevation schematic',
    usageCount: 1,
    createdAt: '2026-12-19T16:40:00Z',
  },
  {
    id: 'media-avatar-mark',
    name: 'monogram-badge.svg',
    folder: 'Icons',
    mimeType: 'image/svg+xml',
    url: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240"><rect width="240" height="240" rx="120" fill="#1C2226"/><circle cx="120" cy="120" r="88" fill="none" stroke="#3F876A" stroke-width="4"/><path d="M88 156V84h34c18 0 30 10 30 25s-12 25-30 25h-22" fill="none" stroke="#F4F6F8" stroke-width="10" stroke-linecap="square"/></svg>`),
    width: 240,
    height: 240,
    sizeBytes: 1840,
    altText: 'Geometric brand monogram icon',
    usageCount: 3,
    createdAt: '2026-12-18T08:30:00Z',
  },
  {
    id: 'media-tokens-ref',
    name: 'design-tokens-reference.json',
    folder: 'Code & Refs',
    mimeType: 'application/json',
    url: 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify({ accent: '#3F876A', surface: '#15191C', border: '#262E34', radius: 6 }, null, 2)),
    sizeBytes: 620,
    altText: 'Starter design tokens JSON configuration',
    usageCount: 1,
    createdAt: '2026-12-17T11:20:00Z',
  },
];

export const STARTER_HOME_HTML = `<div class="min-h-screen bg-[#0E1113] text-[#F4F6F8] font-sans" data-node-id="page-root">
  <header class="flex items-center justify-between px-8 py-4 border-b border-[#262E34] bg-[#15191C]" data-node-id="top-nav">
    <div class="font-bold tracking-tight text-base" data-node-id="brand-mark">Nordik Cloud</div>
    <nav class="hidden md:flex items-center gap-6 text-sm text-[#C7D0D6]" data-node-id="nav-links">
      <a href="#features" class="hover:text-white" data-node-id="nav-features">Features</a>
      <a href="#architecture" class="hover:text-white" data-node-id="nav-arch">Architecture</a>
      <a href="#pricing" class="hover:text-white" data-node-id="nav-pricing">Pricing</a>
      <a href="#docs" class="hover:text-white" data-node-id="nav-docs">Docs</a>
    </nav>
    <button class="px-4 py-2 rounded-md bg-[#3F876A] hover:bg-[#35735A] text-white text-xs font-semibold" data-node-id="nav-cta">Request Access</button>
  </header>

  <main class="max-w-5xl mx-auto px-8 py-14" data-node-id="main-content">
    <section class="grid md:grid-cols-12 gap-10 items-center pb-14 border-b border-[#262E34]" data-node-id="hero-section">
      <div class="md:col-span-7" data-node-id="hero-copy">
        <p class="text-xs font-medium text-[#8C98A1] mb-3" data-node-id="hero-kicker">Infrastructure Release 2026</p>
        <h1 class="text-4xl font-bold tracking-tight leading-tight mb-4" data-node-id="hero-title">Reliable compute orchestration for engineering teams.</h1>
        <p class="text-sm text-[#C7D0D6] leading-relaxed mb-7 max-w-xl" data-node-id="hero-desc">Deploy stateless services, inspect live topology, and keep latency predictable across European and North American regions with zero configuration drift.</p>
        <div class="flex flex-wrap items-center gap-3" data-node-id="hero-actions">
          <button class="px-5 py-2.5 rounded-md bg-[#3F876A] hover:bg-[#35735A] text-white text-sm font-semibold" data-node-id="hero-primary-btn">Create Workspace</button>
          <a href="#architecture" class="px-5 py-2.5 rounded-md border border-[#262E34] bg-[#15191C] text-sm font-medium text-[#F4F6F8]" data-node-id="hero-secondary-btn">Read Architecture</a>
        </div>
      </div>
      <div class="md:col-span-5" data-node-id="hero-panel">
        <div class="rounded-lg border border-[#262E34] bg-[#15191C] p-6" data-node-id="hero-metrics-card">
          <div class="text-xs text-[#8C98A1] mb-4" data-node-id="metrics-label">Regional Throughput (Last 24h)</div>
          <div class="space-y-4" data-node-id="metrics-list">
            <div class="flex items-center justify-between border-b border-[#262E34] pb-3" data-node-id="metric-eu">
              <span class="text-sm text-[#C7D0D6]">eu-central-1</span>
              <span class="text-sm font-mono font-semibold text-[#F4F6F8]">18.4 ms</span>
            </div>
            <div class="flex items-center justify-between border-b border-[#262E34] pb-3" data-node-id="metric-uk">
              <span class="text-sm text-[#C7D0D6]">eu-west-2</span>
              <span class="text-sm font-mono font-semibold text-[#F4F6F8]">21.1 ms</span>
            </div>
            <div class="flex items-center justify-between" data-node-id="metric-us">
              <span class="text-sm text-[#C7D0D6]">us-east-1</span>
              <span class="text-sm font-mono font-semibold text-[#F4F6F8]">64.8 ms</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="features" class="grid md:grid-cols-3 gap-6 py-12 border-b border-[#262E34]" data-node-id="features-grid">
      <div class="rounded-lg border border-[#262E34] bg-[#15191C] p-5" data-node-id="feat-1">
        <h2 class="text-base font-semibold mb-2" data-node-id="feat-1-title">Immutable Rollouts</h2>
        <p class="text-xs text-[#C7D0D6] leading-relaxed" data-node-id="feat-1-body">Version every runtime image and roll back across clusters in under five seconds.</p>
      </div>
      <div class="rounded-lg border border-[#262E34] bg-[#15191C] p-5" data-node-id="feat-2">
        <h2 class="text-base font-semibold mb-2" data-node-id="feat-2-title">Private Networking</h2>
        <p class="text-xs text-[#C7D0D6] leading-relaxed" data-node-id="feat-2-body">Encrypted service mesh links internal workers without exposing public endpoints.</p>
      </div>
      <div class="rounded-lg border border-[#262E34] bg-[#15191C] p-5" data-node-id="feat-3">
        <h2 class="text-base font-semibold mb-2" data-node-id="feat-3-title">Deterministic Billing</h2>
        <p class="text-xs text-[#C7D0D6] leading-relaxed" data-node-id="feat-3-body">Predictable per-node allocation with real-time quota alerts before overages occur.</p>
      </div>
    </section>

    <section id="pricing" class="py-12" data-node-id="pricing-section">
      <h2 class="text-2xl font-bold mb-6" data-node-id="pricing-title">Straightforward pricing</h2>
      <div class="grid md:grid-cols-2 gap-6" data-node-id="pricing-grid">
        <div class="rounded-lg border border-[#262E34] bg-[#15191C] p-6" data-node-id="plan-team">
          <div class="text-sm font-semibold mb-1">Team Cluster</div>
          <div class="text-3xl font-bold font-mono mb-3">$49 <span class="text-xs font-sans font-normal text-[#8C98A1]">/ month</span></div>
          <p class="text-xs text-[#C7D0D6] mb-5">Up to 10 services, automated TLS certificates, and daily encrypted backups.</p>
          <button class="w-full py-2 rounded-md border border-[#262E34] bg-[#1C2226] text-xs font-semibold text-[#F4F6F8]">Select Team</button>
        </div>
        <div class="rounded-lg border border-[#3F876A] bg-[#15191C] p-6" data-node-id="plan-scale">
          <div class="text-sm font-semibold mb-1">Production Scale</div>
          <div class="text-3xl font-bold font-mono mb-3">$149 <span class="text-xs font-sans font-normal text-[#8C98A1]">/ month</span></div>
          <p class="text-xs text-[#C7D0D6] mb-5">Multi-region failover, dedicated VPC peering, and 99.99% uptime SLA.</p>
          <button class="w-full py-2 rounded-md bg-[#3F876A] text-xs font-semibold text-white">Select Scale</button>
        </div>
      </div>
    </section>
  </main>

  <footer class="border-t border-[#262E34] bg-[#15191C] px-8 py-6 text-xs text-[#8C98A1] flex items-center justify-between" data-node-id="site-footer">
    <span data-node-id="footer-copy">© 2026 Nordik Cloud Systems</span>
    <span data-node-id="footer-links">Terms · Privacy · Documentation</span>
  </footer>
</div>`;

export const STARTER_ABOUT_HTML = `<div class="min-h-screen bg-[#0E1113] text-[#F4F6F8] font-sans" data-node-id="about-root">
  <header class="flex items-center justify-between px-8 py-4 border-b border-[#262E34] bg-[#15191C]" data-node-id="about-nav">
    <div class="font-bold text-base">Nordik Cloud</div>
    <nav class="flex items-center gap-6 text-sm text-[#C7D0D6]">
      <a href="/">Home</a>
      <a href="/about" class="text-white font-semibold">About</a>
      <a href="/pricing">Pricing</a>
    </nav>
  </header>
  <main class="max-w-3xl mx-auto px-8 py-16" data-node-id="about-main">
    <h1 class="text-3xl font-bold mb-4" data-node-id="about-title">Engineered for quiet reliability.</h1>
    <p class="text-sm text-[#C7D0D6] leading-relaxed mb-6" data-node-id="about-body">Founded in Belgrade and Stockholm, Nordik Cloud builds predictable developer infrastructure without unnecessary abstraction layers.</p>
    <div class="border border-[#262E34] bg-[#15191C] rounded-lg p-6" data-node-id="about-office">
      <div class="text-sm font-semibold mb-1">European Operations</div>
      <p class="text-xs text-[#8C98A1]">Bulevar Mihajla Pupina 10, 11070 Belgrade, Serbia</p>
    </div>
  </main>
</div>`;

export const STARTER_PRICING_HTML = `<div class="min-h-screen bg-[#0E1113] text-[#F4F6F8] font-sans" data-node-id="pricing-root">
  <header class="flex items-center justify-between px-8 py-4 border-b border-[#262E34] bg-[#15191C]">
    <div class="font-bold text-base">Nordik Cloud</div>
    <span class="text-xs text-[#8C98A1]">Transparent billing</span>
  </header>
  <main class="max-w-4xl mx-auto px-8 py-16">
    <h1 class="text-3xl font-bold mb-3">Plans &amp; Quotas</h1>
    <p class="text-sm text-[#C7D0D6] mb-8">No surprise egress multipliers. Cancel or switch tiers anytime.</p>
    <div class="grid md:grid-cols-3 gap-5">
      <div class="border border-[#262E34] bg-[#15191C] rounded-lg p-5">
        <div class="font-semibold mb-1">Developer</div>
        <div class="text-2xl font-mono font-bold mb-2">$19</div>
        <p class="text-xs text-[#8C98A1]">Single cluster, 2 vCPU, community support.</p>
      </div>
      <div class="border border-[#3F876A] bg-[#15191C] rounded-lg p-5">
        <div class="font-semibold mb-1">Pro</div>
        <div class="text-2xl font-mono font-bold mb-2">$49</div>
        <p class="text-xs text-[#8C98A1]">Multi-service mesh, automated rollbacks.</p>
      </div>
      <div class="border border-[#262E34] bg-[#15191C] rounded-lg p-5">
        <div class="font-semibold mb-1">Enterprise</div>
        <div class="text-2xl font-mono font-bold mb-2">Custom</div>
        <p class="text-xs text-[#8C98A1]">Private VPC, SSO, dedicated engineer.</p>
      </div>
    </div>
  </main>
</div>`;

export const STARTER_PROJECT: Project = {
  id: 'proj-nordik-cloud',
  name: 'Nordik Cloud Web',
  description: 'Marketing site, pricing matrix, and regional latency dashboard for Nordik Cloud.',
  type: 'Website',
  framework: 'Next.js (App Router)',
  language: 'TypeScript',
  styling: 'Tailwind CSS',
  tags: ['Marketing', 'Production', 'SaaS'],
  favorite: true,
  autoSave: true,
  autoSaveInterval: 30,
  saveDestination: 'local',
  breakpoints: [375, 768, 1280, 1440],
  activePageId: 'page-home',
  pages: [
    { id: 'page-home', name: 'Home', route: '/', html: STARTER_HOME_HTML, updatedAt: '2026-12-21T10:15:00Z' },
    { id: 'page-about', name: 'About', route: '/about', html: STARTER_ABOUT_HTML, updatedAt: '2026-12-20T16:40:00Z' },
    { id: 'page-pricing', name: 'Pricing', route: '/pricing', html: STARTER_PRICING_HTML, updatedAt: '2026-12-20T14:20:00Z' },
  ],
  snapshots: [
    {
      id: 'snap-initial',
      label: 'Initial baseline layout',
      createdAt: '2026-12-20T12:00:00Z',
      pages: [
        { id: 'page-home', name: 'Home', route: '/', html: STARTER_HOME_HTML, updatedAt: '2026-12-20T12:00:00Z' },
      ],
    },
  ],
  tokens: {
    primary: '#3F876A',
    accent: '#3F876A',
    surface: '#15191C',
    text: '#F4F6F8',
    fontDisplay: '"Plus Jakarta Sans", sans-serif',
    fontBody: '"Plus Jakarta Sans", sans-serif',
    fontMono: '"JetBrains Mono", monospace',
    radiusBase: 6,
    spacingUnit: 4,
  },
  swatches: {
    recent: ['#3F876A', '#15191C', '#262E34', '#C7D0D6', '#0E1113'],
    favorites: ['#3F876A', '#4B6F99', '#B25D49', '#3B7E8C', '#F4F6F8'],
  },
  aiSlots: {
    ai1: { modelId: 'gemini-helium', scope: 'project', includeComments: true },
    ai2: {
      modelId: 'pulsar-balanced',
      scope: 'project',
      includeComments: true,
      autoFitEnabled: true,
      mutationMode: 'preserve',
    },
    ai3: { modelId: 'pulsar-ui-designer', scope: 'project', includeComments: true },
  },
  git: {
    connected: true,
    provider: 'GitHub',
    repoUrl: 'https://github.com/nordik-systems/nordik-cloud-web',
    branch: 'main',
    branches: ['main', 'staging', 'feat/pricing-refresh'],
    lastSync: '2026-12-21T10:12:00Z',
    files: [
      {
        path: 'src/app/page.tsx',
        status: 'modified',
        staged: true,
        diffBefore: '- <button className="px-4 py-2 bg-emerald-600">Get Access</button>',
        diffAfter: '+ <button className="px-5 py-2.5 bg-[#3F876A]">Create Workspace</button>',
      },
      {
        path: 'src/components/PricingGrid.tsx',
        status: 'added',
        staged: false,
        diffBefore: '',
        diffAfter: '+ export function PricingGrid() { /* 2-column responsive matrix */ }',
      },
      {
        path: 'src/styles/tokens.css',
        status: 'modified',
        staged: false,
        diffBefore: '- --radius-base: 8px;',
        diffAfter: '+ --radius-base: 6px;',
      },
    ],
    commits: [
      {
        hash: 'a94f21c',
        message: 'Refine regional latency table and muted green tokens',
        author: 'Stefan M.',
        timestamp: '2026-12-21 10:10',
        filesCount: 3,
        branch: 'main',
      },
      {
        hash: 'c71d08e',
        message: 'Add responsive pricing comparison section',
        author: 'Elena K.',
        timestamp: '2026-12-20 17:45',
        filesCount: 5,
        branch: 'main',
      },
    ],
  },
  createdAt: '2026-12-18T09:00:00Z',
  updatedAt: '2026-12-21T10:15:00Z',
};

export const STARTER_TEMPLATES: Record<string, string> = {
  blank: `<div class="min-h-screen bg-[#0E1113] text-[#F4F6F8] p-10" data-node-id="canvas-root">\n  <section class="max-w-4xl mx-auto border border-dashed border-[#262E34] rounded-lg p-12 text-center" data-node-id="empty-section">\n    <h1 class="text-xl font-semibold mb-2">Blank Canvas Ready</h1>\n    <p class="text-sm text-[#8C98A1]">Insert elements from Element Studio or use AI Page Composer to assemble this page.</p>\n  </section>\n</div>`,
  hero: STARTER_HOME_HTML,
  dashboard: `<div class="min-h-screen bg-[#0E1113] text-[#F4F6F8] flex" data-node-id="dash-root">\n  <aside class="w-56 border-r border-[#262E34] bg-[#15191C] p-5" data-node-id="dash-sidebar">\n    <div class="font-bold mb-6">Console</div>\n    <nav class="space-y-2 text-sm text-[#C7D0D6]">\n      <div class="px-2 py-1.5 rounded bg-[#1C2226] text-white">Overview</div>\n      <div class="px-2 py-1.5">Deployments</div>\n      <div class="px-2 py-1.5">Logs</div>\n      <div class="px-2 py-1.5">Settings</div>\n    </nav>\n  </aside>\n  <main class="flex-1 p-8" data-node-id="dash-main">\n    <h1 class="text-2xl font-bold mb-6">System Overview</h1>\n    <div class="grid grid-cols-3 gap-4 mb-6">\n      <div class="border border-[#262E34] bg-[#15191C] rounded-lg p-4"><div class="text-xs text-[#8C98A1]">Requests</div><div class="text-2xl font-mono font-bold mt-1">148,290</div></div>\n      <div class="border border-[#262E34] bg-[#15191C] rounded-lg p-4"><div class="text-xs text-[#8C98A1]">Error Rate</div><div class="text-2xl font-mono font-bold mt-1">0.08%</div></div>\n      <div class="border border-[#262E34] bg-[#15191C] rounded-lg p-4"><div class="text-xs text-[#8C98A1]">Uptime</div><div class="text-2xl font-mono font-bold mt-1">99.96%</div></div>\n    </div>\n  </main>\n</div>`,
  landing: `<div class="min-h-screen bg-[#0E1113] text-[#F4F6F8]" data-node-id="landing-root">\n  <header class="px-8 py-4 border-b border-[#262E34] bg-[#15191C] flex justify-between items-center"><span class="font-bold">Brand</span><button class="px-4 py-2 rounded bg-[#3F876A] text-white text-xs font-semibold">Get Started</button></header>\n  <main class="max-w-4xl mx-auto px-8 py-20 text-center">\n    <h1 class="text-4xl font-bold mb-4">Launch with calm precision.</h1>\n    <p class="text-sm text-[#C7D0D6] mb-8 max-w-xl mx-auto">A clean landing skeleton structured for rapid iteration and accessible contrast.</p>\n    <button class="px-6 py-3 rounded-md bg-[#3F876A] text-white text-sm font-semibold">Start Trial</button>\n  </main>\n</div>`,
};
