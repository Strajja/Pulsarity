import type { UILanguage } from '../types/pulsarity';

const DICT: Record<string, { en: string; sr: string }> = {
  overview: { en: 'Overview / Projects', sr: 'Pregled / Projekti' },
  library: { en: 'Component Library', sr: 'Biblioteka komponenti' },
  media: { en: 'Asset & Media Gallery', sr: 'Galerija medija' },
  models: { en: 'AI Models & API Keys', sr: 'AI modeli i API ključevi' },
  instructions: { en: 'Prompt Instructions', sr: 'Biblioteka instrukcija' },
  git: { en: 'Git Repositories', sr: 'Git repozitorijumi' },
  import: { en: 'Import Project', sr: 'Uvezi projekat' },
  tokens: { en: 'Design Tokens', sr: 'Dizajn tokeni' },
  billing: { en: 'Billing & Plan', sr: 'Pretplata i računi' },
  settings: { en: 'Settings', sr: 'Podešavanja' },
  logout: { en: 'Sign Out', sr: 'Odjavi se' },
  newProject: { en: 'Create New Project', sr: 'Novi projekat' },
  elementStudio: { en: 'Element Studio', sr: 'Studio elemenata' },
  splitBuilder: { en: 'Split Builder', sr: 'Podeljeni graditelj' },
  save: { en: 'Save', sr: 'Sačuvaj' },
  cancel: { en: 'Cancel', sr: 'Otkaži' },
  search: { en: 'Search commands, pages, elements...', sr: 'Pretraži komande, stranice, elemente...' },
  themeDark: { en: 'Dark', sr: 'Tamna' },
  themeLight: { en: 'Light', sr: 'Svetla' },
};

export function t(key: string, lang: UILanguage): string {
  const entry = DICT[key];
  if (!entry) return key;
  return entry[lang] ?? entry.en;
}
