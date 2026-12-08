import React, { useState } from 'react';
import { ArrowUpRight, FileText, Layers, ChevronDown, ChevronUp } from 'lucide-react';
import './DocumentFindings.css';

export default function DocumentFindings({ findings = [], sources = [] }) {
  const [source, setSource] = useState('');
  const [expanded, setExpanded] = useState(false);
  const sourceNames = [...new Set(findings.map(item => item.source))];
  const selectedSource = sourceNames.includes(source) ? source : '';
  const visible = findings.filter(item => !selectedSource || item.source === selectedSource)
    .slice().sort((a, b) => (a.priority || 2) - (b.priority || 2));
  if (!findings.length) return null;
  return <section className="document-findings" aria-label="Achados dos documentos">
    <header><div><span className="site-kicker">O que os documentos revelam</span><h2>O essencial, em perspectiva.</h2><p>Comece pelos achados prioritários. Aprofunde a leitura nas evidências e na análise abaixo.</p></div><span className="findings-total"><Layers size={16} /> {findings.length} achados</span></header>
    <div className="findings-controls"><span><FileText size={14} /> {sources.length || sourceNames.length} fontes documentais</span>
      {sourceNames.length > 1 && <label>Fonte <select value={selectedSource} onChange={event => { setSource(event.target.value); setExpanded(false); }}><option value="">Todas as fontes</option>{sourceNames.map(name => <option key={name} value={name}>{name}</option>)}</select></label>}
    </div>
    <div className="findings-grid">{visible.map((item, index) => <article className={`finding-card ${item.priority === 1 ? 'finding-essential' : ''} ${!expanded && index >= 4 ? 'finding-collapsed' : ''}`} key={`${item.source}-${index}`}>
      <div className="finding-meta"><span>{item.priority === 1 ? 'Essencial' : 'Contexto'}</span><span className="finding-number">{String(index + 1).padStart(2, '0')}</span></div>
      <h3>{item.title}</h3><p>{item.observation}</p><div className="finding-importance"><strong><ArrowUpRight size={14} /> Por que importa</strong><p>{item.importance}</p></div>
      <details><summary><FileText size={14} /><span>{item.source}</span><span className="finding-evidence-label">Ver evidência</span></summary><blockquote>{item.quote}</blockquote><small>Fonte: {item.source}</small></details>
    </article>)}</div>
    {visible.length > 4 && <button className="findings-expand" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>{expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}{expanded ? 'Mostrar os primeiros achados' : `Explorar mais ${visible.length - 4} achados`}</button>}
  </section>;
}
