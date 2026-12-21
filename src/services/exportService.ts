import JSZip from 'jszip';
import type { Project, StudioElement } from '../types/pulsarity';
import { ensureDataNodeIds } from '../utils/sanitize';

export interface ExportOptions {
  autoOrganize: boolean;
  includeComments: boolean;
  includeImageGuide: boolean;
  insertImageSlotComments: boolean;
  customTaskNote?: string;
}

export interface ImageSlotRecord {
  filePath: string;
  nodeId: string;
  tag: string;
  alt: string;
  src: string;
  instruction: string;
}

function getPageFilePath(project: Project, page: { name: string; route: string }, autoOrganize: boolean): string {
  const safeName = page.name.replace(/[^a-zA-Z0-9]/g, '') || 'Page';
  const cleanRoute = page.route === '/' ? '' : page.route.replace(/^\/+|\/+$/g, '');
  const isTS = project.language === 'TypeScript' || project.language === 'TSX/JSX';
  const ext = isTS ? 'tsx' : 'jsx';

  if (!autoOrganize || project.framework === 'Vanilla HTML5') {
    return cleanRoute ? `${cleanRoute}.html` : 'index.html';
  }
  if (project.framework.includes('Next.js')) {
    return `src/app/${cleanRoute ? `${cleanRoute}/` : ''}page.${ext}`;
  }
  if (project.framework.includes('Vue')) {
    return `src/views/${safeName}.vue`;
  }
  if (project.framework.includes('Svelte')) {
    return `src/routes/${cleanRoute ? `${cleanRoute}/` : ''}+page.svelte`;
  }
  if (project.framework.includes('Astro')) {
    return `src/pages/${cleanRoute || 'index'}.astro`;
  }
  if (project.framework.includes('Angular')) {
    const slug = safeName.toLowerCase();
    return `src/app/pages/${slug}/${slug}.component.ts`;
  }
  return `src/pages/${safeName}.${ext}`;
}

function getStyleFilePath(project: Project, autoOrganize: boolean): string {
  if (!autoOrganize || project.framework === 'Vanilla HTML5') {
    return 'styles.css';
  }
  if (project.styling === 'SCSS / Sass') {
    return 'src/styles/variables.scss';
  }
  if (project.styling === 'CSS Modules') {
    return 'src/styles/PulsarityBlock.module.css';
  }
  return 'src/styles/variables.css';
}

function getBlockComponentPath(project: Project): string {
  const isTS = project.language === 'TypeScript' || project.language === 'TSX/JSX';
  const ext = isTS ? 'tsx' : 'jsx';
  if (project.framework.includes('Vue')) return 'src/components/PulsarityBlock.vue';
  if (project.framework.includes('Svelte')) return 'src/lib/PulsarityBlock.svelte';
  if (project.framework.includes('Astro')) return 'src/components/PulsarityBlock.astro';
  if (project.framework.includes('Angular')) return 'src/app/components/pulsarity-block.component.ts';
  return `src/components/PulsarityBlock.${ext}`;
}

function injectImageSlotComments(markup: string, format: 'jsx' | 'html'): string {
  return markup.replace(/<img([^>]*?)data-node-id="([^"]+)"([^>]*?)>/gi, (_match, before, id, after) => {
    const marker = format === 'jsx' ? `{/* PULSARITY_IMAGE_SLOT: ${id} */}` : `<!-- PULSARITY_IMAGE_SLOT: ${id} -->`;
    return `${marker}\n<img${before}data-node-id="${id}"${after}>`;
  });
}

export function extractImageSlots(project: Project): ImageSlotRecord[] {
  const slots: ImageSlotRecord[] = [];

  project.pages.forEach((page) => {
    const tagged = ensureDataNodeIds(page.html);
    const filePath = getPageFilePath(project, page, true);

    if (typeof DOMParser !== 'undefined') {
      const parser = new DOMParser();
      const doc = parser.parseFromString(tagged, 'text/html');
      doc.querySelectorAll('img').forEach((img, idx) => {
        const nodeId = img.getAttribute('data-node-id') || `img-${idx + 1}`;
        const alt = img.getAttribute('alt') || 'Image asset';
        const src = img.getAttribute('src') || '(empty)';
        slots.push({
          filePath,
          nodeId,
          tag: '<img>',
          alt,
          src: src.slice(0, 80),
          instruction: `Place local asset in public/assets/${nodeId}.png and update src="/assets/${nodeId}.png" with alt="${alt}".`,
        });
      });
    } else {
      const imgRegex = /<img\b([^>]*)>/gi;
      let match: RegExpExecArray | null;
      let idx = 0;
      while ((match = imgRegex.exec(tagged)) !== null) {
        idx += 1;
        const attrs = match[1];
        const nodeId = /data-node-id="([^"]+)"/i.exec(attrs)?.[1] || `img-${idx}`;
        const alt = /alt="([^"]*)"/i.exec(attrs)?.[1] || 'Image asset';
        const src = /src="([^"]*)"/i.exec(attrs)?.[1] || '(empty)';
        slots.push({
          filePath,
          nodeId,
          tag: '<img>',
          alt,
          src: src.slice(0, 80),
          instruction: `Place local asset in public/assets/${nodeId}.png and update src="/assets/${nodeId}.png" with alt="${alt}".`,
        });
      }
    }
  });

  if (slots.length === 0) {
    slots.push({
      filePath: 'public/assets/',
      nodeId: 'hero-media-slot',
      tag: '<section>',
      alt: 'Primary hero visual',
      src: '(none detected)',
      instruction:
        'No <img> tags were detected on the current pages. Place optional hero/product imagery inside public/assets/ and reference with relative paths like /assets/hero.webp.',
    });
  }

  return slots;
}

export function generateImagePlacementGuideText(project: Project): string {
  const slots = extractImageSlots(project);
  const lines = [
    'PULSARITY IMAGE PLACEMENT GUIDE',
    '================================',
    `Project: ${project.name}`,
    `Stack: ${project.framework} | ${project.language} | ${project.styling}`,
    `Generated: ${new Date().toISOString()}`,
    '',
    'INSTRUCTIONS',
    '------------',
    'Replace or populate each image slot listed below inside your exported project folder.',
    '',
  ];

  slots.forEach((slot, i) => {
    lines.push(`${i + 1}. File: ${slot.filePath}`);
    lines.push(`   Element: ${slot.tag} [data-node-id="${slot.nodeId}"]`);
    lines.push(`   Current src: ${slot.src}`);
    lines.push(`   Alt text: ${slot.alt}`);
    lines.push(`   Action: ${slot.instruction}`);
    lines.push('');
  });

  return lines.join('\n');
}

export function buildTokensCss(project: Project): string {
  const t = project.tokens;
  const tailwindHeader = project.styling === 'Tailwind CSS' ? '@import "tailwindcss";\n\n' : '';
  if (project.styling === 'SCSS / Sass') {
    return `$color-primary: ${t.primary};\n$color-accent: ${t.accent};\n$color-surface: ${t.surface};\n$color-text: ${t.text};\n$font-display: ${t.fontDisplay};\n$font-body: ${t.fontBody};\n$font-mono: ${t.fontMono};\n$radius-base: ${t.radiusBase}px;\n$spacing-unit: ${t.spacingUnit}px;\n\n:root {\n  --color-primary: #{$color-primary};\n  --color-accent: #{$color-accent};\n  --color-surface: #{$color-surface};\n  --color-text: #{$color-text};\n  --font-display: #{$font-display};\n  --font-body: #{$font-body};\n  --font-mono: #{$font-mono};\n  --radius-base: #{$radius-base};\n  --spacing-unit: #{$spacing-unit};\n}\n`;
  }
  return `${tailwindHeader}:root {\n  --color-primary: ${t.primary};\n  --color-accent: ${t.accent};\n  --color-surface: ${t.surface};\n  --color-text: ${t.text};\n  --font-display: ${t.fontDisplay};\n  --font-body: ${t.fontBody};\n  --font-mono: ${t.fontMono};\n  --radius-base: ${t.radiusBase}px;\n  --spacing-unit: ${t.spacingUnit}px;\n}\n`;
}

export function buildStandaloneHtml(project: Project, pageHtml?: string, opts?: Partial<ExportOptions>): string {
  const raw = ensureDataNodeIds(pageHtml ?? project.pages.find((p) => p.id === project.activePageId)?.html ?? '');
  const target =
    opts?.includeImageGuide && opts?.insertImageSlotComments ? injectImageSlotComments(raw, 'html') : raw;
  const comment = opts?.includeComments
    ? `<!-- Exported by Pulsarity v1.0 | ${project.framework} | ${project.language} | ${project.styling} -->\n`
    : '';
  const tailwindTag =
    project.styling === 'Tailwind CSS' ? '  <script src="https://cdn.tailwindcss.com"></script>\n' : '';
  return `${comment}<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${project.name}</title>
${tailwindTag}  <style>
${buildTokensCss(project)}
  </style>
</head>
<body class="bg-[#0E1113] text-[#F4F6F8]">
${target}
</body>
</html>`;
}

function buildPackageJson(project: Project, slug: string): string {
  const isTS = project.language === 'TypeScript' || project.language === 'TSX/JSX';
  const deps: Record<string, string> = {};
  const devDeps: Record<string, string> = {};

  if (project.framework.includes('Next.js')) {
    deps.next = '^15.0.0';
    deps.react = '^19.0.0';
    deps['react-dom'] = '^19.0.0';
  } else if (project.framework.includes('Vue')) {
    deps.vue = '^3.5.0';
    devDeps['@vitejs/plugin-vue'] = '^5.1.0';
    devDeps.vite = '^6.0.0';
  } else if (project.framework.includes('Svelte')) {
    devDeps['@sveltejs/kit'] = '^2.5.0';
    devDeps.svelte = '^5.0.0';
    devDeps.vite = '^6.0.0';
  } else if (project.framework.includes('Astro')) {
    deps.astro = '^5.0.0';
  } else if (project.framework.includes('Angular')) {
    deps['@angular/core'] = '^19.0.0';
    deps['@angular/common'] = '^19.0.0';
  } else if (project.framework !== 'Vanilla HTML5') {
    deps.react = '^19.0.0';
    deps['react-dom'] = '^19.0.0';
    devDeps.vite = '^6.0.0';
  }

  if (project.styling === 'Tailwind CSS') {
    devDeps.tailwindcss = '^4.0.0';
  } else if (project.styling === 'SCSS / Sass') {
    devDeps.sass = '^1.80.0';
  }

  if (isTS && project.framework !== 'Vanilla HTML5') {
    devDeps.typescript = '^5.7.0';
  }

  const scripts = project.framework.includes('Next.js')
    ? { dev: 'next dev', build: 'next build', start: 'next start' }
    : project.framework.includes('Astro')
    ? { dev: 'astro dev', build: 'astro build' }
    : project.framework === 'Vanilla HTML5'
    ? { start: 'npx serve .' }
    : { dev: 'vite', build: 'vite build' };

  return JSON.stringify(
    {
      name: slug,
      private: true,
      version: '1.0.0',
      scripts,
      ...(Object.keys(deps).length > 0 ? { dependencies: deps } : {}),
      ...(Object.keys(devDeps).length > 0 ? { devDependencies: devDeps } : {}),
    },
    null,
    2
  );
}

/**
 * Pure single source of truth for both File Tree Preview and the generated JSZip archive.
 */
export function buildExportFiles(project: Project, opts: ExportOptions): Record<string, string> {
  const files: Record<string, string> = {};
  const slug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pulsarity-project';
  const isTS = project.language === 'TypeScript' || project.language === 'TSX/JSX';
  const isVanilla = project.framework === 'Vanilla HTML5';

  const codeComment = opts.includeComments
    ? `/* Exported by Pulsarity v1.0 | ${project.framework} | ${project.language} | ${project.styling} */\n`
    : '';
  const htmlComment = opts.includeComments
    ? `<!-- Exported by Pulsarity v1.0 | ${project.framework} | ${project.language} | ${project.styling} -->\n`
    : '';

  files['README.md'] = `# ${project.name}\n\n${project.description}\n\n- Framework: ${project.framework}\n- Language: ${project.language}\n- Styling: ${project.styling}\n${
    opts.customTaskNote?.trim() ? `\n## Pre-Export Notes\n${opts.customTaskNote.trim()}\n` : ''
  }`;

  if (opts.autoOrganize && !isVanilla) {
    files['package.json'] = buildPackageJson(project, slug);
    if (isTS) {
      files['tsconfig.json'] = JSON.stringify(
        {
          compilerOptions: {
            target: 'ES2022',
            module: 'ESNext',
            moduleResolution: 'bundler',
            strict: true,
            jsx: project.framework.includes('Vue') ? 'preserve' : 'react-jsx',
            skipLibCheck: true,
            noEmit: true,
          },
          include: ['src'],
        },
        null,
        2
      );
    }

    if (project.styling === 'Tailwind CSS') {
      files['tailwind.config.js'] = `${codeComment}export default {\n  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx,vue,svelte,astro}'],\n  theme: {\n    extend: {\n      colors: {\n        primary: '${project.tokens.primary}',\n        accent: '${project.tokens.accent}',\n      },\n    },\n  },\n  plugins: [],\n};\n`;
    }

    const stylePath = getStyleFilePath(project, true);
    files[stylePath] = codeComment + buildTokensCss(project);
    files['src/styles/tokens.json'] = JSON.stringify(project.tokens, null, 2);
    files['public/assets/.gitkeep'] = '';

    if (project.framework.includes('Next.js')) {
      files[isTS ? 'next.config.ts' : 'next.config.mjs'] = isTS
        ? `${codeComment}import type { NextConfig } from 'next';\nconst nextConfig: NextConfig = {};\nexport default nextConfig;\n`
        : `${codeComment}const nextConfig = {};\nexport default nextConfig;\n`;
      files[`src/app/layout.${isTS ? 'tsx' : 'jsx'}`] = `${codeComment}import '../styles/${stylePath.split('/').pop()}';\nexport default function RootLayout({ children }${
        isTS ? ': { children: React.ReactNode }' : ''
      }) {\n  return (\n    <html lang="en"><body>{children}</body></html>\n  );\n}\n`;
    }

    const blockPath = getBlockComponentPath(project);
    if (project.framework.includes('Vue')) {
      files[blockPath] = `${htmlComment}<template>\n  <div class="pulsarity-block"><slot /></div>\n</template>\n`;
    } else if (project.framework.includes('Svelte')) {
      files[blockPath] = `${htmlComment}<div class="pulsarity-block"><slot /></div>\n`;
    } else if (project.framework.includes('Astro')) {
      files[blockPath] = `---\n${codeComment}---\n<div class="pulsarity-block"><slot /></div>\n`;
    } else if (project.framework.includes('Angular')) {
      files[blockPath] = `${codeComment}import { Component } from '@angular/core';\n\n@Component({\n  selector: 'app-pulsarity-block',\n  standalone: true,\n  template: '<div class="pulsarity-block"><ng-content></ng-content></div>',\n})\nexport class PulsarityBlockComponent {}\n`;
    } else {
      files[blockPath] = `${codeComment}export function PulsarityBlock({ children }${
        isTS ? ': { children?: React.ReactNode }' : ''
      }) {\n  return <div className="pulsarity-block">{children}</div>;\n}\n`;
    }

    project.pages.forEach((p) => {
      const safeName = p.name.replace(/[^a-zA-Z0-9]/g, '') || 'Page';
      let markup = ensureDataNodeIds(p.html);
      const isHtmlTemplate =
        project.framework.includes('Vue') ||
        project.framework.includes('Svelte') ||
        project.framework.includes('Astro') ||
        project.framework.includes('Angular');

      if (opts.includeImageGuide && opts.insertImageSlotComments) {
        markup = injectImageSlotComments(markup, isHtmlTemplate ? 'html' : 'jsx');
      }

      const filePath = getPageFilePath(project, p, true);
      if (project.framework.includes('Vue')) {
        files[filePath] = `${htmlComment}<template>\n${markup}\n</template>\n<script${
          isTS ? ' lang="ts"' : ''
        } setup>\n</script>\n`;
      } else if (project.framework.includes('Svelte')) {
        files[filePath] = `${htmlComment}<script${isTS ? ' lang="ts"' : ''}>\n</script>\n\n${markup}\n`;
      } else if (project.framework.includes('Astro')) {
        files[filePath] = `---\n${codeComment}---\n${markup}\n`;
      } else if (project.framework.includes('Angular')) {
        files[filePath] = `${codeComment}import { Component } from '@angular/core';\n\n@Component({\n  selector: 'app-${safeName.toLowerCase()}',\n  standalone: true,\n  template: \`${markup.replace(/`/g, '\\`')}\`,\n})\nexport class ${safeName}Component {}\n`;
      } else {
        files[filePath] = `${codeComment}export default function ${safeName}Page() {\n  return (\n    <div dangerouslySetInnerHTML={{ __html: ${JSON.stringify(markup)} }} />\n  );\n}\n`;
      }
    });
  } else {
    files['package.json'] = buildPackageJson(project, slug);
    files['styles.css'] = codeComment + buildTokensCss(project);
    files['tokens.json'] = JSON.stringify(project.tokens, null, 2);
    project.pages.forEach((p) => {
      const filePath = getPageFilePath(project, p, false);
      files[filePath] = buildStandaloneHtml(project, p.html, opts);
    });
  }

  if (opts.includeImageGuide) {
    files['IMAGE_PLACEMENT_GUIDE.txt'] = generateImagePlacementGuideText(project);
  }

  return files;
}

export function buildExportFileTree(project: Project, opts: ExportOptions): string[] {
  return Object.keys(buildExportFiles(project, opts));
}

export async function generateProjectZip(project: Project, opts: ExportOptions): Promise<{ zip: JSZip; fileCount: number }> {
  const zip = new JSZip();
  const files = buildExportFiles(project, opts);
  for (const [path, content] of Object.entries(files)) {
    zip.file(path, content);
  }
  return { zip, fileCount: Object.keys(files).length };
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const exportService = {
  downloadTextFile(content: string, filename: string, mime = 'text/plain;charset=utf-8'): void {
    const blob = new Blob([content], { type: mime });
    triggerBlobDownload(blob, filename);
  },

  downloadImageGuide(project: Project): void {
    const txt = generateImagePlacementGuideText(project);
    const slug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    this.downloadTextFile(txt, `${slug}-image-placement-guide.txt`);
  },

  downloadStandaloneHtml(project: Project): void {
    const html = buildStandaloneHtml(project, undefined, { includeComments: true });
    const slug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    this.downloadTextFile(html, `${slug}.html`, 'text/html;charset=utf-8');
  },

  downloadTokensJson(project: Project): void {
    const slug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    this.downloadTextFile(JSON.stringify(project.tokens, null, 2), `${slug}-tokens.json`, 'application/json');
  },

  downloadTokensCss(project: Project): void {
    const slug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    this.downloadTextFile(buildTokensCss(project), `${slug}-variables.css`, 'text/css');
  },

  downloadLibraryBackup(elements: StudioElement[]): void {
    this.downloadTextFile(JSON.stringify(elements, null, 2), 'pulsarity-component-library.json', 'application/json');
  },

  async downloadProjectZip(project: Project, opts: ExportOptions): Promise<number> {
    const slug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pulsarity-project';
    const { zip, fileCount } = await generateProjectZip(project, opts);
    const blob = await zip.generateAsync({ type: 'blob' });
    triggerBlobDownload(blob, `${slug}-pulsarity-export.zip`);
    return fileCount;
  },
};
