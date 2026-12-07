import React, { useState, useCallback } from 'react';
import { Upload, FileText, BarChart3, TrendingUp, AlertCircle, CheckCircle, Activity, Palette, History, Layers, Copy, X } from 'lucide-react';
import axios from 'axios';
import PanelEditor from './components/PanelEditor';
import PanelVault from './components/PanelVault';
import LandingPage from './components/LandingPage';
import { getTheme } from './themes';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';
const ACCEPTED_EXT = '.pdf,.docx,.txt,.csv,.json,.md';

const COLORS = {
  green: '#ffe566',
  blue: '#c9a0ff',
  red: '#ff7b7b',
  yellow: '#f59e0b',
  purple: '#c9a0ff',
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
  const [activeTab, setActiveTab] = useState('landing'); // 'landing' é a tela inicial (apresentação do projeto)
  const [vaultDocument, setVaultDocument] = useState(null);
  /* Estado para upload multi-arquivo */
  const [uploadMode, setUploadMode] = useState(null); // null | 'single' | 'multiple'
  const [detail, setDetail] = useState('equilibrado'); // resumo | equilibrado | completo
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [multiResults, setMultiResults] = useState(null);

  /* ─── Upload de arquivo único (fluxo original) ─────────────────────── */
  const handleFileUpload = useCallback(async (file) => {
    if (!file) return;

    setUploading(true);
    setError(null);
    setPanels(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('detail', detail);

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
  }, [detail]);

  /* ─── Upload multi-arquivo ─────────────────────────────────────────── */
  const handleMultiUpload = useCallback(async () => {
    if (selectedFiles.length === 0 || !uploadMode) return;

    setUploading(true);
    setError(null);
    setPanels(null);
    setMultiResults(null);

    const formData = new FormData();
    selectedFiles.forEach((f) => formData.append('files', f));
    formData.append('mode', uploadMode);
    formData.append('detail', detail);

    try {
      const response = await axios.post(`${API_URL}/api/documents/process-multi`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 600000,
      });

      const data = response.data;

      if (uploadMode === 'single') {
        // Resposta é um DocumentProcessResponse direto
        const panelData = data.panels;
        const themeConfig = panelData.theme || {};
        const currentTheme = getTheme(themeConfig.name);
        setDocument({
          id: data.document_id,
          name: data.filename,
          processedAt: new Date(data.processed_at).toLocaleString('pt-BR'),
        });
        setPanels(panelData);
        setTheme(currentTheme);
        setActiveTab('dashboard');
      } else {
        // Resposta é { results: [...], total }
        setMultiResults(data.results);
      }
    } catch (err) {
      const msg = err.response?.data?.detail || err.message || 'Erro ao processar documentos';
      setError(msg);
    } finally {
      setUploading(false);
    }
  }, [selectedFiles, uploadMode, detail]);

  const handleAddFiles = useCallback((fileList) => {
    const arr = Array.from(fileList);
    setSelectedFiles((prev) => [...prev, ...arr]);
  }, []);

  const handleRemoveFile = useCallback((idx) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (uploadMode) {
      handleAddFiles(e.dataTransfer.files);
    } else {
      const file = e.dataTransfer.files[0];
      if (file) handleFileUpload(file);
    }
  }, [handleFileUpload, handleAddFiles, uploadMode]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleInputChange = useCallback((e) => {
    if (uploadMode) {
      handleAddFiles(e.target.files);
    } else {
      const file = e.target.files[0];
      if (file) handleFileUpload(file);
    }
    e.target.value = '';
  }, [handleFileUpload, handleAddFiles, uploadMode]);

  const reset = () => {
    setDocument(null);
    setPanels(null);
    setTheme(null);
    setError(null);
    setVaultDocument(null);
    setUploadMode(null);
    setSelectedFiles([]);
    setMultiResults(null);
    setActiveTab('upload');
  };

  const handleDocumentSelect = useCallback(async (doc) => {
    setError(null);
    try {
      // A lista do histórico não traz o painel; busca o resultado completo.
      const { data } = await axios.get(`${API_URL}/api/documents/${encodeURIComponent(doc.document_id)}/result`);
      setVaultDocument(data);
      setActiveTab('dashboard');
    } catch (err) {
      setError(err.response?.data?.detail || 'Não foi possível abrir o painel salvo');
    }
  }, []);

  if (activeTab === 'landing') {
    return (
      <LandingPage
        onStart={() => { setError(null); setActiveTab('upload'); }}
        onOpenHistory={() => setActiveTab('history')}
      />
    );
  }

  return (
    <div className="app-shell" style={{ minHeight: '100vh', background: '#1a1326' }}>
      {/* Header */}
      <header style={{
        background: 'linear-gradient(135deg, #1a1326 0%, #231a33 100%)',
        borderBottom: '1px solid #3d2e56',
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
          <div
            style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}
            onClick={() => setActiveTab('landing')}
            title="Voltar para a página inicial"
          >
            <div style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              background: '#ffe566',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <span className="app-mark">LLM</span>
            </div>
            <div>
              <h1 style={{ fontSize: 20, fontWeight: 700, color: '#f0eafc', letterSpacing: '-0.5px' }}>
                Panel_Builder
              </h1>
              <p style={{ fontSize: 11, color: '#8d7fab', fontWeight: 500 }}>
                Painéis visuais com Inteligência Artificial
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={() => setActiveTab('history')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 16px',
                borderRadius: 8,
                border: activeTab === 'history' ? '1px solid #c9a0ff' : '1px solid #3d2e56',
                background: activeTab === 'history' ? 'rgba(201, 160, 255, 0.1)' : 'transparent',
                color: activeTab === 'history' ? '#c9a0ff' : '#a99cc4',
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 500,
                transition: 'all 0.2s',
              }}
              onMouseEnter={e => {
                if (activeTab !== 'history') { e.target.style.borderColor = '#6b5a8c'; e.target.style.color = '#f0eafc'; }
              }}
              onMouseLeave={e => {
                if (activeTab !== 'history') { e.target.style.borderColor = '#3d2e56'; e.target.style.color = '#a99cc4'; }
              }}
            >
              <History size={14} />
              Histórico
            </button>
            <button
              onClick={reset}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 16px',
                borderRadius: 8,
                border: '1px solid #3d2e56',
                background: 'transparent',
                color: '#a99cc4',
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 500,
                transition: 'all 0.2s',
              }}
              onMouseEnter={e => { e.target.style.borderColor = '#6b5a8c'; e.target.style.color = '#f0eafc'; }}
              onMouseLeave={e => { e.target.style.borderColor = '#3d2e56'; e.target.style.color = '#a99cc4'; }}
            >
              <Upload size={14} />
              Novo Documento
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main style={{ maxWidth: activeTab === 'dashboard' ? 'none' : 1440, margin: '0 auto', padding: activeTab === 'dashboard' ? 0 : '2rem' }}>
        {/* Error */}
        {error && (
          <div style={{
            background: '#2a1424',
            border: '1px solid #ff7b7b',
            borderRadius: 12,
            padding: '16px 20px',
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}>
            <AlertCircle size={20} color="#ff7b7b" />
            <span style={{ fontSize: 14, color: '#ffb0b0' }}>{error}</span>
          </div>
        )}

        {/* Upload Tab */}
        {activeTab === 'upload' && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 'calc(100vh - 160px)' }}>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

            {!uploading && !multiResults && (
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24, fontSize: 13, color: '#a99cc4' }}>
                Nível de detalhe
                <select value={detail} onChange={e => setDetail(e.target.value)} style={{ padding: '8px 12px', background: '#231a33', color: '#f0eafc', border: '1px solid #ffe566' }}>
                  <option value="resumo">Resumo: só o essencial</option>
                  <option value="equilibrado">Equilibrado</option>
                  <option value="completo">Completo: sem deixar nada de fora</option>
                </select>
              </label>
            )}

            {/* ── Escolha do modo (quando nenhum foi selecionado) ───────── */}
            {!uploadMode && !uploading && (
              <>
                <h2 style={{ fontSize: 24, fontWeight: 700, color: '#f0eafc', marginBottom: 8, textAlign: 'center' }}>
                  Como você quer gerar?
                </h2>
                <p style={{ fontSize: 14, color: '#a99cc4', marginBottom: 32, textAlign: 'center' }}>
                  Formatos aceitos: PDF, DOCX, TXT, CSV, JSON, MD
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 20, width: '100%', maxWidth: 680 }}>
                  {/* Opção 1: Painel único com N arquivos */}
                  <button
                    onClick={() => setUploadMode('single')}
                    style={{
                      padding: '36px 28px', borderRadius: 16, textAlign: 'left', cursor: 'pointer',
                      background: 'rgba(35, 26, 51, 0.5)', border: '1px solid #3d2e56', transition: 'all 0.2s',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = '#c9a0ff'; e.currentTarget.style.transform = 'translateY(-3px)'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = '#3d2e56'; e.currentTarget.style.transform = 'translateY(0)'; }}
                  >
                    <Layers size={28} color="#c9a0ff" style={{ marginBottom: 16 }} />
                    <div style={{ fontSize: 18, fontWeight: 700, color: '#f0eafc', marginBottom: 8 }}>
                      Painel único
                    </div>
                    <p style={{ fontSize: 13, color: '#a99cc4', lineHeight: 1.5, margin: 0 }}>
                      Combine o conteúdo de um ou vários arquivos em um único painel consolidado.
                    </p>
                  </button>

                  {/* Opção 2: Vários painéis (um por arquivo) */}
                  <button
                    onClick={() => setUploadMode('multiple')}
                    style={{
                      padding: '36px 28px', borderRadius: 16, textAlign: 'left', cursor: 'pointer',
                      background: 'rgba(35, 26, 51, 0.5)', border: '1px solid #3d2e56', transition: 'all 0.2s',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = '#c9a0ff'; e.currentTarget.style.transform = 'translateY(-3px)'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = '#3d2e56'; e.currentTarget.style.transform = 'translateY(0)'; }}
                  >
                    <Copy size={28} color="#c9a0ff" style={{ marginBottom: 16 }} />
                    <div style={{ fontSize: 18, fontWeight: 700, color: '#f0eafc', marginBottom: 8 }}>
                      Vários painéis
                    </div>
                    <p style={{ fontSize: 13, color: '#a99cc4', lineHeight: 1.5, margin: 0 }}>
                      Gere um painel independente para cada arquivo enviado.
                    </p>
                  </button>
                </div>

                {/* Atalho: arrastar um arquivo único funciona direto */}
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  style={{
                    width: '100%', maxWidth: 680, marginTop: 32, padding: '24px',
                    borderRadius: 14, border: '2px dashed #3d2e56', textAlign: 'center',
                    background: 'rgba(35, 26, 51, 0.3)', position: 'relative',
                  }}
                >
                  <input
                    type="file"
                    accept={ACCEPTED_EXT}
                    onChange={handleInputChange}
                    style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
                  />
                  <p style={{ fontSize: 13, color: '#8d7fab', margin: 0 }}>
                    <Upload size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} />
                    Ou arraste um arquivo aqui para gerar um painel rápido
                  </p>
                </div>
              </>
            )}

            {/* ── Área de seleção de arquivos (modo escolhido) ─────────── */}
            {uploadMode && !uploading && !multiResults && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8, width: '100%', maxWidth: 640 }}>
                  <button
                    onClick={() => { setUploadMode(null); setSelectedFiles([]); }}
                    style={{
                      background: 'none', border: 'none', color: '#8d7fab', cursor: 'pointer',
                      fontSize: 13, fontFamily: 'inherit', padding: '4px 8px',
                    }}
                  >
                    ← voltar
                  </button>
                </div>

                <h2 style={{ fontSize: 22, fontWeight: 700, color: '#f0eafc', marginBottom: 6, textAlign: 'center' }}>
                  {uploadMode === 'single' ? 'Painel único' : 'Vários painéis'}
                </h2>
                <p style={{ fontSize: 13, color: '#a99cc4', marginBottom: 24, textAlign: 'center' }}>
                  {uploadMode === 'single'
                    ? 'Selecione um ou mais arquivos para combinar em um painel.'
                    : 'Selecione os arquivos — cada um gerará um painel independente.'}
                </p>

                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  style={{
                    width: '100%', maxWidth: 640, padding: '36px 32px',
                    borderRadius: 16, border: '2px dashed #3d2e56',
                    background: 'rgba(35, 26, 51, 0.5)', textAlign: 'center',
                    position: 'relative', cursor: 'pointer',
                  }}
                >
                  <input
                    type="file"
                    accept={ACCEPTED_EXT}
                    multiple
                    onChange={handleInputChange}
                    style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
                  />
                  <Upload size={28} color="#c9a0ff" style={{ marginBottom: 12 }} />
                  <p style={{ fontSize: 14, color: '#a99cc4', margin: 0 }}>
                    Arraste ou clique para adicionar arquivos
                  </p>
                </div>

                {/* Lista de arquivos selecionados */}
                {selectedFiles.length > 0 && (
                  <div style={{ width: '100%', maxWidth: 640, marginTop: 20, display: 'grid', gap: 8 }}>
                    {selectedFiles.map((f, i) => (
                      <div key={`${f.name}-${i}`} style={{
                        display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px',
                        borderRadius: 10, background: 'rgba(35, 26, 51, 0.6)', border: '1px solid #3d2e56',
                      }}>
                        <FileText size={16} color="#8d7fab" />
                        <span style={{ flex: 1, fontSize: 13, color: '#f0eafc', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {f.name}
                        </span>
                        <span style={{ fontSize: 11, color: '#8d7fab' }}>
                          {(f.size / 1024).toFixed(0)} KB
                        </span>
                        <button
                          onClick={() => handleRemoveFile(i)}
                          style={{ background: 'none', border: 'none', color: '#8d7fab', cursor: 'pointer', padding: 2, display: 'flex' }}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}

                    <button
                      onClick={handleMultiUpload}
                      disabled={selectedFiles.length === 0}
                      style={{
                        marginTop: 16, padding: '14px 24px', borderRadius: 12, border: 'none', cursor: 'pointer',
                        background: '#ffe566', color: '#1a1326',
                        fontSize: 15, fontWeight: 600, fontFamily: 'inherit', transition: 'all 0.2s',
                      }}
                    >
                      {uploadMode === 'single'
                        ? `Gerar painel com ${selectedFiles.length} arquivo${selectedFiles.length > 1 ? 's' : ''}`
                        : `Gerar ${selectedFiles.length} painel${selectedFiles.length > 1 ? 's' : ''}`}
                    </button>
                  </div>
                )}
              </>
            )}

            {/* ── Processando ─────────────────────────────────────────── */}
            {uploading && (
              <div style={{ textAlign: 'center' }}>
                <div style={{
                  width: 56, height: 56, margin: '0 auto 20px',
                  border: '3px solid #c9a0ff', borderTopColor: 'transparent',
                  borderRadius: '50%', animation: 'spin 1s linear infinite',
                }} />
                <h2 style={{ fontSize: 20, fontWeight: 700, color: '#f0eafc', marginBottom: 8 }}>
                  Processando com IA...
                </h2>
                <p style={{ fontSize: 14, color: '#a99cc4' }}>
                  {selectedFiles.length > 1
                    ? `Analisando ${selectedFiles.length} arquivos. Isso pode levar alguns minutos.`
                    : 'A IA está analisando o conteúdo...'}
                </p>
              </div>
            )}

            {/* ── Resultados múltiplos ────────────────────────────────── */}
            {multiResults && (
              <div style={{ width: '100%', maxWidth: 720 }}>
                <h2 style={{ fontSize: 22, fontWeight: 700, color: '#f0eafc', marginBottom: 20 }}>
                  {multiResults.filter(r => r.status === 'success').length} de {multiResults.length} painéis gerados
                </h2>
                <div style={{ display: 'grid', gap: 12 }}>
                  {multiResults.map((r, i) => (
                    <div key={i} style={{
                      display: 'flex', alignItems: 'center', gap: 14, padding: '14px 18px',
                      borderRadius: 12, background: 'rgba(35, 26, 51, 0.6)', border: '1px solid #3d2e56',
                    }}>
                      {r.status === 'success' ? (
                        <CheckCircle size={18} color="#ffe566" />
                      ) : (
                        <AlertCircle size={18} color="#ff7b7b" />
                      )}
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 14, fontWeight: 600, color: '#f0eafc' }}>{r.filename}</div>
                        {r.status === 'error' && (
                          <div style={{ fontSize: 12, color: '#ffb0b0', marginTop: 2 }}>{r.detail}</div>
                        )}
                      </div>
                      {r.status === 'success' && (
                        <button
                          onClick={() => {
                            const panelData = r.panels;
                            const themeConfig = panelData.theme || {};
                            const currentTheme = getTheme(themeConfig.name);
                            setDocument({
                              id: r.document_id,
                              name: r.filename,
                              processedAt: new Date(r.processed_at).toLocaleString('pt-BR'),
                            });
                            setPanels(panelData);
                            setTheme(currentTheme);
                            setActiveTab('dashboard');
                          }}
                          style={{
                            padding: '6px 14px', borderRadius: 8, border: '1px solid #3d2e56',
                            background: 'transparent', color: '#ffe566', cursor: 'pointer',
                            fontSize: 12, fontWeight: 500, fontFamily: 'inherit',
                          }}
                        >
                          Ver painel →
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <button
                  onClick={reset}
                  style={{
                    marginTop: 20, padding: '10px 20px', borderRadius: 10, border: '1px solid #3d2e56',
                    background: 'transparent', color: '#a99cc4', cursor: 'pointer',
                    fontSize: 13, fontWeight: 500, fontFamily: 'inherit',
                  }}
                >
                  ← Novo processamento
                </button>
              </div>
            )}
          </div>
        )}

        {/* Dashboard Tab */}
        {(activeTab === 'dashboard') && (panels && theme || vaultDocument) && (
          <div style={{
            '--theme-primary': vaultDocument ? '#c9a0ff' : theme.colors.primary,
            '--theme-secondary': vaultDocument ? '#c9a0ff' : theme.colors.secondary,
            '--theme-accent': vaultDocument ? '#ffe566' : theme.colors.accent,
            '--theme-bg': vaultDocument ? '#1a1326' : theme.colors.background,
            '--theme-surface': vaultDocument ? 'rgba(26, 19, 38, 0.8)' : theme.colors.surface,
            '--theme-surface-hover': vaultDocument ? 'rgba(35, 26, 51, 0.9)' : theme.colors.surfaceHover,
            '--theme-text': vaultDocument ? '#f0eafc' : theme.colors.text,
            '--theme-text-muted': vaultDocument ? '#8d7fab' : theme.colors.textMuted,
            '--theme-border': vaultDocument ? 'rgba(201, 160, 255, 0.15)' : theme.colors.border,
            '--theme-gradient': vaultDocument ? '#ffe566' : theme.headerGradient,
            '--theme-btn-gradient': vaultDocument ? '#ffe566' : theme.buttonGradient,
            '--theme-tag-bg': vaultDocument ? 'rgba(201, 160, 255, 0.1)' : theme.tagBg,
            '--theme-tag-color': vaultDocument ? '#ffe566' : theme.tagColor,
            '--theme-radius': vaultDocument ? '12px' : theme.cardStyle.borderRadius,
            '--theme-blur': vaultDocument ? 'blur(12px)' : theme.cardStyle.backdropFilter,
            '--theme-shadow': vaultDocument ? '0 8px 32px rgba(0, 0, 0, 0.4)' : theme.cardStyle.boxShadow,
            '--theme-glow': vaultDocument ? 'true' : theme.glowEffect ? 'true' : 'false',
            background: vaultDocument ? '#1a1326' : theme.colors.background,
            color: vaultDocument ? '#f0eafc' : theme.colors.text,
            minHeight: 'calc(100vh - 64px)',
            transition: 'all 0.4s ease',
          }}>
            <PanelEditor
              key={vaultDocument?.document_id || document?.id}
              panels={vaultDocument?.panels || panels}
              document={vaultDocument ? { id: vaultDocument.document_id, name: vaultDocument.filename, processedAt: new Date(vaultDocument.processed_at).toLocaleString('pt-BR') } : document}
              theme={vaultDocument ? getTheme(vaultDocument.theme?.name || vaultDocument.panels?.theme?.name || 'tech-modern') : theme}
              onPanelsChange={(next) => {
                if (vaultDocument) {
                  setVaultDocument(v => v && ({ ...v, panels: next, theme: next.theme }));
                } else {
                  setPanels(next);
                  setTheme(getTheme(next.theme?.name));
                }
              }}
            />
          </div>
        )}

        {/* History / Vault Tab */}
        {activeTab === 'history' && (
          <PanelVault
            onDocumentSelect={handleDocumentSelect}
            onNavigateToDashboard={(tab) => setActiveTab(tab)}
          />
        )}
      </main>
    </div>
  );
}
