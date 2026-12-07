/**
 * PanelEditor — modo edição de um painel já gerado: chat com o LLM e reordenação
 * por arrasto. Respostas do modelo são exibidas só como texto (sem HTML), para que
 * conteúdo malicioso vindo de um documento não seja executado no navegador.
 */
import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Pencil, Send, Undo2, X } from 'lucide-react';
import PanelDashboard from './PanelDashboard';
import { normalizeSections } from '../panelModel';
import './PanelEditor.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

export default function PanelEditor({ panels, document, theme, onPanelsChange }) {
  const [editing, setEditing] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState([]);
  const [saveStatus, setSaveStatus] = useState('');
  const saveQueue = useRef(Promise.resolve());
  const mounted = useRef(true);
  const logEnd = useRef(null);
  const url = `${API_URL}/api/documents/${encodeURIComponent(document.id)}`;

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  useEffect(() => { logEnd.current?.scrollIntoView({ block: 'nearest' }); }, [messages, busy]);

  // Gravações em fila, para uma antiga nunca sobrescrever uma mais nova.
  const apply = (next) => {
    onPanelsChange(next);
    setSaveStatus('Salvando...');
    saveQueue.current = saveQueue.current
      .then(() => axios.put(`${url}/panels`, { panels: next }))
      .then(() => setSaveStatus('Alterações salvas'))
      .catch(() => setSaveStatus('Não foi possível salvar. A alteração vale só nesta tela.'));
  };

  const change = (next) => {
    setHistory(h => [...h.slice(-19), panels]);
    apply(next);
  };

  const undo = () => {
    if (!history.length) return;
    apply(history[history.length - 1]);
    setHistory(h => h.slice(0, -1));
  };

  // Muda apenas "order": a posição no array define o vínculo com os dados globais.
  const reorder = (ids) => {
    const position = Object.fromEntries(ids.map((id, i) => [id, i]));
    const current = normalizeSections(panels);
    change({
      ...panels,
      sections: panels.sections.map((section, i) => ({
        ...section, order: position[`section-${i}`] ?? current.length,
      })),
    });
  };

  const send = async (event) => {
    event.preventDefault();
    const instruction = input.trim();
    if (!instruction || busy) return;
    setInput('');
    setBusy(true);
    setMessages(m => [...m, { from: 'user', text: instruction }]);
    try {
      const { data } = await axios.post(`${url}/edit`, { instruction, panels }, { timeout: 300000 });
      if (!mounted.current) return;
      change(data.panels);
      setMessages(m => [...m, { from: 'ai', text: data.reply }]);
    } catch (err) {
      if (!mounted.current) return;
      const detail = err.response?.data?.detail;
      setMessages(m => [...m, { from: 'error', text: typeof detail === 'string' ? detail : 'Não foi possível falar com o servidor.' }]);
      setInput(instruction);
    } finally {
      if (mounted.current) setBusy(false);
    }
  };

  return (
    <div className={editing ? 'panel-editor is-editing' : 'panel-editor'}>
      <PanelDashboard panels={panels} document={document} theme={theme} onReorder={editing && !busy ? reorder : undefined} />

      {!editing && (
        <button type="button" className="panel-edit-toggle" onClick={() => setEditing(true)}>
          <Pencil size={16} /> Editar painel
        </button>
      )}

      {editing && (
        <aside className="panel-chat" aria-label="Edição do painel">
          <header>
            <strong>Modo edição</strong>
            <button type="button" onClick={undo} disabled={!history.length || busy}><Undo2 size={14} /> Desfazer</button>
            <button type="button" onClick={() => setEditing(false)} aria-label="Concluir edição"><X size={16} /></button>
          </header>
          <div className="panel-chat-log" aria-live="polite">
            <p className="panel-chat-hint">
              Arraste os blocos do painel para reorganizar, ou peça uma mudança. Ex.: “transforme a tabela em gráfico de barras”, “troque o tema para noir”, “resuma a primeira seção”.
            </p>
            {messages.map((m, i) => <p key={i} className={`panel-chat-msg from-${m.from}`}>{m.text}</p>)}
            {busy && <p className="panel-chat-msg from-ai">Aplicando alteração...</p>}
            <div ref={logEnd} />
          </div>
          <span className="panel-chat-status">{saveStatus}</span>
          <form onSubmit={send}>
            <textarea
              value={input} maxLength={2000} rows={3} placeholder="O que você quer mudar?" aria-label="Pedido de alteração"
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) send(e); }}
            />
            <button type="submit" disabled={busy || !input.trim()} aria-label="Enviar pedido"><Send size={16} /></button>
          </form>
        </aside>
      )}
    </div>
  );
}
