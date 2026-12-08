import { parseDelimitedText } from './tabularData';
// Bridge saved panels and the generation contract to the existing renderers.
export const LAYOUTS = {
  executive: { label: 'Visão executiva', description: 'O essencial, as evidências e os próximos passos.' },
  editorial: { label: 'Relatório editorial', description: 'Uma leitura aprofundada, com espaço para o contexto.' },
  analytical: { label: 'Exploração de dados', description: 'Indicadores e comparações para investigar os resultados.' },
  journey: { label: 'Jornada', description: 'Acompanhe os acontecimentos e suas implicações.' },
  mosaic: { label: 'Mosaico de descobertas', description: 'Conecte os destaques e explore diferentes perspectivas.' },
  gallery: { label: 'Galeria de insights', description: 'Uma descoberta por vez, com espaço para observar.' },
  spotlight: { label: 'Em foco', description: 'A evidência principal abre caminho para o aprofundamento.' },
  ledger: { label: 'Caderno de análise', description: 'Uma leitura organizada para comparar e consultar.' },
};

// Logical role of each section (backend/panel_structure.py orders them by reading arc).
export const ROLE_LABELS = {
  sintese: 'Síntese', contexto: 'Contexto', indicadores: 'Indicadores', achados: 'Achados',
  cronologia: 'Cronologia', condicoes: 'Condições', riscos: 'Pontos de atenção',
  decisoes: 'Decisões', acoes: 'Próximos passos', referencia: 'Referência',
};

export const roleLabel = section => ROLE_LABELS[section?.role] || '';

export const DESIGN_OPTIONS = {
  family: ['atlas', 'journal', 'prism', 'bulletin', 'chapters', 'gallery', 'focus', 'ledger'],
  typography: ['sans', 'serif', 'humanist', 'mono'],
  hero: ['split', 'banner', 'center', 'statement'],
  surface: ['paper', 'outline', 'soft'],
  density: ['comfortable', 'spacious'],
  navigation: ['tabs', 'rail'],
  decoration: ['grid', 'halo', 'lines', 'quiet'],
  rhythm: ['balanced', 'alternating', 'featured'],
};

export const SITE_FAMILIES = {
  atlas: { label: 'Observatório', layout: 'analytical' },
  journal: { label: 'Edição especial', layout: 'editorial' },
  prism: { label: 'Perspectivas', layout: 'mosaic' },
  bulletin: { label: 'Visão estratégica', layout: 'executive' },
  chapters: { label: 'Uma jornada de descobertas', layout: 'journey' },
  gallery: { label: 'Coleção de evidências', layout: 'gallery' },
  focus: { label: 'Em primeiro plano', layout: 'spotlight' },
  ledger: { label: 'Caderno de análise', layout: 'ledger' },
};

export function resolveFamily(panels) {
  if (SITE_FAMILIES[panels.design?.family]) return panels.design.family;
  return Object.keys(SITE_FAMILIES).find(key => SITE_FAMILIES[key].layout === resolveLayout(panels)) || 'bulletin';
}

export function resolveDesign(panels) {
  if (!panels.design || !Object.keys(panels.design).length) return null;
  return Object.fromEntries(Object.entries(DESIGN_OPTIONS).map(([key, options]) =>
    [key, options.includes(panels.design[key]) ? panels.design[key] : key === 'family' ? resolveFamily(panels) : options[0]]));
}

export function sectionTreatment(section, index, design) {
  if (!design) return 'standard';
  if (section.type === 'quote') return 'inset';
  if (design.rhythm === 'featured' && index === 0) return 'accent';
  if (design.rhythm === 'alternating') return ['standard', 'inset', 'accent'][index % 3];
  return section.type === 'narrative' ? 'open' : 'standard';
}

export function resolveLayout(panels) {
  if (LAYOUTS[panels.layout]) return panels.layout;
  if (['report', 'portfolio'].includes(panels.panel_type)) return 'editorial';
  if (panels.panel_type === 'timeline') return 'journey';
  if (['analytical', 'comparison', 'trend-analysis', 'scorecard', 'performance-review'].includes(panels.panel_type)) return 'analytical';
  return 'executive';
}

const aliases = { timeline: 'events', list: 'items', stats: 'stats', funnel: 'stages', pyramid: 'levels', radar: 'axes', matrix: 'quadrants', scorecard: 'categories', gauge: 'gauges' };
const array = value => Array.isArray(value) ? value : [];

export function normalizeSections(panels) {
  const source = array(panels.sections);
  const counters = {};
  return source.map((section, index) => {
    const content = typeof section.content === 'string' ? { text: section.content } : { ...(section.content || {}) };
    let type = section.type;
    const tabular = type === 'narrative' ? parseDelimitedText(content.text) : null;
    if (tabular) { type = 'table'; Object.assign(content, tabular, { originalText: content.text }); delete content.text; }
    if (type === 'table' && Array.isArray(content.data) && content.data.length && Object.keys(content.data[0]).length === 1) {
      const key = Object.keys(content.data[0])[0];
      const recovered = parseDelimitedText([key, ...content.data.map(row => row[key])].join('\n'));
      if (recovered) Object.assign(content, recovered);
    }
    if (!content.data && aliases[type]) content.data = content[aliases[type]];
    if (['charts', 'pie', 'table', 'comparison'].includes(type)) {
      const key = { charts: 'chart_data', pie: 'chart_data', table: 'table_data', comparison: 'comparison_data' }[type];
      const global = array(panels[key]);
      const position = counters[key] || 0;
      counters[key] = position + 1;
      const grouped = global.some(item => item && (Array.isArray(item.data) || Array.isArray(item.rows) || Array.isArray(item.categories)));
      const group = grouped ? global[position] : null;
      if (!content.data) {
        content.data = content.rows || content.categories || (group ? group.data || group.rows || group.categories : grouped ? [] : global);
        if (group) {
          content.chartType = content.chartType || group.type;
          content.headers = content.headers || group.headers;
          content.description = content.description || group.description;
        }
      }
      if (type === 'charts' && ['pie', 'donut'].includes(content.chartType)) type = 'pie';
      if (type === 'table') content.data = array(content.data).map(row => Array.isArray(row)
        ? Object.fromEntries(row.map((value, i) => [content.headers?.[i] || String(i + 1), value])) : row);
    }
    if (type === 'scorecard') content.data = array(content.data || content.kpis).map(item => ({
      ...item, label: item.label || item.name,
      value: item.score != null ? Number(item.score) / (Number(item.max) || 100) * 100 : item.value,
    }));
    if (type === 'gauge') content.data = array(content.data).map(item => ({
      ...item, value: item.current != null ? Number(item.current) / (Number(item.target) || 100) * 100 : item.value,
    }));
    if (type === 'radar' || type === 'pie') content.data = array(content.data).map(item => ({ ...item, name: item.name || item.label }));
    if (type === 'matrix') content.data = array(content.data).map(item => ({ ...item, description: item.description || array(item.items).join(' • ') }));
    return { ...section, ...(tabular ? { size: 'full' } : {}), type, content, id: `section-${index}`, order: Number.isFinite(section.order) ? section.order : index };
  }).sort((a, b) => a.order - b.order);
}

export function sectionSpan(section, index, layout, design) {
  if (section.size === 'full' || section.colspan === 2 || section.type === 'kpis') return 'full';
  if (layout === 'journey') return 'full';
  if (layout === 'ledger') return 'full';
  if (layout === 'spotlight') return index === 0 ? 'full' : 'half';
  if (layout === 'gallery') return section.size === 'large' ? 'full' : 'half';
  if (layout === 'mosaic') {
    const pattern = design?.rhythm === 'alternating' ? ['narrow', 'wide', 'half', 'half']
      : design?.rhythm === 'featured' ? ['full', 'half', 'half', 'wide', 'narrow']
      : ['wide', 'narrow', 'half', 'half'];
    return pattern[index % pattern.length];
  }
  if (layout === 'editorial') return ['narrative', 'charts', 'table', 'timeline'].includes(section.type) ? 'wide' : 'narrow';
  if (layout === 'executive' && index === 0) return 'full';
  if (layout === 'analytical') return section.type === 'charts' || section.size === 'large' ? 'wide' : 'narrow';
  if (section.size === 'large') return 'wide';
  return 'half';
}
