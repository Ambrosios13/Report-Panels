/* Estilos de painel: cada um muda cores, tipografia, formas e abertura (ver panelStyles.css). */
import { THEMES, getZineTheme } from './themes';

// [rótulo, claro?, primária, secundária, destaque, fundo, superfície, texto, apagado, borda, raio]
const SPECS = {
  jornal: ['Jornal', true, '#b3261e', '#1d3557', '#8a6d1d', '#f4efe2', '#fbf8ef', '#161412', '#5f5850', '#1a1714', '0px'],
  terminal: ['Terminal', false, '#3cff7a', '#00d9ff', '#ffd23f', '#050805', '#0a100b', '#c8ffd8', '#5fa876', '#1f5c33', '0px'],
  brutal: ['Brutalista', true, '#111111', '#e8350e', '#1b4dff', '#ffd400', '#ffffff', '#111111', '#3d3a2a', '#111111', '0px'],
  swiss: ['Suíço', true, '#e30613', '#111111', '#0057b8', '#ffffff', '#f2f2f0', '#0d0d0d', '#666666', '#d4d4d0', '0px'],
  neon: ['Neon', false, '#00f0ff', '#ff2bd6', '#b6ff3b', '#05060f', '#0d1024', '#eef2ff', '#8c93c4', '#2a2f66', '18px'],
  pastel: ['Pastel', true, '#7c5cff', '#ff6f91', '#12a594', '#fdf1f6', '#ffffff', '#2b2140', '#75688f', '#eddcea', '32px'],
  blueprint: ['Planta', false, '#ffffff', '#8fd3ff', '#ffd166', '#082a66', '#0a2f6e', '#eef6ff', '#a9c8ee', '#6f9bd8', '2px'],
  luxo: ['Luxo', false, '#d4af6a', '#f0e2c0', '#a8884a', '#0c0b09', '#14120e', '#f3ecdd', '#9c927c', '#3a3326', '0px'],
};

// Séries validadas (daltonismo/contraste) com o validador da skill dataviz, e o desenho das marcas.
const CHARTS = {
  zine: { series: ['#a87fe8', '#b8920a', '#e0605f', '#2f9e8f'], curve: 'linear', radius: 0, inner: 0, bar: 48, grid: '4 4' },
  jornal: { series: ['#b3261e', '#2a5db0', '#a87700', '#2e7d4f'], curve: 'linear', radius: 0, inner: 0, bar: 28, grid: '0' },
  terminal: { series: ['#1fae55', '#2b8fd6', '#b98a00', '#d9569b'], curve: 'step', radius: 0, inner: 70, bar: 14, grid: '2 4' },
  brutal: { series: ['#e8350e', '#1b4dff', '#00875a', '#8b2fc9'], curve: 'linear', radius: 0, inner: 0, bar: 80, grid: '0', stroke: '#111111' },
  swiss: { series: ['#e30613', '#0057b8', '#b07d00', '#00875a'], curve: 'linear', radius: 0, inner: 90, bar: 36, grid: '0' },
  neon: { series: ['#0a9fb5', '#c47d00', '#d93cbc', '#6f9e12'], curve: 'monotone', radius: 12, inner: 80, bar: 30, grid: '1 6' },
  pastel: { series: ['#7c5cff', '#e0527a', '#0f8f82', '#b87400'], curve: 'natural', radius: 18, inner: 60, bar: 44, grid: '3 6' },
  blueprint: { series: ['#b8890a', '#3a9bdc', '#d9663a', '#9683ee'], curve: 'linear', radius: 0, inner: 50, bar: 20, grid: '1 3' },
  luxo: { series: ['#b8891f', '#2f86d0', '#c9553f', '#8a6fd6'], curve: 'monotone', radius: 2, inner: 95, bar: 10, grid: '0' },
};

export const STYLE_OPTIONS = [
  ['zine', 'Zine'],
  ...Object.entries(SPECS).map(([key, spec]) => [key, spec[0]]),
  ['document', 'Tema do documento'],
];

const isStyle = (key) => STYLE_OPTIONS.some(([k]) => k === key);

/* Estilo salvo no painel; painéis antigos recebem um fixo a partir do ID do documento. */
export function resolveStyle(panels, documentId = '') {
  if (isStyle(panels.style)) return panels.style;
  const keys = ['zine', ...Object.keys(SPECS)];
  const hash = Array.from(String(documentId || panels.title || '')).reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  return keys[hash % keys.length];
}

export function getStyleTheme(style, documentId, documentTheme) {
  if (style === 'document') return documentTheme;
  if (!SPECS[style]) return { ...getZineTheme(documentId), series: CHARTS.zine.series, chart: CHARTS.zine };
  const [name, light, primary, secondary, accent, background, surface, text, textMuted, border, radius] = SPECS[style];
  const base = THEMES.default;
  return {
    ...base,
    name,
    light,
    series: CHARTS[style].series,
    chart: CHARTS[style],
    colors: { ...base.colors, primary, secondary, accent, background, surface, surfaceHover: surface, text, textMuted, border },
    cardStyle: { ...base.cardStyle, borderRadius: radius },
    headerGradient: `linear-gradient(90deg, ${primary}, ${secondary})`,
    buttonGradient: `linear-gradient(90deg, ${primary}, ${primary})`,
    tagBg: surface,
    tagColor: primary,
  };
}
