export type UiThemeId =
  | 'editorial'
  | 'technical'
  | 'warm'
  | 'elegant-dark'
  | 'vibrant';

export interface UiThemeOption {
  id: UiThemeId;
  name: string;
  subtitle: string;
  mode: 'Light' | 'Dark';
  fontLabel: string;
  swatches: {
    canvas: string;
    surface: string;
    border: string;
    accent: string;
    secondary: string;
  };
  cssVars: Record<string, string>;
}

export const UI_THEMES: UiThemeOption[] = [
  {
    id: 'editorial',
    name: 'Editorial & Refined',
    subtitle: 'Serif fonts, generous whitespace, clean light background',
    mode: 'Light',
    fontLabel: 'Playfair Display + Source Serif 4',
    swatches: {
      canvas: '#FAF9F6',
      surface: '#FFFFFF',
      border: '#E4E0D8',
      accent: '#1E3A8A',
      secondary: '#7C2D12',
    },
    cssVars: {
      '--kbt-bg-canvas': '#faf9f6',
      '--kbt-bg-surface': '#ffffff',
      '--kbt-bg-elevated': '#f3f1ec',
      '--kbt-text-primary': '#18181b',
      '--kbt-text-secondary': '#3f3f46',
      '--kbt-text-muted': '#71717a',
      '--kbt-border': '#e4e0d8',
      '--kbt-accent': '#1e3a8a',
      '--kbt-accent-secondary': '#7c2d12',
      '--kbt-accent-soft': 'rgba(30, 58, 138, 0.08)',
      '--kbt-font-display': "'Playfair Display', Georgia, serif",
      '--kbt-font-sans': "'Source Serif 4', Georgia, serif",
      '--kbt-font-mono': "'JetBrains Mono', ui-monospace, monospace",
      '--kbt-radius-card': '0.5rem',
      '--kbt-radius-btn': '0.375rem',
    },
  },
  {
    id: 'technical',
    name: 'Technical & Systematic',
    subtitle: 'Monospace fonts, high-density, visible grid borders',
    mode: 'Dark',
    fontLabel: 'JetBrains Mono + IBM Plex Mono',
    swatches: {
      canvas: '#070B12',
      surface: '#0C121E',
      border: '#26354D',
      accent: '#38BDF8',
      secondary: '#22D3EE',
    },
    cssVars: {
      '--kbt-bg-canvas': '#070b12',
      '--kbt-bg-surface': '#0c121e',
      '--kbt-bg-elevated': '#131c2e',
      '--kbt-text-primary': '#e2e8f0',
      '--kbt-text-secondary': '#94a3b8',
      '--kbt-text-muted': '#64748b',
      '--kbt-border': '#26354d',
      '--kbt-accent': '#38bdf8',
      '--kbt-accent-secondary': '#22d3ee',
      '--kbt-accent-soft': 'rgba(56, 189, 248, 0.12)',
      '--kbt-font-display': "'JetBrains Mono', 'IBM Plex Mono', monospace",
      '--kbt-font-sans': "'IBM Plex Mono', 'JetBrains Mono', monospace",
      '--kbt-font-mono': "'JetBrains Mono', 'IBM Plex Mono', monospace",
      '--kbt-radius-card': '0.25rem',
      '--kbt-radius-btn': '0.25rem',
    },
  },
  {
    id: 'warm',
    name: 'Warm & Approachable',
    subtitle: 'Pastel cards, rounded pill buttons, soft corners',
    mode: 'Light',
    fontLabel: 'Plus Jakarta Sans + DM Sans',
    swatches: {
      canvas: '#FDFBF7',
      surface: '#FFF8F0',
      border: '#FED7AA',
      accent: '#EA580C',
      secondary: '#9333EA',
    },
    cssVars: {
      '--kbt-bg-canvas': '#fdfbf7',
      '--kbt-bg-surface': '#fff8f0',
      '--kbt-bg-elevated': '#ffedd5',
      '--kbt-text-primary': '#292524',
      '--kbt-text-secondary': '#57534e',
      '--kbt-text-muted': '#78716c',
      '--kbt-border': '#fed7aa',
      '--kbt-accent': '#ea580c',
      '--kbt-accent-secondary': '#9333ea',
      '--kbt-accent-soft': 'rgba(234, 88, 12, 0.1)',
      '--kbt-font-display': "'Plus Jakarta Sans', system-ui, sans-serif",
      '--kbt-font-sans': "'DM Sans', system-ui, sans-serif",
      '--kbt-font-mono': "'JetBrains Mono', ui-monospace, monospace",
      '--kbt-radius-card': '1.5rem',
      '--kbt-radius-btn': '9999px',
    },
  },
  {
    id: 'elegant-dark',
    name: 'Elegant Dark',
    subtitle: 'Sleek dark mode with tailored high-contrast accents',
    mode: 'Dark',
    fontLabel: 'Manrope + JetBrains Mono',
    swatches: {
      canvas: '#060911',
      surface: '#0F1623',
      border: '#1E293B',
      accent: '#06B6D4',
      secondary: '#A855F7',
    },
    cssVars: {
      '--kbt-bg-canvas': '#060911',
      '--kbt-bg-surface': '#0f1623',
      '--kbt-bg-elevated': '#172033',
      '--kbt-text-primary': '#f8fafc',
      '--kbt-text-secondary': '#cbd5e1',
      '--kbt-text-muted': '#94a3b8',
      '--kbt-border': '#1e293b',
      '--kbt-accent': '#06b6d4',
      '--kbt-accent-secondary': '#a855f7',
      '--kbt-accent-soft': 'rgba(6, 182, 212, 0.14)',
      '--kbt-font-display': "'Manrope', system-ui, sans-serif",
      '--kbt-font-sans': "'Manrope', system-ui, sans-serif",
      '--kbt-font-mono': "'JetBrains Mono', ui-monospace, monospace",
      '--kbt-radius-card': '1rem',
      '--kbt-radius-btn': '0.75rem',
    },
  },
  {
    id: 'vibrant',
    name: 'Vibrant Palette',
    subtitle: 'High-energy, bold color schemes',
    mode: 'Dark',
    fontLabel: 'Bricolage Grotesque + Plus Jakarta Sans',
    swatches: {
      canvas: '#0B0618',
      surface: '#150C2E',
      border: '#581C87',
      accent: '#A3E635',
      secondary: '#F43F5E',
    },
    cssVars: {
      '--kbt-bg-canvas': '#0b0618',
      '--kbt-bg-surface': '#150c2e',
      '--kbt-bg-elevated': '#221447',
      '--kbt-text-primary': '#ffffff',
      '--kbt-text-secondary': '#e9d5ff',
      '--kbt-text-muted': '#c084fc',
      '--kbt-border': '#581c87',
      '--kbt-accent': '#a3e635',
      '--kbt-accent-secondary': '#f43f5e',
      '--kbt-accent-soft': 'rgba(163, 230, 53, 0.15)',
      '--kbt-font-display': "'Bricolage Grotesque', system-ui, sans-serif",
      '--kbt-font-sans': "'Plus Jakarta Sans', system-ui, sans-serif",
      '--kbt-font-mono': "'JetBrains Mono', ui-monospace, monospace",
      '--kbt-radius-card': '1.125rem',
      '--kbt-radius-btn': '0.875rem',
    },
  },
];

export const THEME_STORAGE_KEY = 'kaybit_biometric_ui_theme';

export function applyUiTheme(themeId: UiThemeId): void {
  const theme = UI_THEMES.find(t => t.id === themeId) || UI_THEMES[3];
  const root = document.documentElement;
  root.setAttribute('data-theme', theme.id);
  Object.entries(theme.cssVars).forEach(([key, value]) => {
    root.style.setProperty(key, value);
  });
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme.id);
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function getSavedUiTheme(): UiThemeId {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY) as UiThemeId | null;
    if (saved && UI_THEMES.some(t => t.id === saved)) {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'elegant-dark';
}
