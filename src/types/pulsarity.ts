export type ThemeMode = 'dark' | 'light';
export type TextColorMode = 'auto' | 'white' | 'black';
export type UILanguage = 'en' | 'sr';

export type ProjectType =
  | 'Website'
  | 'Web Application'
  | 'SaaS Dashboard'
  | 'E-commerce Storefront'
  | 'Landing Page'
  | 'Portfolio'
  | 'Blog / Content Site'
  | 'Admin Panel'
  | 'Documentation Site'
  | 'Web Service / API Dashboard'
  | 'Mobile-First PWA'
  | 'Email Template';

export type FrameworkType =
  | 'React'
  | 'Next.js (App Router)'
  | 'Vue.js 3'
  | 'Nuxt'
  | 'SvelteKit'
  | 'Angular'
  | 'Astro'
  | 'SolidJS'
  | 'Vanilla HTML5';

export type LanguageType = 'TypeScript' | 'JavaScript' | 'TSX/JSX';

export type StylingEngine =
  | 'Tailwind CSS'
  | 'Bootstrap 5'
  | 'Pure CSS'
  | 'CSS Modules'
  | 'SCSS / Sass'
  | 'Styled Components'
  | 'Unstyled Semantic';

export type WorkspaceMode = 'studio' | 'split';

export type DashboardSection =
  | 'overview'
  | 'library'
  | 'media'
  | 'models'
  | 'instructions'
  | 'git'
  | 'import'
  | 'tokens'
  | 'billing'
  | 'settings';

export type SubscriptionPlanId = 'starter' | 'pro' | 'studio' | 'enterprise';

export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  dateOfBirth: string;
  company?: string;
  role?: string;
  country: string;
  city: string;
  street: string;
  postalCode: string;
  planId: SubscriptionPlanId;
  billingCycle: 'monthly' | 'annual';
  twoFactorEnabled: boolean;
  isDemo: boolean;
  createdAt: string;
}

export interface AccentPreset {
  id: string;
  name: string;
  hex: string;
  hoverHex: string;
}

export interface UserPreferences {
  theme: ThemeMode;
  textColorMode: TextColorMode;
  accentHex: string;
  fontScale: number;
  language: UILanguage;
  defaultAutoSave: boolean;
  defaultAutoSaveInterval: number; // seconds
}

export type ElementCategory =
  | 'Actions & Basics'
  | 'Navigation'
  | 'Forms & Inputs'
  | 'Layout & Sections'
  | 'Media & Complex Data';

export type InteractiveState =
  | 'default'
  | 'hover'
  | 'active'
  | 'focus'
  | 'disabled'
  | 'loading'
  | 'error';

export type GradientType = 'solid' | 'linear' | 'radial' | 'conic';

export interface GradientStop {
  id: string;
  color: string;
  position: number;
}

export interface BoxShadowLayer {
  id: string;
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: string;
  inset: boolean;
}

export interface ElementStyles {
  // Colors & Background
  backgroundColor: string;
  backgroundType: GradientType;
  gradientAngle: number;
  gradientStops: GradientStop[];
  textColor: string;
  borderColor: string;
  outlineColor: string;
  iconColor: string;
  hoverBackgroundColor: string;
  hoverTextColor: string;

  // Borders & Outline
  borderStyle: 'none' | 'solid' | 'dashed' | 'dotted' | 'double';
  borderTopWidth: number;
  borderRightWidth: number;
  borderBottomWidth: number;
  borderLeftWidth: number;
  borderLinked: boolean;
  outlineWidth: number;
  outlineStyle: 'none' | 'solid' | 'dashed' | 'dotted';
  outlineOffset: number;
  radiusTopLeft: number;
  radiusTopRight: number;
  radiusBottomRight: number;
  radiusBottomLeft: number;
  radiusLinked: boolean;
  radiusUnit: 'px' | '%' | 'rem';

  // Effects & Visibility
  shadows: BoxShadowLayer[];
  backdropBlur: number;
  brightness: number;
  contrast: number;
  saturate: number;
  grayscale: number;
  filterBlur: number;
  opacity: number;
  cursor: string;
  visibility: 'visible' | 'hidden' | 'none';
  hideMobile: boolean;
  hideTablet: boolean;
  hideDesktop: boolean;

  // Box Model & Layout
  paddingTop: number;
  paddingRight: number;
  paddingBottom: number;
  paddingLeft: number;
  paddingLinked: boolean;
  marginTop: number;
  marginRight: number;
  marginBottom: number;
  marginLeft: number;
  marginLinked: boolean;
  width: string;
  minWidth: string;
  maxWidth: string;
  height: string;
  minHeight: string;
  maxHeight: string;
  display: 'block' | 'inline-block' | 'flex' | 'inline-flex' | 'grid' | 'none';
  flexDirection: 'row' | 'column' | 'row-reverse' | 'column-reverse';
  justifyContent: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around';
  alignItems: 'stretch' | 'flex-start' | 'center' | 'flex-end';
  flexWrap: 'nowrap' | 'wrap';
  gap: number;
  gridColumns: number;
  position: 'static' | 'relative' | 'absolute' | 'fixed' | 'sticky';
  top: string;
  right: string;
  bottom: string;
  left: string;
  zIndex: number;
  overflow: 'visible' | 'hidden' | 'scroll' | 'auto';

  // Typography
  fontFamily: string;
  fontWeight: number;
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
  textAlign: 'left' | 'center' | 'right' | 'justify';
  textTransform: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
  textDecoration: 'none' | 'underline' | 'line-through';
  textShadow: string;
  truncate: boolean;
}

export interface ElementContent {
  text: string;
  subtext?: string;
  placeholder?: string;
  label?: string;
  options?: string[];
  href?: string;
  target?: '_self' | '_blank';
  htmlId?: string;
  className?: string;
  nameAttr?: string;
  ariaLabel?: string;
  role?: string;
  dataAttr?: string;
  disabled?: boolean;
  required?: boolean;
  mediaUrl?: string;
  mediaAlt?: string;
  mediaFit?: 'cover' | 'contain' | 'fill';
  mediaPosition?: string;
  aspectRatio?: string;
  iconName?: string;
  value?: number;
}

export type AnimationCategory = 'none' | 'entrance' | 'emphasis' | 'continuous' | 'hover';

export interface ElementMotion {
  category: AnimationCategory;
  preset: string;
  scrollReveal: boolean;
  durationMs: number;
  delayMs: number;
  easing: string;
  cubicBezier: [number, number, number, number];
  iterationCount: '1' | '2' | '3' | '5' | 'infinite';
  direction: 'normal' | 'reverse' | 'alternate' | 'alternate-reverse';
  fillMode: 'none' | 'forwards' | 'backwards' | 'both';
  transformOrigin: string;
  customKeyframes: string;
}

export interface StudioElement {
  id: string;
  name: string;
  catalogType: string;
  category: ElementCategory;
  tag: string;
  stylingOverride: StylingEngine | null;
  styles: ElementStyles;
  content: ElementContent;
  motion: ElementMotion;
  supportsMedia: boolean;
  customHtmlOverride?: string;
  scope: 'project' | 'global';
  projectId?: string;
  updatedAt: string;
}

export interface ProjectPage {
  id: string;
  name: string;
  route: string;
  html: string;
  updatedAt: string;
}

export interface ProjectSnapshot {
  id: string;
  label: string;
  createdAt: string;
  pages: ProjectPage[];
}

export interface ColorSwatchMemory {
  recent: string[];
  favorites: string[];
}

export interface DesignTokens {
  primary: string;
  accent: string;
  surface: string;
  text: string;
  fontDisplay: string;
  fontBody: string;
  fontMono: string;
  radiusBase: number;
  spacingUnit: number;
}

export interface AIModelConfig {
  id: string;
  name: string;
  provider:
    | 'Pulsarity Built-in'
    | 'OpenAI'
    | 'Anthropic'
    | 'Google Gemini'
    | 'Groq'
    | 'Mistral'
    | 'OpenRouter'
    | 'Ollama/Local'
    | 'Custom OpenAI-Compatible';
  modelId: string;
  baseUrl?: string;
  apiKey?: string;
  isBuiltIn: boolean;
  description?: string;
  speedTag?: string;
}

export interface CustomInstruction {
  id: string;
  title: string;
  content: string;
  category: string;
  enabledForAI1: boolean;
  enabledForAI2: boolean;
  enabledForAI3: boolean;
  isProtected?: boolean;
  updatedAt: string;
}

export type AISlotId = 'ai1' | 'ai2' | 'ai3';

export interface AISlotSettings {
  modelId: string;
  scope: 'project' | 'global';
  includeComments: boolean;
  autoFitEnabled?: boolean; // AI #2 protected toggleable rule
  mutationMode?: 'preserve' | 'adapt'; // AI #2 mutation guard
}

export type MediaFolder =
  | 'Images'
  | 'Icons'
  | 'SVGs'
  | 'Videos'
  | 'Audio'
  | 'Code & Refs'
  | 'Generated';

export interface MediaAsset {
  id: string;
  name: string;
  folder: MediaFolder;
  mimeType: string;
  url: string;
  width?: number;
  height?: number;
  sizeBytes: number;
  altText: string;
  usageCount: number;
  createdAt: string;
}

export interface GitFileStatus {
  path: string;
  status: 'modified' | 'added' | 'deleted' | 'untracked';
  staged: boolean;
  diffBefore: string;
  diffAfter: string;
}

export interface GitCommit {
  hash: string;
  message: string;
  author: string;
  timestamp: string;
  filesCount: number;
  branch: string;
}

export interface GitRepoState {
  connected: boolean;
  provider: 'GitHub' | 'GitLab' | 'Bitbucket' | 'Custom Git URL';
  repoUrl: string;
  branch: string;
  branches: string[];
  token?: string;
  files: GitFileStatus[];
  commits: GitCommit[];
  lastSync?: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  type: ProjectType;
  framework: FrameworkType;
  language: LanguageType;
  backendHint?: string;
  styling: StylingEngine;
  tags: string[];
  favorite: boolean;
  autoSave: boolean;
  autoSaveInterval: number;
  saveDestination: 'local' | 'cloud' | 'git';
  breakpoints: number[];
  pages: ProjectPage[];
  activePageId: string;
  snapshots: ProjectSnapshot[];
  tokens: DesignTokens;
  swatches: ColorSwatchMemory;
  aiSlots: Record<AISlotId, AISlotSettings>;
  git?: GitRepoState;
  createdAt: string;
  updatedAt: string;
}

export interface AuditIssue {
  id: string;
  severity: 'error' | 'warning' | 'info';
  title: string;
  detail: string;
  nodeId?: string;
  tag?: string;
}

export interface DOMNodeSummary {
  nodeId: string;
  tag: string;
  idAttr: string;
  className: string;
  textPreview: string;
  children: DOMNodeSummary[];
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'info' | 'success' | 'warning' | 'error';
}

export interface NotificationItem {
  id: string;
  title: string;
  time: string;
  read: boolean;
}
