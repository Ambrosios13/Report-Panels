/**
 * Ferramentas de edição de cada bloco: largura, altura, ordem, cor, formato,
 * textos, duplicar e remover. Textos são sempre tratados como texto puro.
 */
import React, { useRef, useState } from 'react';

// Formatos que podem ser trocados entre si sem perder informação.
const NUMERIC = [['charts', 'Barras'], ['pie', 'Pizza'], ['comparison', 'Comparação'], ['stats', 'Estatísticas'], ['kpis', 'Indicadores'], ['metrics-grid', 'Grade de métricas'], ['ranking', 'Ranking'], ['funnel', 'Funil'], ['treemap', 'Mapa de blocos'], ['bubble', 'Bolhas']];
const TEXTUAL = [['list', 'Lista'], ['checklist', 'Checklist'], ['highlights', 'Destaques'], ['accordion', 'Tópicos'], ['summary-cards', 'Cartões'], ['timeline', 'Linha do tempo'], ['flowchart', 'Fluxo']];

function formatsFor(section) {
  const data = section.content?.data;
  if (!Array.isArray(data) || !data.length || data.some(d => !d || typeof d !== 'object')) return null;
  if (NUMERIC.some(([t]) => t === section.type) && data.every(d => typeof d.value === 'number' && (d.name || d.label))) return NUMERIC;
  if (TEXTUAL.some(([t]) => t === section.type)) return TEXTUAL;
  return null;
}

export function convertSection(section, type) {
  const data = section.content.data.map((d) => {
    if (NUMERIC.some(([t]) => t === type)) {
      const name = d.name || d.label;
      return { ...d, name, label: name };
    }
    const title = d.title || d.text || d.step || d.label || '';
    const detail = d.description || (typeof d.content === 'string' ? d.content : '') || (d.text !== title ? d.text : '') || '';
    return { ...d, title, step: title, text: type === 'highlights' || type === 'summary-cards' ? detail : title, description: detail, content: detail };
  });
  return { ...section, type, content: { ...section.content, data, chartType: type === 'charts' ? 'bar' : undefined } };
}

export const columnsOf = (element) => {
  const grid = element.closest('.panel-grid');
  const width = element.getBoundingClientRect().width;
  return Math.max(3, Math.min(12, Math.round(width / grid.getBoundingClientRect().width * 12)));
};

export default function SectionTools({ section, index, total, onMove, onUpdate, onDuplicate, onRemove, onResizing }) {
  const [form, setForm] = useState(null);
  const drag = useRef(null);
  const colorTimer = useRef(null);
  const formats = formatsFor(section);
  const isText = section.type === 'narrative';

  const step = (event, delta) => {
    const current = section.width || columnsOf(event.currentTarget.closest('.panel-section'));
    onUpdate({ width: Math.max(3, Math.min(12, current + delta)) });
  };

  // Alça de canto: muda a largura (em colunas) e a altura (em px) arrastando.
  const startResize = (event) => {
    event.preventDefault();
    event.stopPropagation();
    const element = event.currentTarget.closest('.panel-section');
    const box = element.getBoundingClientRect();
    const grid = element.closest('.panel-grid').getBoundingClientRect();
    drag.current = { element, box, grid, x: event.clientX, y: event.clientY, patch: null };
    event.currentTarget.setPointerCapture(event.pointerId);
    onResizing(true);
  };
  const resize = (event) => {
    const d = drag.current;
    if (!d) return;
    const width = Math.max(3, Math.min(12, Math.round((d.box.width + event.clientX - d.x) / d.grid.width * 12)));
    const card = d.element.querySelector('.panel-card');
    const movedY = event.clientY - d.y;
    const height = Math.abs(movedY) > 12 && card
      ? Math.max(160, Math.min(1200, Math.round((card.offsetHeight + movedY) / 20) * 20))
      : section.height;
    d.y = height !== section.height ? event.clientY : d.y;
    d.patch = { width, ...(height ? { height } : {}) };
    d.element.style.setProperty('--w', width);
    d.element.classList.add('has-width');
    if (height && card) { d.element.classList.add('has-height'); d.element.style.setProperty('--h', `${height}px`); }
  };
  const endResize = () => {
    const d = drag.current;
    drag.current = null;
    onResizing(false);
    if (d?.patch) onUpdate(d.patch);
  };

  const openForm = () => setForm(form ? null : { title: section.title || '', takeaway: section.takeaway || '', text: section.content?.text || '' });
  const submit = (event) => {
    event.preventDefault();
    onUpdate({
      title: form.title, takeaway: form.takeaway,
      ...(isText ? { content: { ...section.content, text: form.text } } : {}),
    });
    setForm(null);
  };

  return (
    <>
      <div className="panel-edit-handle">
        <span>⠿ arraste</span>
        <button type="button" onClick={() => onMove(-1)} disabled={index === 0} aria-label="Mover para antes" title="Mover para antes">↑</button>
        <button type="button" onClick={() => onMove(1)} disabled={index === total - 1} aria-label="Mover para depois" title="Mover para depois">↓</button>
        <button type="button" onClick={e => step(e, -1)} aria-label="Diminuir largura" title="Mais estreito">−</button>
        <button type="button" onClick={e => step(e, 1)} aria-label="Aumentar largura" title="Mais largo">+</button>
        {(section.width || section.height) && <button type="button" onClick={() => onUpdate({ width: null, height: null })} title="Tamanho automático">auto</button>}
        <input type="color" aria-label="Cor do bloco" title="Cor do bloco" key={section.accent || 'auto'} defaultValue={section.accent || '#c9a0ff'}
          onChange={e => { const accent = e.target.value; clearTimeout(colorTimer.current); colorTimer.current = setTimeout(() => onUpdate({ accent }), 600); }} />
        {formats && <select value={section.type} aria-label="Formato do bloco" onChange={e => onUpdate(convertSection(section, e.target.value))}>
          {formats.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>}
        <button type="button" onClick={openForm} aria-expanded={!!form}>texto</button>
        <button type="button" onClick={onDuplicate}>duplicar</button>
        <button type="button" onClick={onRemove}>remover</button>
      </div>
      {form && <form className="panel-edit-form" onSubmit={submit}>
        <label>Título<input value={form.title} maxLength={200} onChange={e => setForm({ ...form, title: e.target.value })} /></label>
        <label>Frase de destaque<input value={form.takeaway} maxLength={400} onChange={e => setForm({ ...form, takeaway: e.target.value })} /></label>
        {isText && <label>Texto<textarea rows={6} value={form.text} maxLength={20000} onChange={e => setForm({ ...form, text: e.target.value })} /></label>}
        <button type="submit">aplicar</button>
      </form>}
      <button type="button" className="panel-resize" aria-label="Redimensionar arrastando" title="Arraste para redimensionar"
        onPointerDown={startResize} onPointerMove={resize} onPointerUp={endResize} onPointerCancel={endResize}>◢</button>
    </>
  );
}
