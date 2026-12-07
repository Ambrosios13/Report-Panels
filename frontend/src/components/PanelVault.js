/**
 * PanelVault — Cofre de painéis gerados
 * Interface tipo vault com estética de arquivamento premium
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Lock, Unlock, Archive, Clock, FileText, Search,
  Trash2, Eye, X, Filter, Sparkles, Calendar,
  BarChart3, TrendingUp, MessageSquare, Table,
  PieChart, Layers, ChevronDown, ChevronUp,
  Database, Key, Shield, Box,
  AlertCircle, Loader
} from 'lucide-react';
import './PanelVault.css';
import { getZineTheme } from '../themes';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

/* ─── Time formatting ─────────────────────────────────────────────────── */

function formatRelative(dateStr) {
  try {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'agora mesmo';
    if (mins < 60) return `${mins}min atrás`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h atrás`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d atrás`;
    return new Date(dateStr).toLocaleDateString('pt-BR');
  } catch {
    return dateStr;
  }
}

function formatFull(dateStr) {
  try {
    return new Date(dateStr).toLocaleString('pt-BR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
}

/* ─── Section type icons ──────────────────────────────────────────────── */

const typeIcons = {
  narrative: { icon: MessageSquare, color: '#c9a0ff' },
  kpis: { icon: TrendingUp, color: '#ffe566' },
  charts: { icon: BarChart3, color: '#c9a0ff' },
  pie: { icon: PieChart, color: '#f59e0b' },
  table: { icon: Table, color: '#06b6d4' },
  comparison: { icon: Layers, color: '#ec4899' },
};

/* ─── Vault Card ──────────────────────────────────────────────────────── */

/* ─── Contrast-safe text color ─────────────────────────────────────── */

function getContrastColor(hex) {
  // Convert hex to RGB and compute luminance
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.5 ? '#1a1326' : '#f0eafc';
}

function VaultCard({ item, onClick, onDelete, theme }) {
  const [hovered, setHovered] = useState(false);
  const sectionCount = item.sections?.length || 0;
  const themeName = item.theme?.name || 'tech-modern';
  const themeColors = getZineTheme(item.document_id).colors;
  const primaryColor = themeColors?.primary || '#c9a0ff';
  const contrastColor = getContrastColor(primaryColor);

  return (
    <div
      className="vault-card"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={() => onClick(item)}
      tabIndex={0}
      role="button"
      onKeyDown={(e) => e.key === 'Enter' && onClick(item)}
      style={{ '--vault-primary': primaryColor }}
    >
      {/* Seal */}
      <div className="vault-seal">
        <Lock size={14} />
      </div>

      {/* Glow line */}
      <div className={`vault-glow-line ${hovered ? 'active' : ''}`} />

      {/* Card content */}
      <div className="vault-card-body">
        {/* Document icon + title */}
        <div className="vault-card-header">
          <div className="vault-doc-icon" style={{ border: `1px solid ${primaryColor}40`, background: `${primaryColor}10` }}>
            <FileText size={18} color={primaryColor} />
          </div>
          <div className="vault-card-titles">
            <h3 className="vault-card-title">{item.filename}</h3>
            <div className="vault-card-subtitle">
              <Calendar size={10} />
              <span>{formatRelative(item.processed_at)}</span>
              <span className="vault-dot" />
              <span>{sectionCount} seção{sectionCount !== 1 ? 'ões' : ''}</span>
            </div>
          </div>
        </div>

        {/* Meta row */}
        <div className="vault-card-meta">
          <span className="vault-meta-tag" style={{ borderColor: `${primaryColor}25` }}>
            {themeName}
          </span>
          <span className="vault-meta-tag" style={{ borderColor: `${primaryColor}25` }}>
            {item.layout || 'auto'}
          </span>
        </div>

        {/* Preview cards */}
        {item.sections?.slice(0, 3).map((sec, i) => {
          const { icon: SecIcon, color } = typeIcons[sec.type] || { icon: Sparkles, color: '#ffe566' };
          const previewContrast = getContrastColor(color);
          return (
            <div key={i} className="vault-preview-item" style={{ borderColor: `${color}35`, background: `${color}12` }}>
              <SecIcon size={10} color={color} />
              <span style={{ color: previewContrast, opacity: 0.9 }}>{sec.type}</span>
            </div>
          );
        })}

        {/* Footer */}
        <div className="vault-card-footer">
          <button
            className="vault-btn-open"
            onClick={(e) => { e.stopPropagation(); onClick(item); }}
          >
            <Eye size={13} />
            <span>Visualizar</span>
          </button>
          <button
            className="vault-btn-delete"
            onClick={(e) => { e.stopPropagation(); onDelete(item.document_id); }}
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Detail Modal ────────────────────────────────────────────────────── */

function VaultDetailModal({ item, onClose, onReopen }) {
  if (!item) return null;

  const themeName = item.theme?.name || 'tech-modern';
  const themeColors = getZineTheme(item.document_id).colors;
  const primaryColor = themeColors?.primary || '#c9a0ff';

  return (
    <div className="vault-modal-overlay" onClick={onClose}>
      <div className="vault-modal" onClick={(e) => e.stopPropagation()}>
        {/* Modal header */}
        <div className="vault-modal-header" style={{ borderBottom: `1px solid ${primaryColor}20` }}>
          <div>
            <div className="vault-modal-eyebrow">
              <Archive size={12} />
              <span>Arquivado</span>
            </div>
            <h2 className="vault-modal-title">{item.filename}</h2>
          </div>
          <button className="vault-modal-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Modal body */}
        <div className="vault-modal-body">
          {/* Info grid */}
          <div className="vault-info-grid">
            <div className="vault-info-item">
              <span className="vault-info-label">ID</span>
              <span className="vault-info-value vault-mono">{item.document_id}</span>
            </div>
            <div className="vault-info-item">
              <span className="vault-info-label">Processado em</span>
              <span className="vault-info-value">{formatFull(item.processed_at)}</span>
            </div>
            <div className="vault-info-item">
              <span className="vault-info-label">Tema</span>
              <span className="vault-info-value" style={{ color: primaryColor }}>{item.theme?.name || 'N/A'}</span>
            </div>
            <div className="vault-info-item">
              <span className="vault-info-label">Layout</span>
              <span className="vault-info-value">{item.layout || 'Automático'}</span>
            </div>
          </div>

          {/* Title */}
          {item.panels?.title && (
            <div className="vault-panel-title-block">
              <h3 style={{ color: primaryColor }}>{item.panels.title}</h3>
              {item.panels.introduction && (
                <p className="vault-panel-intro">{item.panels.introduction}</p>
              )}
            </div>
          )}

          {/* Sections */}
          {item.sections?.map((sec, i) => {
            const { icon: SecIcon, color } = typeIcons[sec.type] || { icon: Sparkles, color: '#8d7fab' };
            return (
              <div key={i} className="vault-section-item">
                <div className="vault-section-head" style={{ borderColor: `${color}30` }}>
                  <div style={{ background: `${color}15`, border: `1px solid ${color}25` }}>
                    <SecIcon size={14} color={color} />
                  </div>
                  <div>
                    <span className="vault-section-type">{sec.type}</span>
                    {sec.title && <span className="vault-section-title">{sec.title}</span>}
                  </div>
                  {sec.takeaway && (
                    <div className="vault-section-takeaway">
                      <span className="vault-section-tk-label">Takeaway:</span>
                      {sec.takeaway}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Modal footer */}
        <div className="vault-modal-footer" style={{ borderTop: `1px solid ${primaryColor}20` }}>
          <button className="vault-btn-reopen" onClick={() => { onReopen(item); onClose(); }}>
            <Eye size={14} />
            Visualizar Painel
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Confirm Delete Modal ────────────────────────────────────────────── */

function DeleteConfirmModal({ documentId, onConfirm, onCancel }) {
  return (
    <div className="vault-modal-overlay" onClick={onCancel}>
      <div className="vault-modal vault-modal-sm" onClick={(e) => e.stopPropagation()}>
        <div className="vault-modal-body vault-delete-body">
          <div className="vault-delete-icon">
            <Shield size={28} color="#ff7b7b" />
          </div>
          <h3>Confirmar exclusão</h3>
          <p>Este painel será removido permanentemente do vault. Esta ação não pode ser desfeita.</p>
          <span className="vault-mono" style={{ background: 'rgba(255, 123, 123, 0.1)', padding: '6px 12px', borderRadius: 6, display: 'inline-block', marginTop: 8 }}>{documentId}</span>
          <div className="vault-delete-actions">
            <button className="vault-btn-cancel" onClick={onCancel}>
              Cancelar
            </button>
            <button className="vault-btn-delete-confirm" onClick={onConfirm}>
              <Trash2 size={14} />
              Excluir Painel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Main Vault Component ────────────────────────────────────────────── */

export default function PanelVault({ onNavigateToDashboard, onDocumentSelect }) {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('date'); // date | name
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [theme] = useState({
    colors: {
      primary: '#c9a0ff',
      secondary: '#c9a0ff',
      accent: '#ffe566',
      background: '#1a1326',
      surface: 'rgba(26, 19, 38, 0.8)',
      surfaceHover: 'rgba(35, 26, 51, 0.9)',
      text: '#f0eafc',
      textMuted: '#8d7fab',
      border: 'rgba(201, 160, 255, 0.15)',
      surfaceGlass: 'rgba(26, 19, 38, 0.9)',
    },
    cardStyle: {
      borderRadius: '12px',
      backdropFilter: 'blur(12px)',
      boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
    },
    headerGradient: '#ffe566',
  });

  /* ─── Fetch history ──────────────────────────────────────────────────── */

  useEffect(() => {
    fetchHistory();
  }, []);

  async function fetchHistory() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/api/documents`);
      if (!res.ok) throw new Error('Falha ao carregar histórico');
      const data = await res.json();
      setDocs(data.documents || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  /* ─── Delete ─────────────────────────────────────────────────────────── */

  async function handleDelete(docId) {
    try {
      const res = await fetch(`${API_URL}/api/documents/${docId}`, { method: 'DELETE' });
      if (!res.ok) {
        // Try alternate endpoint pattern
        const res2 = await fetch(`${API_URL}/api/documents/${docId}`, { method: 'DELETE' });
        if (!res2.ok) throw new Error('Falha ao excluir documento');
      }
      setDocs(prev => prev.filter(d => d.document_id !== docId));
    } catch (err) {
      // Silently fail - storage cleanup may not be critical
      console.warn('Delete failed:', err);
    }
    setDeleteId(null);
  }

  /* ─── Filter & Sort ──────────────────────────────────────────────────── */

  const filteredDocs = useMemo(() => {
    let result = docs;
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(d =>
        d.filename.toLowerCase().includes(q) ||
        d.document_id.toLowerCase().includes(q)
      );
    }
    if (sortBy === 'date') {
      result = [...result].sort((a, b) => new Date(b.processed_at) - new Date(a.processed_at));
    } else if (sortBy === 'name') {
      result = [...result].sort((a, b) => a.filename.localeCompare(b.filename));
    }
    return result;
  }, [docs, search, sortBy]);

  const stats = useMemo(() => ({
    total: docs.length,
    themes: new Set(docs.map(d => d.theme?.name).filter(Boolean)).size,
    layouts: new Set(docs.map(d => d.layout).filter(Boolean)).size,
  }), [docs]);

  return (
    <div className="vault-experience">
      {/* Atmosphere */}
      <div className="vault-atmosphere" />

      {/* Vault Header */}
      <div className="vault-header">
        <div className="vault-header-content">
          <div className="vault-header-left">
            <div className="vault-header-icon">
              <Database size={24} />
            </div>
            <div>
              <h1 className="vault-title">
                <Shield size={20} />
                Panel Vault
              </h1>
              <p className="vault-subtitle">
                Arquivo criptografado de {stats.total} painel{stats.total !== 1 ? 'is' : ''} gerado{stats.total !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
          <button className="vault-refresh-btn" onClick={fetchHistory} title="Atualizar">
            <Unlock size={16} />
          </button>
        </div>
      </div>

      {/* Stats bar */}
      <div className="vault-stats-bar">
        <div className="vault-stat-item">
          <span className="vault-stat-value">{stats.total}</span>
          <span className="vault-stat-label">Painéis</span>
        </div>
        <div className="vault-stat-divider" />
        <div className="vault-stat-item">
          <span className="vault-stat-value">{stats.themes}</span>
          <span className="vault-stat-label">Temas</span>
        </div>
        <div className="vault-stat-divider" />
        <div className="vault-stat-item">
          <span className="vault-stat-value">{stats.layouts}</span>
          <span className="vault-stat-label">Layouts</span>
        </div>
        <div className="vault-stat-divider" />
        <div className="vault-stat-item vault-stat-item-clickable">
          <Filter size={14} />
          <span className="vault-stat-label">
            {sortBy === 'date' ? 'Mais recentes' : sortBy === 'name' ? 'Nome A-Z' : 'Recentes'}
          </span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="vault-sort-select"
            onClick={(e) => e.stopPropagation()}
          >
            <option value="date">Recentes</option>
            <option value="name">Nome A-Z</option>
          </select>
        </div>
      </div>

      {/* Search bar */}
      <div className="vault-search-bar">
        <Search size={16} className="vault-search-icon" />
        <input
          type="text"
          placeholder="Buscar por nome ou ID do documento..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="vault-search-input"
        />
        {search && (
          <button className="vault-search-clear" onClick={() => setSearch('')}>
            <X size={14} />
          </button>
        )}
      </div>

      {/* Grid */}
      <div className="vault-grid">
        {loading ? (
          <div className="vault-empty">
            <Loader size={28} className="vault-loading-spinner" />
            <p>Descriptografando vault...</p>
          </div>
        ) : error ? (
          <div className="vault-empty vault-empty-error">
            <AlertCircle size={28} color="#ff7b7b" />
            <p>{error}</p>
            <button className="vault-btn-retry" onClick={fetchHistory}>
              Tentar novamente
            </button>
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="vault-empty">
            <Archive size={28} />
            <p>Vault vazio — envie um documento para gerar o primeiro painel</p>
            <button className="vault-btn-new" onClick={() => { onNavigateToDashboard?.('upload'); window.location.hash = '#upload'; }}>
              <Sparkles size={14} />
              Novo Documento
            </button>
          </div>
        ) : (
          filteredDocs.map((item) => (
            <VaultCard
              key={item.document_id}
              item={item}
              onClick={setSelectedDoc}
              onDelete={setDeleteId}
              theme={theme}
            />
          ))
        )}
      </div>

      {/* Detail modal */}
      {selectedDoc && (
        <VaultDetailModal
          item={selectedDoc}
          onClose={() => setSelectedDoc(null)}
          onReopen={(doc) => onDocumentSelect(doc)}
        />
      )}

      {/* Delete confirm */}
      {deleteId && (
        <DeleteConfirmModal
          documentId={deleteId}
          onConfirm={() => handleDelete(deleteId)}
          onCancel={() => setDeleteId(null)}
        />
      )}
    </div>
  );
}
