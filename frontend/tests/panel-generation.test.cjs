const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const babel = require('@babel/core');
const originalJS = require.extensions['.js'];
const sourceRoot = path.resolve(__dirname, '../src') + path.sep;
require.extensions['.js'] = (module, filename) => {
  if (!filename.startsWith(sourceRoot)) return originalJS(module, filename);
  const { code } = babel.transformSync(fs.readFileSync(filename, 'utf8'), {
    filename, babelrc: false, configFile: false,
    presets: [[require.resolve('@babel/preset-env'), { targets: { node: 'current' } }], require.resolve('@babel/preset-react')],
  });
  module._compile(code, filename);
};
require.extensions['.css'] = () => {};
const { normalizeSections, resolveLayout, sectionSpan, LAYOUTS, resolveDesign, sectionTreatment, DESIGN_OPTIONS } = require('../src/panelModel');

test('old saved panels recover event/list/score/gauge/radar structures without mutation', () => {
  const panel = { sections: [
    { type: 'timeline', content: { events: [{ date: '2024', title: 'Início' }] }, order: 3 },
    { type: 'scorecard', content: { categories: [{ name: 'Qualidade', score: 8.5, max: 10 }] }, order: 0 },
    { type: 'gauge', content: { gauges: [{ label: 'Meta', current: 30, target: 60 }] }, order: 1 },
    { type: 'radar', content: { axes: [{ label: 'A', value: 80 }] }, order: 2 },
    { type: 'list', content: { items: [{ text: 'Próximo passo' }] }, order: 4 },
  ] };
  const before = JSON.stringify(panel);
  const sections = normalizeSections(panel);
  assert.equal(sections[0].content.data[0].value, 85);
  assert.equal(sections[1].content.data[0].value, 50);
  assert.equal(sections[2].content.data[0].name, 'A');
  assert.equal(sections[3].content.data[0].title, 'Início');
  assert.equal(sections[4].content.data[0].text, 'Próximo passo');
  assert.equal(JSON.stringify(panel), before);
});

test('multiple legacy charts are associated individually and table zeros survive', () => {
  const sections = normalizeSections({
    sections: [{ type: 'charts' }, { type: 'charts' }, { type: 'table' }],
    chart_data: [{ type: 'line', data: [{ name: 'Jan', value: 10 }] }, { type: 'pie', data: [{ label: 'A', value: 20 }] }],
    table_data: [{ headers: ['Produto', 'Estoque'], rows: [['A', 0]] }],
  });
  assert.equal(sections[0].content.chartType, 'line');
  assert.equal(sections[1].type, 'pie');
  assert.equal(sections[1].content.data[0].name, 'A');
  assert.deepEqual(sections[2].content.data, [{ Produto: 'A', Estoque: 0 }]);
});

test('explicit layout, inferred layouts and full-width sections remain consistent', () => {
  assert.equal(resolveLayout({ layout: 'journey', panel_type: 'report' }), 'journey');
  assert.equal(resolveLayout({ panel_type: 'report' }), 'editorial');
  assert.equal(resolveLayout({ panel_type: 'analytical' }), 'analytical');
  assert.equal(resolveLayout({ layout: 'invalid' }), 'executive');
  for (const layout of Object.keys(LAYOUTS)) assert.equal(sectionSpan({ type: 'table', colspan: 2 }, 1, layout), 'full');
});

test('all compositions render the actual dashboard with canonical and legacy content', () => {
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const Dashboard = require('../src/components/PanelDashboard').default;
  const { getTheme } = require('../src/themes');
  const sections = [
    { type: 'narrative', title: 'Contexto', content: { text: 'Análise do período.' } },
    { type: 'kpis', title: 'Indicadores', content: { data: [{ label: 'Receita', value: 1000, trend: 'up', trendValue: '+12%', target: 1200 }] } },
    { type: 'charts', title: 'Evolução', content: { chartType: 'area', data: [{ name: 'Jan', Receita: 100 }] } },
    { type: 'table', title: 'Detalhes', content: { headers: ['Produto', 'Estoque'], data: [{ Produto: 'A', Estoque: 0 }] } },
    { type: 'timeline', title: 'Marcos', content: { events: [{ date: '2024', title: 'Início' }] } },
    { type: 'list', title: 'Ações', content: { items: [{ text: 'Revisar', description: 'Com a equipe.' }] } },
    ...['scorecard', 'stats', 'gauge', 'funnel', 'pyramid', 'comparison', 'radar', 'pie'].map(type => ({ type, title: type, content: { data: [{ name: 'A', label: 'A', value: 50 }] } })),
    { type: 'quote', title: 'Destaque', content: { text: 'Citação', author: 'Fonte' } },
    { type: 'matrix', title: 'Matriz', content: { quadrants: [{ label: 'Forças', items: ['Equipe'] }] } },
  ];
  for (const layout of Object.keys(LAYOUTS)) {
    const html = renderToStaticMarkup(React.createElement(Dashboard, {
      panels: { title: 'Relatório', layout, sections, key_takeaway: 'Conclusão documentada' },
      document: { name: 'relatorio.txt' }, theme: getTheme(layout === 'editorial' ? 'corporate-clean' : 'midnight'),
    }));
    assert.ok(html.includes(`layout-${layout}`));
    assert.ok(html.includes('Conclusão documentada'));
    assert.ok(html.includes('+12%'));
    assert.ok(!html.includes('+2.3%'));
    assert.ok(html.includes('Com a equipe.'));
    assert.ok(html.includes('>0</td>'));
    for (const section of sections) assert.ok(html.includes(section.title));
  }
});

test('layout selector changes composition without losing content and navigation follows sections', () => {
  const { JSDOM } = require('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost' });
  global.window = dom.window;
  global.document = dom.window.document;
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const React = require('react');
  const { createRoot } = require('react-dom/client');
  const { act } = React;
  const Dashboard = require('../src/components/PanelDashboard').default;
  const { getTheme } = require('../src/themes');
  const root = createRoot(document.getElementById('root'));
  try {
    act(() => root.render(React.createElement(Dashboard, {
      panels: { title: 'Documento', sections: [
        { type: 'narrative', title: 'Contexto', content: { text: 'Conteúdo preservado.' } },
        { type: 'list', title: 'Ações', content: { data: [{ text: 'Revisar' }] } },
      ] }, theme: getTheme('corporate-clean'),
    })));
    const select = document.querySelector('select');
    for (const layout of Object.keys(LAYOUTS)) {
      act(() => { select.value = layout; select.dispatchEvent(new window.Event('change', { bubbles: true })); });
      assert.ok(document.querySelector(`.layout-${layout}`));
      assert.ok(document.body.textContent.includes('Conteúdo preservado.'));
    }
    const link = document.querySelector('nav a[href="#section-1"]');
    act(() => link.dispatchEvent(new window.MouseEvent('click', { bubbles: true })));
    assert.equal(link.getAttribute('aria-current'), 'location');
    assert.ok(document.getElementById('section-1'));
  } finally {
    act(() => root.unmount());
    dom.window.close();
    delete global.window;
    delete global.document;
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});

test('saved identity is deterministic, bounded and backwards compatible', () => {
  assert.equal(resolveDesign({ title: 'Old panel' }), null);
  const panels = { design: { typography: 'serif', hero: 'banner', surface: 'soft', navigation: 'rail', rhythm: 'alternating', decoration: 'unknown' } };
  const before = JSON.stringify(panels);
  assert.deepEqual(resolveDesign(panels), resolveDesign(JSON.parse(before)));
  const design = resolveDesign(panels);
  assert.equal(design.decoration, 'grid');
  assert.equal(JSON.stringify(panels), before);
  assert.equal(sectionTreatment({ type: 'charts' }, 2, design), 'accent');
  assert.equal(sectionSpan({ type: 'charts' }, 0, 'mosaic', design), 'narrow');
  assert.equal(sectionSpan({ type: 'charts' }, 1, 'mosaic', design), 'wide');
});

test('every identity option renders across all eight layouts without changing facts', () => {
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const Dashboard = require('../src/components/PanelDashboard').default;
  const { getTheme } = require('../src/themes');
  for (const layout of Object.keys(LAYOUTS)) {
    for (const [key, options] of Object.entries(DESIGN_OPTIONS)) {
      for (const option of options) {
        const panels = { title: 'Relatório', layout, design: { [key]: option }, sections: [
          { type: 'narrative', title: 'Evidência', content: { text: 'Texto original preservado.' } },
          { type: 'kpis', title: 'Receita', content: { data: [{ label: 'Total', value: 123, unit: 'R$' }] } },
        ] };
        const html = renderToStaticMarkup(React.createElement(Dashboard, { panels, theme: getTheme('mono') }));
        assert.ok(html.includes(`design-${key}-${option}`));
        assert.ok(html.includes(`layout-${layout}`));
        assert.ok(html.includes('Texto original preservado.'));
        assert.ok(html.includes('123 R$'));
      }
    }
  }
});
