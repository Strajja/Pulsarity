import assert from 'node:assert/strict';
import test from 'node:test';
import JSZip from 'jszip';
import type { Project } from '../types/pulsarity';
import { buildExportFiles, buildExportFileTree, generateProjectZip } from './exportService';
import { importService } from './importService';

function makeSampleProject(overrides: Partial<Project> = {}): Project {
  const now = new Date().toISOString();
  return {
    id: 'p-test',
    name: 'Acme Studio',
    description: 'Sample export project',
    type: 'Website',
    framework: 'Next.js (App Router)',
    language: 'TypeScript',
    styling: 'Tailwind CSS',
    tags: [],
    favorite: false,
    autoSave: true,
    autoSaveInterval: 30,
    saveDestination: 'local',
    breakpoints: [375, 768, 1280, 1440],
    activePageId: 'pg-home',
    pages: [
      {
        id: 'pg-home',
        name: 'Home',
        route: '/',
        html: '<section><h1>Hello</h1><img src="/hero.png" alt="Hero visual" /></section>',
        updatedAt: now,
      },
      {
        id: 'pg-about',
        name: 'About',
        route: '/about',
        html: '<section><p>About us</p></section>',
        updatedAt: now,
      },
    ],
    snapshots: [],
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
    swatches: { recent: [], favorites: [] },
    aiSlots: {
      ai1: { modelId: 'gemini-helium', scope: 'project', includeComments: true },
      ai2: { modelId: 'pulsar-balanced', scope: 'project', includeComments: true, autoFitEnabled: true, mutationMode: 'preserve' },
      ai3: { modelId: 'pulsar-ui-designer', scope: 'project', includeComments: true },
    },
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

test('Next.js + TS + Tailwind JSZip export matches file tree preview and respects comments & image guide', async () => {
  const project = makeSampleProject();
  const optsWith = {
    autoOrganize: true,
    includeComments: true,
    includeImageGuide: true,
    insertImageSlotComments: true,
  };
  const tree = buildExportFileTree(project, optsWith);
  const { zip, fileCount } = await generateProjectZip(project, optsWith);
  const buffer = await zip.generateAsync({ type: 'nodebuffer' });
  const reloaded = await JSZip.loadAsync(buffer);
  const zipKeys = Object.keys(reloaded.files).filter((k) => !reloaded.files[k].dir);

  assert.equal(fileCount, tree.length);
  assert.deepEqual(zipKeys.sort(), [...tree].sort());
  assert.ok(reloaded.file('tsconfig.json'));
  assert.ok(reloaded.file('tailwind.config.js'));
  assert.ok(reloaded.file('src/app/page.tsx'));
  assert.ok(reloaded.file('src/app/about/page.tsx'));
  assert.ok(reloaded.file('src/components/PulsarityBlock.tsx'));
  assert.ok(reloaded.file('IMAGE_PLACEMENT_GUIDE.txt'));

  const pageWithComments = await reloaded.file('src/app/page.tsx')!.async('string');
  assert.match(pageWithComments, /Exported by Pulsarity v1\.0/);
  assert.match(pageWithComments, /PULSARITY_IMAGE_SLOT:/);

  const guide = await reloaded.file('IMAGE_PLACEMENT_GUIDE.txt')!.async('string');
  assert.match(guide, /Hero visual/);
  assert.match(guide, /src\/app\/page\.tsx/);

  // Now verify turning comments and image guide OFF
  const filesWithout = buildExportFiles(project, {
    autoOrganize: true,
    includeComments: false,
    includeImageGuide: false,
    insertImageSlotComments: true,
  });
  assert.equal('IMAGE_PLACEMENT_GUIDE.txt' in filesWithout, false);
  assert.doesNotMatch(filesWithout['src/app/page.tsx'], /Exported by Pulsarity v1\.0/);
  assert.doesNotMatch(filesWithout['src/app/page.tsx'], /PULSARITY_IMAGE_SLOT/);
});

test('Vue.js 3 + JavaScript + SCSS export emits .vue files and variables.scss without tsconfig', () => {
  const project = makeSampleProject({
    framework: 'Vue.js 3',
    language: 'JavaScript',
    styling: 'SCSS / Sass',
  });
  const files = buildExportFiles(project, {
    autoOrganize: true,
    includeComments: true,
    includeImageGuide: true,
    insertImageSlotComments: true,
  });
  assert.equal('tsconfig.json' in files, false);
  assert.ok(files['src/views/Home.vue']);
  assert.ok(files['src/components/PulsarityBlock.vue']);
  assert.ok(files['src/styles/variables.scss']);
  assert.match(files['src/styles/variables.scss'], /\$color-primary:/);
  assert.match(files['src/views/Home.vue'], /<!-- PULSARITY_IMAGE_SLOT:/);
});

test('importService parses uploaded HTML/TSX files, detects stack, assigns data-node-id, and auto-names uniquely', () => {
  const scan = importService.analyzeFiles([
    { path: 'next.config.ts', content: 'export default {};' },
    {
      path: 'src/app/page.tsx',
      content: `
        export default function Home() {
          return (
            <div className="bg-[#123456] flex flex-col">
              <header className="px-6 py-4"><span>Nordik Nav</span></header>
              <section className="py-12"><h1>Welcome aboard</h1><button>Start Trial</button></section>
              <footer><span>Copyright 2026</span></footer>
            </div>
          );
        }
      `,
    },
  ]);

  assert.equal(scan.framework, 'Next.js (App Router)');
  assert.equal(scan.language, 'TypeScript');
  assert.equal(scan.styling, 'Tailwind CSS');
  assert.ok(scan.extractedColors.includes('#123456'));
  assert.ok(scan.components.length >= 3);
  assert.match(scan.homeHtml, /data-node-id="/);

  const renamed = importService.autoNameComponents(scan.components);
  const uniqueNames = new Set(renamed.map((c) => c.name));
  assert.equal(uniqueNames.size, renamed.length);
});
