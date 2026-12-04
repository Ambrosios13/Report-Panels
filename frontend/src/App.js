import React, { useState, useCallback } from 'react';
import { Upload, FileText, BarChart3, TrendingUp, AlertCircle, CheckCircle, Activity, Sparkles, Palette } from 'lucide-react';
import axios from 'axios';
import PanelDashboard from './components/PanelDashboard';
import { getTheme } from './themes';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const COLORS = {
  green: '#10b981',
  blue: '#3b82f6',
  red: '#ef4444',
  yellow: '#f59e0b',
  purple: '#8b5cf6',
  cyan: '#06b6d4',
  pink: '#ec4899',
  orange: '#f97316',
};

export default function App() {
  const [uploading, setUploading] = useState(false);
  const [document, setDocument] = useState(null);
  const [panels, setPanels] = useState(null);
  const [theme, setTheme] = useState(null);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('upload');

  const handleFileUpload = useCallback(async (file) => {
    if (!file) return;

    setUploading(true);
    setError(null);
    setPanels(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post(`${API_URL}/api/documents/process`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 300000,
      });

      const result = response.data;
      const panelData = result.panels;

      // Extrair tema da resposta do LLM
      const themeConfig = panelData.theme || {};
      const currentTheme = getTheme(themeConfig.name);

      setDocument({
        id: result.document_id,
        name: result.filename,
        processedAt: new Date(result.processed_at).toLocaleString('pt-BR'),
      });
      setPanels(panelData);
      setTheme(currentTheme);
      setActiveTab('dashboard');
    } catch (err) {
      const msg = err.response?.data?.detail || err.message || 'Erro ao processar documento';
      setError(msg);
    } finally {
      setUploading(false);
    }
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  }, [handleFileUpload]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleInputChange = useCallback((e) => {
    const file = e.target.files[0];
    if (file) handleFileUpload(file);
  }, [handleFileUpload]);

  const reset = () => {
    setDocument(null);
    setPanels(null);
    setTheme(null);
    setError(null);
    setActiveTab('upload');
  };

  return (
    <div style={{ minHeight: '100vh', background: '#0f172a' }}>
      {/* Header */}
      <header style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
        borderBottom: '1px solid #334155',
        padding: '0 2rem',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        backdropFilter: 'blur(12px)',
      }}>
        <div style={{
          maxWidth: 1440,
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: 64,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Sparkles size={22} color="white" />
            </div>
            <div>
              <h1 style={{ fontSize: 20, fontWeight: 700, color: '#f1f5f9', letterSpacing: '-0.5px' }}>
                LLM Panel Builder
              </h1>
              <p style={{ fontSize: 11, color: '#64748b', fontWeight: 500 }}>
                Painéis visuais com Inteligência Artificial
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={reset}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 16px',
                borderRadius: 8,
                border: '1px solid #334155',
                background: 'transparent',
                color: '#94a3b8',
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 500,
                transition: 'all 0.2s',
              }}
              onMouseEnter={e => { e.target.style.borderColor = '#475569'; e.target.style.color = '#e2e8f0'; }}
              onMouseLeave={e => { e.target.style.borderColor = '#334155'; e.target.style.color = '#94a3b8'; }}
            >
              <Upload size={14} />
              Novo Documento
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main style={{ maxWidth: 1440, margin: '0 auto', padding: '2rem' }}>
        {/* Error */}
        {error && (
          <div style={{
            background: '#1c1017',
            border: '1px solid #7f1d1d',
            borderRadius: 12,
            padding: '16px 20px',
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}>
            <AlertCircle size={20} color="#ef4444" />
            <span style={{ fontSize: 14, color: '#fca5a5' }}>{error}</span>
          </div>
        )}

        {/* Upload Tab */}
        {activeTab === 'upload' && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 'calc(100vh - 160px)' }}>
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              style={{
                width: '100%',
                maxWidth: 600,
                padding: '48px 40px',
                borderRadius: 20,
                border: '2px dashed #334155',
                background: 'rgba(30, 41, 59, 0.5)',
                textAlign: 'center',
                cursor: uploading ? 'wait' : 'pointer',
                transition: 'all 0.3s ease',
                position: 'relative',
              }}
              onMouseEnter={e => {
                if (!uploading) {
                  e.currentTarget.style.borderColor = '#3b82f6';
                  e.currentTarget.style.background = 'rgba(30, 41, 59, 0.8)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = '#334155';
                e.currentTarget.style.background = 'rgba(30, 41, 59, 0.5)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <input
                type="file"
                accept=".pdf,.docx,.txt,.csv,.json"
                onChange={handleInputChange}
                disabled={uploading}
                style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
              />

              <div style={{
                width: 72,
                height: 72,
                borderRadius: 18,
                background: 'rgba(59, 130, 246, 0.1)',
                border: '1px solid rgba(59, 130, 246, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 20px',
              }}>
                <FileText size={32} color="#3b82f6" />
              </div>

              <h2 style={{ fontSize: 22, fontWeight: 700, color: '#f1f5f9', marginBottom: 8 }}>
                {uploading ? 'Processando com IA...' : 'Envie seu documento'}
              </h2>

              <p style={{ fontSize: 14, color: '#94a3b8', marginBottom: 24, lineHeight: 1.6 }}>
                Arraste e solte ou clique para selecionar.<br />
                Formatos aceitos: PDF, DOCX, TXT, CSV, JSON
              </p>

              {uploading && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  padding: '12px 20px',
                  borderRadius: 10,
                  background: 'rgba(59, 130, 246, 0.1)',
                  border: '1px solid rgba(59, 130, 246, 0.2)',
                }}>
                  <div style={{
                    width: 20,
                    height: 20,
                    border: '2px solid #3b82f6',
                    borderTopColor: 'transparent',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite',
                  }} />
                  <span style={{ fontSize: 13, color: '#93c5fd', fontWeight: 500 }}>
                    A IA está analisando o conteúdo...
                  </span>
                  <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                </div>
              )}
            </div>

            {/* Feature cards */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 16,
              marginTop: 40,
              width: '100%',
              maxWidth: 600,
            }}>
              {[
                { icon: Sparkles, label: 'Análise com IA', desc: 'Extração inteligente' },
                { icon: BarChart3, label: 'Painéis Visuais', desc: 'Gráficos interativos' },
                { icon: TrendingUp, label: 'Insights', desc: 'Dados acionáveis' },
              ].map(({ icon: Icon, label, desc }, i) => (
                <div key={i} style={{
                  padding: '16px 12px',
                  borderRadius: 12,
                  background: 'rgba(30, 41, 59, 0.4)',
                  border: '1px solid #334155',
                  textAlign: 'center',
                }}>
                  <Icon size={20} color="#64748b" style={{ margin: '0 auto 8px', display: 'block' }} />
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1' }}>{label}</div>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{desc}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && panels && theme && (
          <div style={{
            '--theme-primary': theme.colors.primary,
            '--theme-secondary': theme.colors.secondary,
            '--theme-accent': theme.colors.accent,
            '--theme-bg': theme.colors.background,
            '--theme-surface': theme.colors.surface,
            '--theme-surface-hover': theme.colors.surfaceHover,
            '--theme-text': theme.colors.text,
            '--theme-text-muted': theme.colors.textMuted,
            '--theme-border': theme.colors.border,
            '--theme-gradient': theme.headerGradient,
            '--theme-btn-gradient': theme.buttonGradient,
            '--theme-tag-bg': theme.tagBg,
            '--theme-tag-color': theme.tagColor,
            '--theme-radius': theme.cardStyle.borderRadius,
            '--theme-blur': theme.cardStyle.backdropFilter,
            '--theme-shadow': theme.cardStyle.boxShadow,
            '--theme-glow': theme.glowEffect ? 'true' : 'false',
            background: theme.colors.background,
            color: theme.colors.text,
            minHeight: 'calc(100vh - 64px)',
            transition: 'all 0.4s ease',
          }}>
            {/* Theme Badge */}
            <div style={{
              position: 'fixed',
              top: 80,
              right: 20,
              padding: '6px 14px',
              borderRadius: theme.cardStyle.borderRadius,
              background: theme.tagBg,
              border: `1px solid ${theme.colors.border}`,
              fontSize: 12,
              fontWeight: 600,
              color: theme.tagColor,
              zIndex: 100,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              backdropFilter: 'blur(8px)',
              boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
            }}>
              <Palette size={14} />
              {theme.name}
            </div>

            <PanelDashboard panels={panels} document={document} theme={theme} />
          </div>
        )}
      </main>
    </div>
  );
}
