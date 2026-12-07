export interface ChartThemeTokens {
  grid: string;
  tick: string;
  bar: string;
  barMuted: string;
  lineSecondary: string;
  tooltipBg: string;
  tooltipInk: string;
  accent: string;
  accentSoft: string;
  series: string[];
}

const LIGHT_SERIES = [
  '#15803d', // forest green
  '#2563eb', // cobalt
  '#c2410c', // burnt sienna
  '#7c3aed', // muted violet
  '#0f766e', // deep teal
  '#be123c', // crimson
  '#b45309', // ochre
  '#475569', // slate ink
];

const DARK_SERIES = [
  '#22c55e',
  '#60a5fa',
  '#fb923c',
  '#a78bfa',
  '#2dd4bf',
  '#fb7185',
  '#fbbf24',
  '#94a3b8',
];

export function readChartTheme(theme: 'light' | 'dark'): ChartThemeTokens {
  if (typeof window === 'undefined') {
    return {
      grid: 'rgba(0,0,0,0.06)',
      tick: '#71717a',
      bar: '#16a34a',
      barMuted: '#d4d4d8',
      lineSecondary: '#18181b',
      tooltipBg: '#18181b',
      tooltipInk: '#fafafa',
      accent: '#15803d',
      accentSoft: 'rgba(21,128,61,0.12)',
      series: LIGHT_SERIES,
    };
  }

  const cs = getComputedStyle(document.documentElement);
  const get = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;

  return {
    grid: get('--chart-grid', 'rgba(0,0,0,0.06)'),
    tick: get('--chart-tick', '#71717a'),
    bar: get('--chart-bar', '#16a34a'),
    barMuted: get('--chart-bar-muted', '#d4d4d8'),
    lineSecondary: get('--chart-line-secondary', '#18181b'),
    tooltipBg: get('--chart-tooltip-bg', '#18181b'),
    tooltipInk: get('--chart-tooltip-ink', '#fafafa'),
    accent: get('--accent', '#15803d'),
    accentSoft: get('--accent-soft', 'rgba(21,128,61,0.12)'),
    series: theme === 'dark' ? DARK_SERIES : LIGHT_SERIES,
  };
}

export function baseTooltipOptions(tokens: ChartThemeTokens) {
  return {
    backgroundColor: tokens.tooltipBg,
    titleColor: tokens.tooltipInk,
    bodyColor: tokens.tooltipInk,
    padding: 10,
    cornerRadius: 8,
    displayColors: true,
    boxPadding: 4,
    titleFont: { family: "'Geist', sans-serif", size: 12, weight: 600 as const },
    bodyFont: { family: "'Geist Mono', monospace", size: 11 },
  };
}
