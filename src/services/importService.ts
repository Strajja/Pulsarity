import JSZip from 'jszip';
import type { ElementCategory, FrameworkType, LanguageType, StylingEngine } from '../types/pulsarity';
import { ensureDataNodeIds } from '../utils/sanitize';

export interface ImportedFileEntry {
  path: string;
  content: string;
}

export interface DetectedComponent {
  id: string;
  originalName: string;
  name: string;
  type: string;
  category: ElementCategory;
  keep: boolean;
  htmlSnippet: string;
}

export interface ImportScanResult {
  framework: FrameworkType;
  language: LanguageType;
  styling: StylingEngine;
  entryFiles: string[];
  routes: string[];
  extractedColors: string[];
  extractedFonts: string[];
  components: DetectedComponent[];
  homeHtml: string;
}

function toPascalCase(raw: string): string {
  const words = raw
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'CustomBlock';
  return words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join('')
    .slice(0, 28);
}

function extractTextSnippet(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
}

function inferCategory(type: string): ElementCategory {
  if (type === 'Navbar' || type === 'Footer') return 'Navigation';
  if (type === 'Button') return 'Actions & Basics';
  if (type === 'Form') return 'Forms & Inputs';
  return 'Layout & Sections';
}

function extractComponentsFromMarkup(source: string, prefix: string): DetectedComponent[] {
  const found: DetectedComponent[] = [];
  const rules: Array<{ type: string; regex: RegExp }> = [
    { type: 'Navbar', regex: /<(header|nav)\b[\s\S]*?<\/\1>/gi },
    { type: 'Hero', regex: /<section\b[\s\S]*?<\/section>/gi },
    { type: 'Card', regex: /<article\b[\s\S]*?<\/article>/gi },
    { type: 'Form', regex: /<form\b[\s\S]*?<\/form>/gi },
    { type: 'Footer', regex: /<footer\b[\s\S]*?<\/footer>/gi },
    { type: 'Button', regex: /<button\b[\s\S]*?<\/button>/gi },
  ];

  const seenSnippets = new Set<string>();
  let counter = 0;

  for (const rule of rules) {
    let match: RegExpExecArray | null;
    while ((match = rule.regex.exec(source)) !== null && found.length < 12) {
      const snippet = match[0].trim();
      const fingerprint = snippet.slice(0, 90);
      if (snippet.length < 16 || seenSnippets.has(fingerprint)) continue;
      seenSnippets.add(fingerprint);
      counter += 1;

      const textHint = extractTextSnippet(snippet);
      const isHero = rule.type === 'Hero' && /<h1\b/i.test(snippet);
      const finalType = rule.type === 'Hero' && !isHero ? 'Section' : rule.type;
      const baseName = textHint ? toPascalCase(textHint.split(' ').slice(0, 2).join(' ')) : finalType;
      found.push({
        id: `${prefix}-${counter}`,
        originalName: `${finalType.toLowerCase()}_${counter}`,
        name: baseName === 'CustomBlock' ? `${finalType}${counter}` : baseName,
        type: finalType,
        category: inferCategory(finalType),
        keep: true,
        htmlSnippet: ensureDataNodeIds(snippet.replace(/className=/g, 'class=')),
      });
    }
  }

  return found;
}

function extractReactComponentNames(files: ImportedFileEntry[]): DetectedComponent[] {
  const found: DetectedComponent[] = [];
  const seenNames = new Set<string>();

  for (const file of files) {
    if (!/\.(tsx|jsx)$/i.test(file.path)) continue;
    const regex = /export\s+(?:default\s+)?function\s+([A-Z][A-Za-z0-9_]*)\s*\(/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(file.content)) !== null && found.length < 10) {
      const name = match[1];
      if (seenNames.has(name)) continue;
      seenNames.add(name);
      const lower = name.toLowerCase();
      const type = lower.includes('nav') || lower.includes('header')
        ? 'Navbar'
        : lower.includes('hero')
        ? 'Hero'
        : lower.includes('btn') || lower.includes('button')
        ? 'Button'
        : lower.includes('form')
        ? 'Form'
        : lower.includes('footer')
        ? 'Footer'
        : lower.includes('card')
        ? 'Card'
        : 'Section';

      const jsxMatch = /return\s*\(\s*([\s\S]*?)\s*\);/.exec(file.content.slice(match.index));
      const rawHtml = jsxMatch
        ? jsxMatch[1].replace(/className=/g, 'class=').replace(/\{[^}]*\}/g, '').trim()
        : `<section class="p-6 rounded-lg border border-[#262E34] bg-[#15191C]"><h3 class="font-semibold">${name}</h3><p class="text-xs text-[#8C98A1]">Extracted from ${file.path}</p></section>`;

      found.push({
        id: `imp-react-${found.length + 1}`,
        originalName: name,
        name,
        type,
        category: inferCategory(type),
        keep: true,
        htmlSnippet: ensureDataNodeIds(rawHtml),
      });
    }
  }
  return found;
}

export const importService = {
  async readZipFile(file: File): Promise<ImportedFileEntry[]> {
    const zip = await JSZip.loadAsync(file);
    const entries: ImportedFileEntry[] = [];
    const keys = Object.keys(zip.files).slice(0, 80);
    for (const key of keys) {
      const item = zip.files[key];
      if (item.dir) continue;
      if (/\.(tsx|jsx|ts|js|html|css|scss|json|vue|svelte|astro)$/i.test(key)) {
        const content = await item.async('string');
        entries.push({ path: key, content: content.slice(0, 20000) });
      }
    }
    return entries;
  },

  async readFileList(files: FileList): Promise<ImportedFileEntry[]> {
    const entries: ImportedFileEntry[] = [];
    for (const file of Array.from(files).slice(0, 60)) {
      const relPath = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
      if (/\.(tsx|jsx|ts|js|html|css|scss|json|vue|svelte|astro)$/i.test(relPath)) {
        const content = await file.text();
        entries.push({ path: relPath, content: content.slice(0, 20000) });
      }
    }
    return entries;
  },

  analyzeFiles(files: ImportedFileEntry[]): ImportScanResult {
    const paths = files.map((f) => f.path.toLowerCase());
    const joined = files.map((f) => f.content).join('\n');

    let framework: FrameworkType = 'React';
    if (paths.some((p) => p.includes('next.config')) || joined.includes('"next"')) framework = 'Next.js (App Router)';
    else if (paths.some((p) => p.endsWith('.vue'))) framework = 'Vue.js 3';
    else if (paths.some((p) => p.endsWith('.svelte'))) framework = 'SvelteKit';
    else if (paths.some((p) => p.endsWith('.astro'))) framework = 'Astro';
    else if (paths.every((p) => p.endsWith('.html') || p.endsWith('.css'))) framework = 'Vanilla HTML5';

    const language: LanguageType = paths.some((p) => p.endsWith('.ts') || p.endsWith('.tsx'))
      ? 'TypeScript'
      : 'JavaScript';

    let styling: StylingEngine = 'Pure CSS';
    if (joined.includes('tailwindcss') || /(?:class|className)="[^"]*\b(flex|grid|px-|py-|bg-)\b/.test(joined)) {
      styling = 'Tailwind CSS';
    } else if (joined.includes('bootstrap')) {
      styling = 'Bootstrap 5';
    } else if (paths.some((p) => p.endsWith('.scss'))) {
      styling = 'SCSS / Sass';
    } else if (paths.some((p) => p.endsWith('.module.css'))) {
      styling = 'CSS Modules';
    }

    const hexMatches = Array.from(new Set(joined.match(/#[0-9a-fA-F]{6}\b/g) || [])).slice(0, 6);
    const extractedColors = hexMatches.length > 0 ? hexMatches : ['#3F876A', '#15191C', '#262E34', '#F4F6F8'];

    const fontMatch = joined.match(/font-family:\s*([^;}{]+)/i);
    const extractedFonts = fontMatch ? [fontMatch[1].trim().slice(0, 40)] : ['Plus Jakarta Sans', 'JetBrains Mono'];

    const routes = files
      .filter((f) => /page\.|index\.html|routes?\//i.test(f.path))
      .map((f) => {
        const cleaned = f.path
          .replace(/^.*(pages|app|routes)\//i, '')
          .replace(/\/?(page|index|\+page)\.(tsx|jsx|html|svelte|astro|vue)$/i, '');
        return cleaned ? `/${cleaned.replace(/^\/+/, '')}` : '/';
      })
      .slice(0, 6);

    let detected = extractComponentsFromMarkup(joined, 'imp');
    if (detected.length === 0) {
      detected = extractReactComponentNames(files);
    }
    if (detected.length === 0) {
      detected = [
        {
          id: 'imp-fallback-1',
          originalName: 'main_content',
          name: 'MainContentSection',
          type: 'Section',
          category: 'Layout & Sections',
          keep: true,
          htmlSnippet: ensureDataNodeIds(
            '<section class="px-8 py-12"><h1 class="text-3xl font-bold mb-3">Imported Project Canvas</h1><p class="text-sm text-[#C7D0D6]">Ready to edit inside Pulsarity Element Studio and Split Builder.</p></section>'
          ),
        },
      ];
    }

    const htmlFile = files.find((f) => f.path.toLowerCase().endsWith('.html'));
    const rawHome = htmlFile
      ? htmlFile.content.replace(/^[\s\S]*<body[^>]*>/i, '').replace(/<\/body>[\s\S]*$/i, '').trim()
      : `<div class="min-h-screen bg-[#0E1113] text-[#F4F6F8]">\n${detected.map((d) => d.htmlSnippet).join('\n')}\n</div>`;

    return {
      framework,
      language,
      styling,
      entryFiles: files.slice(0, 6).map((f) => f.path),
      routes: routes.length > 0 ? Array.from(new Set(routes)) : ['/'],
      extractedColors,
      extractedFonts,
      components: detected,
      homeHtml: ensureDataNodeIds(rawHome || detected.map((d) => d.htmlSnippet).join('\n')),
    };
  },

  autoNameComponents(list: DetectedComponent[]): DetectedComponent[] {
    const map: Record<string, string> = {
      Navbar: 'PrimaryNavbar',
      Hero: 'MainHeroSection',
      Section: 'ContentSection',
      Button: 'ActionPrimaryBtn',
      Card: 'ContentInfoCard',
      Form: 'UserInputForm',
      Footer: 'GlobalSiteFooter',
    };
    const used = new Set<string>();
    return list.map((c, idx) => {
      const hint = extractTextSnippet(c.htmlSnippet);
      const semantic = hint ? toPascalCase(hint.split(' ').slice(0, 2).join(' ')) : '';
      let candidate =
        semantic && semantic !== 'CustomBlock' && semantic.length >= 4
          ? `${semantic}${c.type}`
          : map[c.type] || `${c.type.replace(/[^a-zA-Z]/g, '')}Block${idx + 1}`;
      let suffix = 2;
      while (used.has(candidate)) {
        candidate = `${map[c.type] || 'Block'}${suffix}`;
        suffix += 1;
      }
      used.add(candidate);
      return { ...c, name: candidate };
    });
  },
};
