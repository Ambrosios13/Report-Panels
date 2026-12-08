import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  Upload, FileText, BarChart3, TrendingUp, AlertCircle, Sparkles,
  RefreshCw, Cpu, Check, ArrowLeft, History, Trash2, Search, Clock, Layers,
} from 'lucide-react';
import axios from 'axios';
import PanelEditor from './components/PanelEditor';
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
  const [providersInfo, setProvidersInfo] = useState(null);
  const [selectedProvider, setSelectedProvider] = useState('vllm');
  const [selectedModel, setSelectedModel] = useState('');
  const [loadingModels, setLoadingModels] = useState(false);
  const [modelsLastUpdated, setModelsLastUpdated] = useState(null);
  const [historyDocs, setHistoryDocs] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [loadingDocId, setLoadingDocId] = useState(null);
  const [historySearch, setHistorySearch] = useState('');
  const userSelectedRef = useRef(false);
  const selectedProviderRef = useRef('vllm');

  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const response = await axios.get(`${API_URL}/api/documents`, { timeout: 8000 });
      setHistoryDocs(response.data?.documents || []);
    } catch {
      // Keep current history list silently if backend is unreachable.
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    selectedProviderRef.current = selectedProvider;
  }, [selectedProvider]);

  const fetchModels = useCallback(async (silent = false) => {
    if (!silent) setLoadingModels(true);
    try {
      const response = await axios.get(`${API_URL}/api/llm/models`, { timeout: 8000 });
      const data = response.data;
      const providers = data.providers || null;
      setProvidersInfo(providers);
      setModelsLastUpdated(new Date().toLocaleTimeString('pt-BR'));

      if (!providers) return;

      const currentProv = selectedProviderRef.current;
      const currentHasModels = (providers[currentProv]?.models || []).length > 0;
      const fallbackOnlineProv = ['ollama', 'vllm'].find(
        (p) => (providers[p]?.models || []).length > 0
      );

      let nextProv = providers[currentProv] ? currentProv : (data.active_provider || 'vllm');
      if (!userSelectedRef.current && !currentHasModels && fallbackOnlineProv) {
        nextProv = fallbackOnlineProv;
      }

      setSelectedProvider(nextProv);
      selectedProviderRef.current = nextProv;

      const models = providers[nextProv]?.models || [];
      setSelectedModel((prev) => {
        if (prev && models.some((m) => m.id === prev)) return prev;
        if (nextProv === data.active_provider && data.active_model && models.some((m) => m.id === data.active_model)) {
          return data.active_model;
        }
        return models[0]?.id || '';
      });
    } catch {
      // Backend might be offline; keep current state silently.
    } finally {
      if (!silent) setLoadingModels(false);
    }
  }, []);

  useEffect(() => {
    fetchModels(false);
    fetchHistory();
  }, [fetchModels, fetchHistory]);

  useEffect(() => {
    if (activeTab !== 'upload' || uploading) return undefined;
    const intervalId = setInterval(() => fetchModels(true), 10000);
    const handleFocus = () => fetchModels(true);
    window.addEventListener('focus', handleFocus);
    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
    };
  }, [activeTab, uploading, fetchModels]);

  const handleProviderChange = (provider) => {
    userSelectedRef.current = true;
    setSelectedProvider(provider);
    selectedProviderRef.current = provider;
    const models = providersInfo?.[provider]?.models || [];
    setSelectedModel(models[0]?.id || '');
  };

  const handleSelectAvailableModel = (provider, modelId) => {
    userSelectedRef.current = true;
    setSelectedProvider(provider);
    selectedProviderRef.current = provider;
    setSelectedModel(modelId);
  };

  const handleFileUpload = useCallback(async (file) => {
    if (!file || uploading) return;

    setUploading(true);
    setError(null);
    setPanels(null);

    const formData = new FormData();
    formData.append('file', file);
    if (selectedProvider) formData.append('provider', selectedProvider);
    if (selectedModel) formData.append('model', selectedModel);

    try {
      const response = await axios.post(`${API_URL}/api/documents/process`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 0,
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
      fetchHistory();
    } catch (err) {
      const msg = err.response?.data?.detail || err.message || 'Erro ao processar documento';
      setError(msg);
    } finally {
      setUploading(false);
    }
  }, [selectedProvider, selectedModel, fetchHistory, uploading]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.files.length > 1) { setError("Envie apenas um arquivo por vez."); return; }
    handleFileUpload(e.dataTransfer.files[0]);
  }, [handleFileUpload]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleInputChange = useCallback((e) => {
    handleFileUpload(e.target.files[0]);
    e.target.value = '';
  }, [handleFileUpload]);

  const reset = () => {
    setDocument(null);
    setPanels(null);
    setTheme(null);
    setError(null);
    setActiveTab('upload');
    fetchHistory();
  };

  const backToMenu = () => {
    setError(null);
    setActiveTab('upload');
    fetchHistory();
  };

  const openHistoryTab = () => {
    setError(null);
    setActiveTab('history');
    fetchHistory();
  };

  const openHistoryPanel = async (docId) => {
    setLoadingDocId(docId);
    setError(null);
    try {
      const response = await axios.get(`${API_URL}/api/documents/${docId}/result`, { timeout: 15000 });
      const result = response.data;
      const panelData = result.panels;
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
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const msg = err.response?.data?.detail || err.message || 'Erro ao carregar painel do histórico';
      setError(msg);
    } finally {
      setLoadingDocId(null);
    }
  };

  const deleteHistoryPanel = async (e, docId) => {
    e.stopPropagation();
    try {
      await axios.delete(`${API_URL}/api/documents/${docId}`, { timeout: 8000 });
      setHistoryDocs((prev) => prev.filter((item) => item.document_id !== docId));
      if (document?.id === docId) {
        setDocument(null);
        setPanels(null);
        setTheme(null);
      }
    } catch (err) {
      const msg = err.response?.data?.detail || err.message || 'Erro ao excluir painel do histórico';
      setError(msg);
    }
  };

  const filteredHistory = historyDocs.filter((item) => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (item.title || '').toLowerCase().includes(q) ||
      (item.filename || '').toLowerCase().includes(q) ||
      (item.layout || '').toLowerCase().includes(q)
    );
  });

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
          <button
            type="button"
            onClick={backToMenu}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              background: 'transparent',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              textAlign: 'left',
            }}
            title="Voltar ao menu principal"
          >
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
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {activeTab !== 'upload' && (
              <button
                type="button"
                onClick={backToMenu}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 14px',
                  borderRadius: 8,
                  border: '1px solid #3b82f6',
                  background: 'rgba(59, 130, 246, 0.14)',
                  color: '#e2e8f0',
                  cursor: 'pointer',
                  fontSize: 13,
                  fontWeight: 600,
                  transition: 'all 0.2s',
                }}
              >
                <ArrowLeft size={14} />
                Voltar ao menu
              </button>
            )}

            <button
              type="button"
              onClick={openHistoryTab}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 14px',
                borderRadius: 8,
                border: activeTab === 'history' ? '1px solid #8b5cf6' : '1px solid #334155',
                background: activeTab === 'history' ? 'rgba(139, 92, 246, 0.18)' : 'transparent',
                color: activeTab === 'history' ? '#f1f5f9' : '#cbd5e1',
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 500,
                transition: 'all 0.2s',
              }}
            >
              <History size={14} />
              <span>Histórico</span>
              <span style={{
                fontSize: 11,
                padding: '1px 6px',
                borderRadius: 999,
                background: 'rgba(148, 163, 184, 0.16)',
                color: '#cbd5e1',
              }}>
                {historyDocs.length}
              </span>
            </button>

            {activeTab !== 'upload' && (
              <button
                type="button"
                onClick={reset}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 14px',
                  borderRadius: 8,
                  border: '1px solid #334155',
                  background: 'transparent',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  fontSize: 13,
                  fontWeight: 500,
                  transition: 'all 0.2s',
                }}
              >
                <Upload size={14} />
                Novo Documento
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main style={{ maxWidth: activeTab === 'dashboard' ? 'none' : 1440, margin: '0 auto', padding: activeTab === 'dashboard' ? 0 : '2rem' }}>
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
            {/* LLM Provider & Model Selector */}
            <div style={{
              width: '100%',
              maxWidth: 600,
              marginBottom: 16,
              padding: '14px 16px',
              borderRadius: 14,
              background: 'rgba(30, 41, 59, 0.55)',
              border: '1px solid #334155',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}>
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Cpu size={16} color="#94a3b8" />
                  <div style={{ display: 'flex', gap: 6 }}>
                    {['vllm', 'ollama'].map((prov) => {
                      const info = providersInfo?.[prov];
                      const isSelected = selectedProvider === prov;
                      const available = info?.available;
                      const count = info?.models?.length ?? 0;
                      return (
                        <button
                          key={prov}
                          type="button"
                          disabled={uploading}
                          onClick={() => handleProviderChange(prov)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '6px 12px',
                            borderRadius: 8,
                            border: isSelected ? '1px solid #3b82f6' : '1px solid #334155',
                            background: isSelected ? 'rgba(59, 130, 246, 0.18)' : 'transparent',
                            color: isSelected ? '#e2e8f0' : '#94a3b8',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: uploading ? 'not-allowed' : 'pointer',
                          }}
                        >
                          <span style={{
                            width: 7,
                            height: 7,
                            borderRadius: '50%',
                            background: available === true ? '#10b981' : available === false ? '#ef4444' : '#64748b',
                          }} />
                          <span>{prov === 'vllm' ? 'vLLM' : 'Ollama'}</span>
                          {info && (
                            <span style={{
                              fontSize: 10,
                              padding: '1px 5px',
                              borderRadius: 999,
                              background: count > 0 ? 'rgba(16, 185, 129, 0.18)' : 'rgba(100, 116, 139, 0.25)',
                              color: count > 0 ? '#6ee7b7' : '#94a3b8',
                            }}>
                              {count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 220 }}>
                  <select
                    value={selectedModel}
                    onChange={(e) => {
                      userSelectedRef.current = true;
                      setSelectedModel(e.target.value);
                    }}
                    disabled={uploading || loadingModels}
                    aria-label="Modelo LLM"
                    style={{
                      flex: 1,
                      padding: '6px 10px',
                      borderRadius: 8,
                      border: '1px solid #334155',
                      background: '#0f172a',
                      color: '#e2e8f0',
                      fontSize: 12,
                      outline: 'none',
                    }}
                  >
                    {(providersInfo?.[selectedProvider]?.models || []).length > 0 ? (
                      providersInfo[selectedProvider].models.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.parameter_size ? `${m.name} (${m.parameter_size})` : m.name}
                        </option>
                      ))
                    ) : (
                      <option value={selectedModel}>
                        {selectedModel || (providersInfo?.[selectedProvider]?.available === false ? 'Indisponível' : 'Padrão do servidor')}
                      </option>
                    )}
                  </select>
                  <button
                    type="button"
                    onClick={() => fetchModels(false)}
                    disabled={loadingModels || uploading}
                    title="Atualizar modelos disponíveis"
                    style={{
                      padding: 6,
                      borderRadius: 8,
                      border: '1px solid #334155',
                      background: 'transparent',
                      color: '#94a3b8',
                      cursor: loadingModels ? 'wait' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <RefreshCw size={14} style={loadingModels ? { animation: 'spin 1s linear infinite' } : undefined} />
                  </button>
                </div>
              </div>

              {/* Dynamic list of all available models across providers */}
              <div style={{
                borderTop: '1px solid rgba(51, 65, 85, 0.7)',
                paddingTop: 8,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: 11,
                  color: '#94a3b8',
                }}>
                  <span>Modelos detectados em tempo real</span>
                  {modelsLastUpdated && (
                    <span style={{ color: '#64748b' }}>Atualizado às {modelsLastUpdated}</span>
                  )}
                </div>

                {(() => {
                  const allModels = ['ollama', 'vllm'].flatMap((prov) =>
                    (providersInfo?.[prov]?.models || []).map((m) => ({ ...m, provider: prov }))
                  );
                  if (!providersInfo) {
                    return (
                      <span style={{ fontSize: 11, color: '#64748b' }}>
                        Verificando provedores disponíveis...
                      </span>
                    );
                  }
                  if (allModels.length === 0) {
                    return (
                      <span style={{ fontSize: 11, color: '#fca5a5' }}>
                        Nenhum modelo disponível no momento (vLLM e Ollama inacessíveis).
                      </span>
                    );
                  }
                  return (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {allModels.map((m) => {
                        const active = selectedProvider === m.provider && selectedModel === m.id;
                        return (
                          <button
                            key={`${m.provider}:${m.id}`}
                            type="button"
                            disabled={uploading}
                            onClick={() => handleSelectAvailableModel(m.provider, m.id)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              padding: '4px 9px',
                              borderRadius: 999,
                              border: active ? '1px solid #3b82f6' : '1px solid #334155',
                              background: active ? 'rgba(59, 130, 246, 0.2)' : 'rgba(15, 23, 42, 0.7)',
                              color: active ? '#e2e8f0' : '#cbd5e1',
                              fontSize: 11,
                              cursor: uploading ? 'not-allowed' : 'pointer',
                            }}
                          >
                            {active && <Check size={11} color="#60a5fa" />}
                            <span style={{
                              fontSize: 10,
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              color: m.provider === 'ollama' ? '#34d399' : '#93c5fd',
                            }}>
                              {m.provider}
                            </span>
                            <span>{m.name}</span>
                            {m.parameter_size && (
                              <span style={{ color: '#64748b' }}>({m.parameter_size})</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            </div>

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
                accept=".pdf,.docx,.txt,.csv,.json,.md,.markdown"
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
                Formatos aceitos: PDF, DOCX, TXT, CSV, JSON, MD (Markdown)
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

            {/* Recent Panels Preview */}
            {historyDocs.length > 0 && (
              <div style={{
                width: '100%',
                maxWidth: 600,
                marginTop: 28,
                padding: '16px 18px',
                borderRadius: 14,
                background: 'rgba(30, 41, 59, 0.45)',
                border: '1px solid #334155',
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 12,
                }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Clock size={14} color="#94a3b8" />
                    Painéis recentes
                  </span>
                  <button
                    type="button"
                    onClick={openHistoryTab}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#60a5fa',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Ver todos ({historyDocs.length})
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {historyDocs.slice(0, 4).map((doc) => (
                    <button
                      key={doc.document_id}
                      type="button"
                      disabled={loadingDocId === doc.document_id}
                      onClick={() => openHistoryPanel(doc.document_id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: 10,
                        border: '1px solid #334155',
                        background: 'rgba(15, 23, 42, 0.65)',
                        color: '#e2e8f0',
                        cursor: loadingDocId === doc.document_id ? 'wait' : 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: '#f1f5f9', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {doc.title || doc.filename}
                        </div>
                        <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                          {doc.filename} · {doc.sections_count ?? 0} seções · {doc.processed_at ? new Date(doc.processed_at).toLocaleString('pt-BR') : ''}
                        </div>
                      </div>
                      <span style={{ fontSize: 11, color: '#60a5fa', fontWeight: 600, flexShrink: 0 }}>
                        {loadingDocId === doc.document_id ? 'Abrindo...' : 'Abrir'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* History Tab */}
        {activeTab === 'history' && (
          <div style={{ maxWidth: 1040, margin: '0 auto' }}>
            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              marginBottom: 24,
            }}>
              <div>
                <h2 style={{ fontSize: 22, fontWeight: 700, color: '#f1f5f9', margin: 0 }}>
                  Histórico de Painéis Gerados
                </h2>
                <p style={{ fontSize: 13, color: '#94a3b8', marginTop: 4 }}>
                  Reabra qualquer painel salvo ou remova registros antigos.
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '7px 12px',
                  borderRadius: 8,
                  border: '1px solid #334155',
                  background: '#1e293b',
                }}>
                  <Search size={14} color="#64748b" />
                  <input
                    type="text"
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    placeholder="Buscar título ou arquivo..."
                    aria-label="Buscar no histórico"
                    style={{
                      background: 'transparent',
                      border: 'none',
                      outline: 'none',
                      color: '#e2e8f0',
                      fontSize: 13,
                      width: 200,
                    }}
                  />
                </div>
                <button
                  type="button"
                  onClick={fetchHistory}
                  disabled={loadingHistory}
                  title="Atualizar histórico"
                  style={{
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1px solid #334155',
                    background: '#1e293b',
                    color: '#cbd5e1',
                    cursor: loadingHistory ? 'wait' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  <RefreshCw size={14} style={loadingHistory ? { animation: 'spin 1s linear infinite' } : undefined} />
                </button>
              </div>
            </div>

            {loadingHistory && historyDocs.length === 0 ? (
              <div style={{ padding: 48, textAlign: 'center', color: '#94a3b8', fontSize: 14 }}>
                Carregando histórico...
              </div>
            ) : filteredHistory.length === 0 ? (
              <div style={{
                padding: '48px 24px',
                borderRadius: 16,
                border: '1px solid #334155',
                background: 'rgba(30, 41, 59, 0.45)',
                textAlign: 'center',
              }}>
                <History size={32} color="#64748b" style={{ margin: '0 auto 12px', display: 'block' }} />
                <div style={{ fontSize: 16, fontWeight: 600, color: '#e2e8f0', marginBottom: 6 }}>
                  {historyDocs.length === 0 ? 'Nenhum painel gerado ainda' : 'Nenhum painel corresponde à busca'}
                </div>
                <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 18 }}>
                  {historyDocs.length === 0
                    ? 'Envie um documento no menu principal para gerar seu primeiro painel.'
                    : 'Tente outro termo de busca.'}
                </div>
                <button
                  type="button"
                  onClick={backToMenu}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '9px 16px',
                    borderRadius: 8,
                    border: '1px solid #3b82f6',
                    background: 'rgba(59, 130, 246, 0.16)',
                    color: '#e2e8f0',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <ArrowLeft size={14} />
                  Voltar ao menu
                </button>
              </div>
            ) : (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                gap: 16,
              }}>
                {filteredHistory.map((doc) => (
                  <div
                    key={doc.document_id}
                    role="button"
                    tabIndex={0}
                    onClick={() => openHistoryPanel(doc.document_id)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') openHistoryPanel(doc.document_id); }}
                    style={{
                      padding: '18px 20px',
                      borderRadius: 14,
                      border: '1px solid #334155',
                      background: 'rgba(30, 41, 59, 0.55)',
                      cursor: loadingDocId === doc.document_id ? 'wait' : 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 14,
                      transition: 'border-color 0.2s, transform 0.2s',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                        <h3 style={{ fontSize: 15, fontWeight: 700, color: '#f1f5f9', margin: 0, lineHeight: 1.4 }}>
                          {doc.title || doc.filename}
                        </h3>
                        <button
                          type="button"
                          onClick={(e) => deleteHistoryPanel(e, doc.document_id)}
                          title="Excluir do histórico"
                          aria-label={`Excluir ${doc.title || doc.filename}`}
                          style={{
                            padding: 5,
                            borderRadius: 6,
                            border: '1px solid transparent',
                            background: 'transparent',
                            color: '#94a3b8',
                            cursor: 'pointer',
                            flexShrink: 0,
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      {doc.subtitle && (
                        <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 4, lineHeight: 1.4 }}>
                          {doc.subtitle}
                        </p>
                      )}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 10, fontSize: 12, color: '#cbd5e1' }}>
                        <FileText size={13} color="#60a5fa" />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{doc.filename}</span>
                      </div>
                    </div>

                    <div style={{
                      borderTop: '1px solid rgba(51, 65, 85, 0.7)',
                      paddingTop: 10,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      fontSize: 11,
                      color: '#94a3b8',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        {doc.layout && (
                          <span style={{ padding: '2px 7px', borderRadius: 999, background: 'rgba(59, 130, 246, 0.16)', color: '#93c5fd', fontWeight: 600 }}>
                            {doc.layout}
                          </span>
                        )}
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Layers size={11} />
                          {doc.sections_count ?? 0} seções
                        </span>
                      </div>
                      <span>
                        {loadingDocId === doc.document_id
                          ? 'Carregando...'
                          : doc.processed_at
                            ? new Date(doc.processed_at).toLocaleString('pt-BR')
                            : doc.document_id}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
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
            <PanelEditor key={document?.id} panels={panels} document={document} theme={theme}
              apiUrl={API_URL} provider={selectedProvider} model={selectedModel}
              onUpdate={updated => { setPanels(updated); setTheme(getTheme(updated.theme?.name)); fetchHistory(); }} />
          </div>
        )}
      </main>
    </div>
  );
}
