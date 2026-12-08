import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Eye, Pencil, MessageSquare, X, Send, Sparkles } from 'lucide-react';
import PanelDashboard from './PanelDashboard';
import './PanelEditor.css';

export default function PanelEditor({ panels, document, theme, apiUrl, provider, model, onUpdate }) {
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(true);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [layoutBusy, setLayoutBusy] = useState(false);
  const pending = useRef(false);
  const mounted = useRef(true);
  const end = useRef(null);
  const input = useRef(null);
  const launcher = useRef(null);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    const history = end.current?.parentElement;
    if (history) history.scrollTop = history.scrollHeight;
  }, [messages, busy, open, editing]);
  useEffect(() => { if (editing && open) input.current?.focus({ preventScroll: true }); }, [editing, open]);

  const handleLayoutChange = async (payload) => {
    if (layoutBusy) return;
    setLayoutBusy(true);
    try {
      const { data } = await axios.post(`${apiUrl}/api/documents/${document.id}/layout`, payload);
      if (mounted.current && data.updated && data.panels) {
        onUpdate(data.panels);
      }
    } catch (err) {
      if (mounted.current) setError('Não foi possível salvar o layout. Tente novamente.');
    } finally {
      if (mounted.current) setLayoutBusy(false);
    }
  };

  const send = async event => {
    event.preventDefault();
    const message = draft.trim();
    if (!message || pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    setStatus('');
    setDraft('');
    const history = messages.filter(item => !item.failed);
    setMessages([...history, { role: 'user', content: message }]);
    try {
      const { data } = await axios.post(`${apiUrl}/api/documents/${document.id}/chat`, {
        message, history: history.slice(-8), provider, model: model || undefined,
      });
      if (!mounted.current) return;
      if (data.updated && data.panels) {
        onUpdate(data.panels);
        setStatus('Alterações salvas no painel');
      }
      if (data.error) {
        setError(data.error);
        setMessages(previous => previous.filter((item, index) => !(index === previous.length - 1 && item.role === 'user')));
        setDraft(message);
        return;
      }
      setMessages(previous => [...previous, { role: 'assistant', content: data.reply, changes: data.changes || [] }]);
    } catch (err) {
      if (!mounted.current) return;
      setMessages(previous => previous.map((item, index) => index === previous.length - 1 ? { ...item, failed: true } : item));
      setDraft(message);
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Não foi possível aplicar o pedido. Tente enviar novamente.');
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  };

  return <div className={`panel-editor ${editing ? 'is-editing' : 'is-final'}`}>
    <div className="panel-mode-bar">
      <div><strong>{editing ? 'Edite seu painel' : 'Resultado final'}</strong><span>{editing ? 'Peça ajustes e acompanhe o resultado.' : 'Seu documento em uma visão interativa.'}</span></div>
      <div className="panel-mode-switch" role="group" aria-label="Modo de visualização">
        <button aria-pressed={editing} onClick={() => setEditing(true)}><Pencil size={15} /> Edição</button>
        <button aria-pressed={!editing} onClick={() => setEditing(false)}><Eye size={15} /> Resultado final</button>
      </div>
    </div>
    <div className={`panel-editor-workspace ${editing && open ? 'chat-open' : ''}`}>
    {editing && <div className="panel-chat-column">
      <button ref={launcher} className="panel-chat-launcher" aria-expanded={open} aria-controls="panel-edit-chat" onClick={() => setOpen(value => !value)}>
        <MessageSquare size={20} /> {open ? 'Recolher chat' : 'Ajustar painel'}{busy && <span className="panel-chat-dot" />}
      </button>
      {open && <aside id="panel-edit-chat" className="panel-edit-chat" aria-label="Assistente de edição" onKeyDown={event => {
        if (event.key === 'Escape') { setOpen(false); launcher.current?.focus(); }
      }}>
        <header><Sparkles size={20} /><div><strong>Vamos ajustar seu painel</strong><small>Descreva o que você quer mudar</small></div><button aria-label="Recolher chat" onClick={() => { setOpen(false); launcher.current?.focus(); }}><X size={19} /></button></header>
        <div className="panel-chat-messages" role="log" aria-live="polite" aria-label="Conversa de edição">
          <p className="panel-chat-welcome">Cada pedido altera o painel. Posso renomear, reescrever, resumir ou traduzir textos; mover, destacar, remover ou criar seções; trocar o tipo de visualização; e mudar tema e composição. Cite as seções pelo número ou pelo título.</p>
          {messages.map((item, index) => <div key={index} className={`panel-chat-message ${item.role}`}><small>{item.role === 'user' ? 'Você' : 'Assistente'}</small><p>{item.content}</p>{item.changes?.length > 0 && <ul className="panel-chat-changes" aria-label="Alterações aplicadas">{item.changes.map((change, i) => <li key={i}>{change}</li>)}</ul>}{item.failed && <small>Não enviado</small>}</div>)}
          {busy && <p role="status">Aplicando seu pedido…</p>}
          <div ref={end} />
        </div>
        {!messages.length && <div className="panel-chat-suggestions">{['Mova a seção 3 para o início e dê destaque a ela.', 'Transforme a seção 2 em uma tabela.', 'Deixe os textos mais curtos e objetivos.', 'Quero uma estética minimalista e clara.'].map(text => <button key={text} onClick={() => { setDraft(text); input.current?.focus(); }}>{text}</button>)}</div>}
        {error && <p className="panel-chat-error" role="alert">{error}</p>}
        {status && <p className="panel-chat-status" role="status">{status}</p>}
        <form onSubmit={send}>
          <label htmlFor="panel-chat-input">Seu pedido</label>
          <textarea ref={input} id="panel-chat-input" value={draft} disabled={busy} onChange={event => setDraft(event.target.value)} placeholder="Ex.: dê mais destaque ao gráfico de vendas…" rows={3} onKeyDown={event => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); send(event); }
          }} />
          <div><small>Os ajustes são salvos automaticamente.</small><button type="submit" disabled={busy || !draft.trim()} aria-label="Enviar pedido"><Send size={17} /></button></div>
        </form>
      </aside>}
    </div>}
    <div className="panel-editor-preview" role="region" aria-label="Visualização do painel" tabIndex={0}>
      <PanelDashboard panels={panels} document={document} theme={theme} editing={editing} onLayoutChange={editing ? handleLayoutChange : undefined} />
    </div>
    </div>
  </div>;
}
