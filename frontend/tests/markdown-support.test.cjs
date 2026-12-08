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
    filename,
    babelrc: false,
    configFile: false,
    presets: [
      [require.resolve('@babel/preset-env'), { targets: { node: 'current' } }],
      require.resolve('@babel/preset-react'),
    ],
  });
  module._compile(code, filename);
};
require.extensions['.css'] = () => {};

const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { renderMarkdown, panelToMarkdown } = require('../src/markdownText');
const Dashboard = require('../src/components/PanelDashboard').default;
const { getTheme } = require('../src/themes');

test('renderMarkdown renders headings, formatting, lists, code and blocks unsafe links', () => {
  const md = [
    '## Resumo Executivo',
    '',
    'Receita com **crescimento** e *estabilidade* usando `vLLM` ou [site](https://example.com).',
    'Link bloqueado: [xss](javascript:alert(1)).',
    '',
    '- Item um',
    '- Item dois',
    '',
    '> Nota de rodapé',
  ].join('\n');

  const html = renderToStaticMarkup(renderMarkdown(md, getTheme('tech-modern')));
  assert.ok(html.includes('<h4'));
  assert.ok(html.includes('<strong>crescimento</strong>'));
  assert.ok(html.includes('<em>estabilidade</em>'));
  assert.ok(html.includes('<code'));
  assert.ok(html.includes('href="https://example.com"'));
  assert.ok(!html.includes('javascript:alert'));
  assert.match(html, /<li[^>]*>Item um<\/li>/);
  assert.ok(html.includes('<blockquote'));
});

test('PanelDashboard renders markdown narrative and Exportar .md button', () => {
  const html = renderToStaticMarkup(
    React.createElement(Dashboard, {
      panels: {
        title: 'Painel MD',
        layout: 'editorial',
        sections: [
          {
            type: 'narrative',
            title: 'Contexto',
            content: { text: 'Texto com **destaque** e `código`.' },
          },
        ],
      },
      document: { name: 'relatorio.md' },
      theme: getTheme('corporate-clean'),
    })
  );

  assert.ok(html.includes('<strong>destaque</strong>'));
  assert.ok(html.includes('Exportar .md'));
  assert.ok(html.includes('relatorio.md'));
});

test('panelToMarkdown exports structured markdown with tables and sections', () => {
  const md = panelToMarkdown(
    {
      title: 'Relatório Anual',
      subtitle: '2026',
      introduction: 'Visão geral.',
      key_takeaway: 'Crescimento consistente.',
    },
    [
      {
        type: 'kpis',
        title: 'Indicadores',
        content: { data: [{ label: 'Receita', value: 120, unit: 'K' }] },
      },
      {
        type: 'table',
        title: 'Produtos',
        content: {
          headers: ['Produto', 'Vendas'],
          data: [{ Produto: 'A', Vendas: 50 }],
        },
      },
    ],
    { name: 'dados.md' }
  );

  assert.ok(md.includes('# Relatório Anual'));
  assert.ok(md.includes('**Fonte:** dados.md'));
  assert.ok(md.includes('## Indicadores'));
  assert.ok(md.includes('- Receita: 120 K'));
  assert.ok(md.includes('| Produto | Vendas |'));
  assert.ok(md.includes('| A | 50 |'));
});

test('PanelDashboard renders verbatim source_text on visual cards, markdown tables and Documento na íntegra toggle', () => {
  const html = renderToStaticMarkup(
    React.createElement(Dashboard, {
      panels: {
        title: 'Painel Integral',
        source_text: '# Original\n\nTexto integral preservado.',
        sections: [
          {
            type: 'kpis',
            title: 'Indicadores',
            content: {
              data: [{ label: 'Disponibilidade', value: 99.9, unit: '%' }],
              source_text: 'Disponibilidade medida em 99.9% sem alterações.',
            },
          },
          {
            type: 'narrative',
            title: 'Tabela Markdown',
            content: {
              text: '| Item | Valor |\n| --- | --- |\n| X | 10 |',
            },
          },
          {
            type: 'list',
            title: 'Lista textual fallback',
            content: {
              text: '- Primeiro item integral',
            },
          },
        ],
      },
      document: { name: 'doc.md' },
      theme: getTheme('midnight'),
    })
  );

  assert.ok(html.includes('Disponibilidade medida em 99.9% sem alterações.'));
  assert.ok(html.includes('Documento na íntegra'));
  assert.ok(html.includes('<table'));
  assert.ok(html.includes('Primeiro item integral'));
});
