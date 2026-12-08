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

test('App renders history, opens saved panel and returns to main menu via Voltar ao menu', async () => {
  const { JSDOM } = require('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost:3000' });
  global.window = dom.window;
  global.document = dom.window.document;
  global.IS_REACT_ACT_ENVIRONMENT = true;
  window.scrollTo = () => {};

  const axios = require('axios');
  const origGet = axios.get;
  const origDelete = axios.delete;
  const origPost = axios.post;
  const origFormData = global.FormData;
  global.FormData = dom.window.FormData;

  const savedResult = {
    status: 'success',
    document_id: '3d22e642',
    filename: 'README.md',
    processed_at: '2026-12-05T14:28:17',
    panels: {
      title: 'Painel Salvo no Histórico',
      layout: 'editorial',
      theme: { name: 'midnight' },
      sections: [
        { type: 'narrative', title: 'Seção', content: { text: 'Conteúdo recuperado do histórico.' } },
      ],
    },
  };

  axios.get = async (url) => {
    if (url.endsWith('/api/llm/models')) {
      return {
        data: {
          active_provider: 'ollama',
          active_model: 'gemma4:26b-a4b-it-qat',
          providers: {
            vllm: { available: false, models: [] },
            ollama: { available: true, models: [{ id: 'gemma4:26b-a4b-it-qat', name: 'gemma4:26b-a4b-it-qat' }] },
          },
        },
      };
    }
    if (url.endsWith('/api/documents')) {
      return {
        data: {
          documents: [
            {
              document_id: '3d22e642',
              filename: 'README.md',
              processed_at: '2026-12-05T14:28:17',
              title: 'Painel Salvo no Histórico',
              layout: 'editorial',
              theme: 'midnight',
              sections_count: 1,
            },
          ],
          total: 1,
        },
      };
    }
    if (url.endsWith('/api/documents/3d22e642/result')) {
      return { data: savedResult };
    }
    throw new Error(`Unexpected GET: ${url}`);
  };
  axios.delete = async () => ({ data: { status: 'deleted' } });

  const React = require('react');
  const { createRoot } = require('react-dom/client');
  const { act } = React;
  const App = require('../src/App').default;
  const root = createRoot(document.getElementById('root'));

  const flush = () => act(() => new Promise((r) => setTimeout(r, 20)));

  try {
    await act(async () => {
      root.render(React.createElement(App));
    });
    await flush();

    // Recent panels shown on main menu and Histórico button shows count
    assert.ok(document.body.textContent.includes('Painéis recentes'));
    assert.ok(document.body.textContent.includes('Painel Salvo no Histórico'));

    // Open Histórico tab
    const historyBtn = Array.from(document.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Histórico')
    );
    assert.ok(historyBtn);
    await act(async () => {
      historyBtn.click();
    });
    await flush();

    assert.ok(document.body.textContent.includes('Histórico de Painéis Gerados'));
    assert.ok(document.body.textContent.includes('Voltar ao menu'));

    // Open the saved panel from history
    const card = Array.from(document.querySelectorAll('[role="button"]')).find((el) =>
      el.textContent.includes('Painel Salvo no Histórico')
    );
    assert.ok(card);
    await act(async () => {
      card.click();
    });
    await flush();

    assert.ok(document.body.textContent.includes('Conteúdo recuperado do histórico.'));
    const backBtn = Array.from(document.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Voltar ao menu')
    );
    assert.ok(backBtn);

    // Click Voltar ao menu to return to main upload menu
    await act(async () => {
      backBtn.click();
    });
    await flush();

    assert.ok(document.body.textContent.includes('Envie seu documento'));
    const upload = document.querySelector('input[type="file"]');
    assert.equal(upload.multiple, false);
    assert.equal(document.querySelector('.batch-settings'), null);
    const files = [new window.File(['Fonte A'], 'a.txt')];
    Object.defineProperty(upload, 'files', { configurable: true, value: files });
    let sent;
    axios.post = async (url, form) => {
      sent = { url, count: form.getAll('file').length, mode: form.get('mode') };
      return { data: savedResult };
    };
    await act(async () => upload.dispatchEvent(new window.Event('change', { bubbles: true })));
    await flush();
    assert.equal(sent.count, 1);
    assert.equal(sent.mode, null);
    assert.ok(sent.url.endsWith('/api/documents/process'));
    assert.ok(document.body.textContent.includes('Conteúdo recuperado do histórico.'));
  } finally {
    axios.get = origGet;
    axios.delete = origDelete;
    axios.post = origPost;
    global.FormData = origFormData;
    await act(async () => root.unmount());
    dom.window.close();
    delete global.window;
    delete global.document;
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});

