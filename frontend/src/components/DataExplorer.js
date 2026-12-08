import React, { useMemo, useState } from 'react';
import { Search, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { columnLabel, groupRecords, numericCell } from '../tabularData';
import './DataExplorer.css';

const display = value => value == null ? '—' : typeof value === 'object' ? JSON.stringify(value) : String(value);
const number = value => value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });

export default function DataExplorer({ rows, headers, title }) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState(null);
  const [page, setPage] = useState(0);
  const [group, setGroup] = useState('');
  const filtered = useMemo(() => rows.filter(row => headers.some(key => display(row[key]).toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR')))), [rows, headers, query]);
  const ordered = useMemo(() => {
    if (!sort) return filtered;
    return [...filtered].sort((a, b) => {
      const x = numericCell(a[sort.key]), y = numericCell(b[sort.key]);
      return (x !== null && y !== null ? x - y : display(a[sort.key]).localeCompare(display(b[sort.key]), 'pt-BR', { numeric: true })) * sort.direction;
    });
  }, [filtered, sort]);
  const categories = headers.filter(key => !/data|date|(^|_)id($|_)|lote/i.test(key) && rows.some(row => numericCell(row[key]) === null && row[key]));
  const groupKey = categories.includes(group) ? group : categories.find(key => /unidade|processo|status|category|categoria/i.test(key)) || categories[0];
  const distribution = groupKey ? groupRecords(filtered, groupKey) : [];
  const totals = headers.filter(key => /(?:^|_)(kg|brl|quantidade|quantity)(?:$|_)/i.test(key) && filtered.length && filtered.every(row => numericCell(row[key]) !== null)).slice(0, 3);
  const pages = Math.max(1, Math.ceil(ordered.length / 10));
  const currentPage = Math.min(page, pages - 1);
  return <div className="data-explorer">
    <div className="data-overview">
      <div className="data-metric"><span>Registros {query ? 'encontrados' : 'na base'}</span><strong>{number(filtered.length)}</strong><small>{headers.length} campos por registro</small></div>
      {totals.map(key => <div className="data-metric" key={key}><span>Total · {columnLabel(key)}</span><strong>{number(filtered.reduce((sum, row) => sum + numericCell(row[key]), 0))}</strong><small>Soma dos {filtered.length} registros {query ? 'filtrados' : 'da base'}</small></div>)}
    </div>
    {distribution.length > 0 && <div className="data-distribution">
      <div className="data-distribution-heading"><div><span className="data-eyebrow">Visão da distribuição</span><h4>Onde os registros se concentram</h4></div>
        <label>Agrupar por <select aria-label={`Agrupar ${title || 'dados'} por`} value={groupKey} onChange={event => setGroup(event.target.value)}>{categories.map(key => <option key={key} value={key}>{columnLabel(key)}</option>)}</select></label>
      </div>
      <div className="data-bars">{distribution.slice(0, 8).map(item => <div className="data-bar-row" key={item.name}><span title={item.name}>{item.name}</span><div className="data-bar-track"><div style={{ width: `${item.value / distribution[0].value * 100}%` }} /></div><b>{item.value}</b></div>)}</div>
      <small>Contagem de registros por {columnLabel(groupKey)}{distribution.length > 8 ? ' · 8 maiores grupos; todos os registros disponíveis na tabela.' : '.'}</small>
    </div>}
    <div className="data-table-tools"><div><span className="data-eyebrow">Explore os detalhes</span><h4>Base de registros</h4></div><label className="data-search"><Search size={16} /><input aria-label={`Pesquisar em ${title || 'dados'}`} value={query} onChange={event => { setQuery(event.target.value); setPage(0); }} placeholder="Buscar em todos os campos…" /></label></div>
    <div className="data-table-scroll" role="region" aria-label={`Tabela ${title || 'de dados'}`} tabIndex={0}>
      <table><caption>{title || 'Dados do documento'} · valores originais preservados</caption><thead><tr>{headers.map(key => <th key={key} aria-sort={sort?.key === key ? sort.direction === 1 ? 'ascending' : 'descending' : 'none'}><button onClick={() => { setSort({ key, direction: sort?.key === key ? -sort.direction : 1 }); setPage(0); }}>{columnLabel(key)}<ArrowUpDown size={12} /></button></th>)}</tr></thead>
        <tbody>{ordered.slice(currentPage * 10, currentPage * 10 + 10).map((row, index) => <tr key={index}>{headers.map(key => <td key={key} className={numericCell(row[key]) !== null ? 'data-numeric' : ''}>{/status|situa[cç][aã]o/i.test(key) ? <span className={`data-status ${/cr[ií]tico|erro|reprovado/i.test(display(row[key])) ? 'is-critical' : /aten[cç][aã]o|pendente/i.test(display(row[key])) ? 'is-pending' : ''}`}>{display(row[key])}</span> : display(row[key])}</td>)}</tr>)}</tbody>
      </table>
      {!ordered.length && <p className="data-empty">Nenhum registro corresponde à busca.</p>}
    </div>
    <div className="data-pagination"><span>{ordered.length ? currentPage * 10 + 1 : 0}–{Math.min((currentPage + 1) * 10, ordered.length)} de {ordered.length} registros</span><div><button aria-label="Página anterior" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}><ChevronLeft size={16} /></button><span>{currentPage + 1} / {pages}</span><button aria-label="Próxima página" disabled={currentPage === pages - 1} onClick={() => setPage(currentPage + 1)}><ChevronRight size={16} /></button></div></div>
  </div>;
}
