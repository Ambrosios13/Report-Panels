/**
 * PanelDashboard v3.0 — Visual Premium
 * Design system completo com glassmorphism, gradientes animados,
 * tipografia refinada e consistência visual em todas as seções.
 */

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { LAYOUTS, resolveLayout, normalizeSections, sectionSpan, resolveDesign, sectionTreatment, resolveFamily, roleLabel } from '../panelModel';
import { renderMarkdown, renderInlineMarkdown, panelToMarkdown } from '../markdownText';
import './PanelDashboard.css';
import './PanelIdentity.css';
import PanelLanding from './PanelLanding';
import DataExplorer from './DataExplorer';
import DocumentFindings from './DocumentFindings';
import './PanelPolish.css';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  ComposedChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from 'recharts';
import {
  BarChart3, TrendingUp, TrendingDown, Minus, FileText,
  Info, Check, Zap, TrendingDown as TrendingDownIcon,
  Activity, Target, Award, Clock, Layers, Grid3X3,
  ArrowRight, Star, AlertTriangle, CheckCircle, Sparkles,
  BarChart as BarChartIcon, TrendingUp as TrendingUpDouble,
  PieChart as PieChartIcon, Table as TableIcon, MessageSquare,
  List, Eye, Gauge as GaugeIcon, Hexagon, Map,
  ArrowUpRight, ArrowDownRight, Minus as MinusIcon,
  TrendingUp as TrendingUpIcon, Shield, EyeOff,
  ChevronRight, Play, Pause, RotateCcw,
  Calendar, Download, Share2, Search, Settings
} from 'lucide-react';

/* ─── Helpers ─────────────────────────────────────────────────────────────── */

const safeRender = (val) => {
  if (val == null) return 'N/A';
  if (typeof val === 'object') {
    try {
      const arr = val;
      if (Array.isArray(val)) {
        return val.map(v => safeRender(v)).join(', ');
      }
      return Object.entries(val).map(([k, v]) => `${k}: ${safeRender(v)}`).join(', ');
    } catch {
      return String(val);
    }
  }
  return String(val);
};

const formatValue = (val, unit) => {
  if (val == null) return 'N/A';
  const num = typeof val === 'number' ? val : NaN;
  if (!isNaN(num)) {
    if (Math.abs(num) >= 1000000) return `${(num / 1000000).toFixed(1)}M${unit || ''}`;
    if (Math.abs(num) >= 1000) return `${(num / 1000).toFixed(1)}K${unit || ''}`;
  }
  return `${val}${unit ? ` ${unit}` : ''}`;
};

const generateChartColors = (theme) => {
  const { primary, secondary, accent } = theme.colors;
  return [primary, secondary, accent, primary + 'CC', secondary + 'CC', accent + 'CC', primary + '88', secondary + '88'];
};

const trendColorMap = (theme) => ({
  up: theme.colors.accent,
  down: '#ef4444',
  stable: theme.colors.textMuted,
  positive: theme.colors.accent,
  negative: '#ef4444',
  neutral: theme.colors.textMuted,
});

const scoreColor = (val) => {
  if (val >= 80) return '#22c55e';
  if (val >= 60) return '#eab308';
  return '#ef4444';
};

/* Animated background orbs */
const AnimatedBackground = () => <div className="panel-atmosphere" aria-hidden="true" />;

/* ─── Card base ───────────────────────────────────────────────────────────── */

const premiumCard = (theme, extra = {}) => ({
  position: 'relative', overflow: 'hidden', background: theme.colors.surface,
  border: `1px solid ${theme.colors.border}`, borderRadius: theme.cardStyle.borderRadius,
  boxShadow: '0 8px 30px rgba(0,0,0,0.06)', ...extra,
});

/* Gradient border accent */
const gradientAccent = (theme, side = 'top', thickness = 2) => {
  const positionMap = {
    top: { position: 'absolute', top: 0, left: 0, right: 0, height: thickness },
    left: { position: 'absolute', top: 0, left: 0, bottom: 0, width: thickness },
    bottom: { position: 'absolute', bottom: 0, left: 0, right: 0, height: thickness },
  };
  return <div style={{ ...positionMap[side], background: theme.headerGradient, opacity: 0.8 }} />;
};

/* Decorative section divider */
const sectionDivider = (theme) => (
  <div style={{
    display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16,
  }}>
    <div style={{ flex: 1, height: 1, background: `linear-gradient(90deg, ${theme.colors.border}, transparent)` }} />
    <Sparkles size={12} color={theme.colors.primary} style={{ opacity: 0.6 }} />
    <div style={{ flex: 1, height: 1, background: `linear-gradient(90deg, transparent, ${theme.colors.border})` }} />
  </div>
);

/* Section header with icon */
const sectionHeader = (theme, icon, title, iconSize = 18) => {
  if (!title && !icon) return null;
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18, paddingBottom: 12,
      borderBottom: `1px solid ${theme.colors.border}40`,
    }}>
      {icon && (
        <div style={{
          width: 36, height: 36, borderRadius: '10px',
          background: `linear-gradient(135deg, ${theme.colors.primary}20, ${theme.colors.secondary}20)`,
          border: `1px solid ${theme.colors.primary}30`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          {React.cloneElement(icon, { size: iconSize, color: theme.colors.primary })}
        </div>
      )}
      {title && (
        <h3 style={{
          fontSize: 15, fontWeight: 700, color: theme.colors.text,
          margin: 0, letterSpacing: '-0.3px',
        }}>
          {safeRender(title)}
        </h3>
      )}
    </div>
  );
};

/* ─── Section wrapper ────────────────────────────────────────────────────── */

const SectionWrapper = ({ theme, section, children }) => {
  const { title, type, content } = section;
  const iconMap = {
    narrative: <MessageSquare size={18} />,
    kpis: <TrendingUpDouble size={18} />,
    charts: <BarChartIcon size={18} />,
    pie: <PieChartIcon size={18} />,
    table: <TableIcon size={18} />,
    comparison: <Layers size={18} />,
    timeline: <Clock size={18} />,
    scorecard: <Target size={18} />,
    stats: <Activity size={18} />,
    funnel: <ArrowDownRight size={18} />,
    pyramid: <ArrowUpRight size={18} />,
    gauge: <GaugeIcon size={18} />,
    radar: <Hexagon size={18} />,
    quote: <MessageSquare size={18} />,
    list: <List size={18} />,
    matrix: <Grid3X3 size={18} />,
  };
  const introText = content?.intro;
  // Every synthesized section keeps the cited original available for checking.
  const sourceText = content?.source_text;

  return (
    <div className="panel-card" data-type={type} style={{
      ...premiumCard(theme),
      padding: theme.name === 'mono' || theme.name === 'retro' ? '16px 20px' : '24px 28px',
      marginBottom: 20,
    }}>
      {gradientAccent(theme, 'top', 3)}
      {sectionHeader(theme, iconMap[type], title)}

      {introText && (
        <div style={{ marginBottom: 14 }}>
          {renderMarkdown(typeof introText === 'string' ? introText : safeRender(introText), theme)}
        </div>
      )}

      {children}

      {sourceText && <details className="panel-source-evidence">
        <summary>Consultar trecho original</summary>
        <pre>{typeof sourceText === 'string' ? sourceText : safeRender(sourceText)}</pre>
      </details>}

    </div>
  );
};

/* ─── Custom Chart Tooltip ──────────────────────────────────────────────── */

const ChartTooltip = ({ theme, active, payload }) => {
  if (!active || !payload || !payload.length) return null;
  const data = payload[0].payload;
  return (
    <div style={{
      background: theme.colors.surface,
      border: `1px solid ${theme.colors.border}`,
      borderRadius: theme.cardStyle.borderRadius,
      padding: '12px 16px',
      boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
      backdropFilter: 'blur(8px)',
    }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: theme.colors.text, marginBottom: 6 }}>
        {safeRender(data[Object.keys(data).find(k => k !== 'value' && k !== 'values' && !['value','values'].includes(k))?.split?.().join?.(' ') || Object.keys(data)[0]])}
      </div>
      {payload.map((p, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: p.fill }} />
          <span style={{ color: theme.colors.textMuted }}>{p.name}:</span>
          <span style={{ color: p.color, fontWeight: 700 }}>{safeRender(p.value)}</span>
        </div>
      ))}
    </div>
  );
};

/* ─── Custom Tooltip for KPIs ───────────────────────────────────────────── */

const KPITooltip = ({ theme }) => (props) => {
  const { active, payload } = props;
  if (!active || !payload?.length) return null;
  const data = payload[0].payload;
  return (
    <div style={{
      background: theme.colors.surface,
      border: `1px solid ${theme.colors.border}`,
      borderRadius: '8px',
      padding: '10px 14px',
      boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
    }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: theme.colors.text, marginBottom: 4 }}>{safeRender(data.name)}</div>
      <div style={{ fontSize: 11, color: theme.colors.textMuted }}>Valor: <span style={{ color: theme.colors.primary, fontWeight: 700 }}>{safeRender(data.value)}</span></div>
    </div>
  );
};

/* ─── Main Dashboard ────────────────────────────────────────────────────── */

export default function PanelDashboard({ panels, document, theme, editing = false, onLayoutChange }) {
  const articleRef = useRef(null);
  const sections = useMemo(() => normalizeSections(panels), [panels]);
  const design = useMemo(() => resolveDesign(panels), [panels]);
  const designClasses = design ? Object.entries(design).map(([key, value]) => `design-${key}-${value}`).join(" ") : "";
  const [layout, setLayout] = useState(() => resolveLayout(panels));
  const [activeSection, setActiveSection] = useState('');
  const [showSourceDoc, setShowSourceDoc] = useState(false);
  const chartColors = generateChartColors(theme);
  const tColors = trendColorMap(theme);
  const [readingProgress, setReadingProgress] = useState(0);
  useEffect(() => { setLayout(resolveLayout(panels)); }, [panels, editing]);
  useEffect(() => {
    if (!window.IntersectionObserver) return;
    const preview = articleRef.current?.closest('.panel-editor-preview');
    const root = preview && window.getComputedStyle(preview).overflowY === 'auto' ? preview : null;
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting);
      if (visible.length) setActiveSection(visible[0].target.id);
    }, { root, rootMargin: '-15% 0px -55% 0px' });
    sections.forEach(section => {
      const element = window.document.getElementById(section.id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [sections, layout, editing]);
  useEffect(() => {
    const preview = articleRef.current?.closest('.panel-editor-preview');
    const update = () => {
      const embedded = preview && window.getComputedStyle(preview).overflowY === 'auto';
      const height = embedded ? preview.scrollHeight - preview.clientHeight : window.document.documentElement.scrollHeight - window.innerHeight;
      const position = embedded ? preview.scrollTop : window.scrollY;
      setReadingProgress(height > 0 ? Math.max(0, Math.min(100, position / height * 100)) : 0);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    preview?.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => { preview?.removeEventListener('scroll', update); window.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, [layout, sections, editing]);
  const family = resolveFamily(panels);
  const lead = panels.introduction || panels.subtitle;
  const takeaway = panels.key_takeaway;
  const light = ['Corporate Clean', 'Arctic Ice', 'Pastel', 'Mono', 'Desert Sand', 'Vintage', 'Health Wellness'].includes(theme.name);

  const handleExportMarkdown = () => {
    const md = panelToMarkdown(panels, sections, document);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = window.document.createElement('a');
    const baseName = (document?.name || panels?.title || 'painel').replace(/\.[^/.]+$/, '');
    anchor.href = url;
    anchor.download = `${baseName}.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  };
  return (
    <article ref={articleRef} id="panel-top" className={`panel-experience site-family-${family} layout-${layout} ${light ? 'panel-light' : 'panel-dark'} ${designClasses}`}  style={{
      '--panel-primary': theme.colors.primary, '--panel-accent': theme.colors.accent,
      '--panel-secondary': theme.colors.secondary, '--panel-bg': theme.colors.background,
      '--panel-surface': theme.colors.surface, '--panel-text': theme.colors.text,
      '--panel-muted': theme.colors.textMuted, '--panel-border': theme.colors.border,
      '--panel-radius': theme.cardStyle.borderRadius,
    }}>
      <AnimatedBackground />
      <div className="panel-reading-track" aria-hidden="true"><span style={{ width: `${readingProgress}%` }} /></div>
      <PanelLanding panels={panels} sections={sections} document={document} family={family} editing={editing} />
      <div id="panel-analysis" className="panel-content" tabIndex={-1}>
        <div className="site-analysis-intro">
          <span className="site-kicker">Análise completa</span>
          <h2>{safeRender(panels.title)}</h2>
          {lead && <p>{safeRender(lead)}</p>}
          {takeaway && <p className="site-analysis-takeaway">{safeRender(takeaway)}</p>}
        </div>
        <div className="panel-toolbar">
          <p>{LAYOUTS[layout].description}</p>
          <div className="panel-toolbar-actions">
            {editing && <label className="panel-layout-control">Prévia da composição
              <span><select value={layout} onChange={event => setLayout(event.target.value)} aria-label="Composição do painel">
                {Object.entries(LAYOUTS).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}
              </select><ChevronRight size={14} aria-hidden="true" /></span>
            </label>}
            {panels.source_text && (
              <button
                type="button"
                className="panel-export-btn"
                onClick={() => setShowSourceDoc(prev => !prev)}
                title="Exibir ou ocultar o documento original completo na íntegra"
              >
                <FileText size={14} aria-hidden="true" />
                <span>{showSourceDoc ? 'Ocultar original' : 'Documento na íntegra'}</span>
              </button>
            )}
            <button
              type="button"
              className="panel-export-btn"
              onClick={handleExportMarkdown}
              title="Exportar painel como Markdown (.md)"
            >
              <Download size={14} aria-hidden="true" />
              <span>Exportar .md</span>
            </button>
          </div>
        </div>
        {showSourceDoc && panels.source_text && (
          <section className="panel-source-drawer" aria-label="Conteúdo original na íntegra" style={{
            ...premiumCard(theme),
            padding: '22px 26px',
            marginBottom: 28,
          }}>
            {gradientAccent(theme, 'top', 3)}
            {sectionHeader(theme, <FileText size={18} />, `Conteúdo original na íntegra — ${document?.name || 'Documento'}`)}
            <pre style={{
              margin: 0,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              fontSize: 13,
              lineHeight: 1.75,
              color: theme.colors.text,
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
            }}>
              {panels.source_text}
            </pre>
          </section>
        )}
        <DocumentFindings findings={panels.findings} sources={panels.metadata?.sources} />
        <div className="panel-body">
          {sections.length > 0 && <nav className="panel-navigation" aria-label="Seções da análise">
            <span className="panel-nav-label">Explore o documento</span>
            {sections.map((section, index) => <a key={section.id} href={`#${section.id}`} aria-current={activeSection === section.id ? 'location' : undefined} onClick={() => setActiveSection(section.id)} title={roleLabel(section) || undefined}><span className="panel-nav-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{section.title || roleLabel(section) || section.type}</a>)}
          </nav>}
          {sections.length > 0
            ? <DynamicGrid sections={sections} panels={panels} chartColors={chartColors} theme={theme} trendColorMap={tColors} layout={layout} design={design} editing={editing} onLayoutChange={onLayoutChange} />
            : <FallbackView panels={panels} chartColors={chartColors} theme={theme} trendColorMap={tColors} />}
        </div>
        <footer className="panel-footer"><span>{document?.name || 'Análise do documento'}</span><span>Gerado com IA · Confira os dados na fonte</span><a href="#panel-top">Voltar ao início</a></footer>
      </div>
    </article>
  );
}

/* ─── Section Router ────────────────────────────────────────────────────── */

function SectionRenderer({ section, data }) {
  const { type } = section;
  switch (type) {
    case 'narrative': return <NarrativeSection section={section} data={data} />;
    case 'kpis': return <KPISection section={section} data={data} />;
    case 'charts': return <ChartSection section={section} data={data} />;
    case 'pie': return <PieChartSection section={section} data={data} />;
    case 'table': return <TableSection section={section} data={data} />;
    case 'comparison': return <ComparisonSection section={section} data={data} />;
    case 'timeline': return <TimelineSection section={section} data={data} />;
    case 'scorecard': return <ScorecardSection section={section} data={data} />;
    case 'stats': return <StatsSection section={section} data={data} />;
    case 'funnel': return <FunnelSection section={section} data={data} />;
    case 'pyramid': return <PyramidSection section={section} data={data} />;
    case 'gauge': return <GaugeSection section={section} data={data} />;
    case 'radar': return <RadarSection section={section} data={data} />;
    case 'quote': return <QuoteSection section={section} data={data} />;
    case 'list': return <ListSection section={section} data={data} />;
    case 'matrix': return <MatrixSection section={section} data={data} />;
    default: return <FallbackSection section={section} data={data} />;
  }
}

/* ─── Narrative Section ─────────────────────────────────────────────────── */

function NarrativeSection({ section, data }) {
  const { theme } = data;
  const text = section.content?.text || '';
  if (!text) return null;

  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{
        background: `linear-gradient(135deg, ${theme.colors.primary}06, transparent)`,
        borderLeft: `3px solid ${theme.colors.primary}`,
        borderRadius: '0 12px 12px 0',
        padding: '18px 22px',
      }}>
        {renderMarkdown(typeof text === 'string' ? text : safeRender(text), theme)}
      </div>
    </SectionWrapper>
  );
}

/* ─── KPI Cards ─────────────────────────────────────────────────────────── */

function KPISection({ section, data }) {
  const { chartColors, theme, trendColorMap } = data;
  const kpis = section.content?.kpis || section.content?.data || [];
  const fallbackKpis = data.kpi_data || [];
  const allKpis = kpis.length > 0 ? kpis : fallbackKpis;

  if (allKpis.length === 0) return null;

  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${Math.min(allKpis.length, 4)}, 1fr)`,
        gap: 16,
      }}>
        {allKpis.map((kpi, i) => {
          const color = chartColors[i % chartColors.length];
          const trend = kpi.trend || 'stable';
          const trendColor = trendColorMap[trend] || trendColorMap.stable;
          const trendIcons = {
            up: <ArrowUpRight size={14} color={trendColor} />,
            down: <ArrowDownRight size={14} color={trendColor} />,
            stable: <MinusIcon size={14} color={trendColor} />,
          };

          return (
            <div key={i} style={{
              ...premiumCard(theme),
              padding: '18px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}>
              {gradientAccent(theme, 'top', 3)}
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              }}>
                <span style={{
                  fontSize: 11, fontWeight: 600, color: theme.colors.textMuted,
                  textTransform: 'uppercase', letterSpacing: '0.5px',
                }}>
                  {safeRender(kpi.label)}
                </span>
                {kpi.trend && (
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 3,
                    padding: '2px 8px', borderRadius: 12,
                    background: `${trendColor}15`,
                    border: `1px solid ${trendColor}25`,
                  }}>
                    {trendIcons[trend]}
                    <span style={{ fontSize: 10, color: trendColor, fontWeight: 600 }}>
                      {safeRender(kpi.trendValue || ({ up: 'Em alta', down: 'Em queda', stable: 'Estável' }[trend] || trend))}
                    </span>
                  </div>
                )}
              </div>
              <div style={{ fontSize: 28, fontWeight: 800, color: theme.colors.text, letterSpacing: '-1px', lineHeight: 1.1 }}>
                {formatValue(kpi.value, kpi.unit)}
              </div>
              {kpi.context && (
                <p style={{
                  fontSize: 12, color: theme.colors.textMuted, margin: 0,
                  lineHeight: 1.5,
                  borderTop: `1px solid ${theme.colors.border}30`,
                  paddingTop: 8,
                }}>
                  {safeRender(kpi.context)}
                </p>
              )}
              {kpi.target != null && <div className="panel-kpi-target">Meta: {safeRender(kpi.target)}</div>}

            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

/* ─── Chart Section ─────────────────────────────────────────────────────── */

function ChartSection({ section, data }) {
  const { chartColors, theme } = data;
  const chartType = section.content?.chartType || 'bar';
  const chartData = section.content?.data || data.chart_data || [];

  if (chartData.length === 0) return null;

  const isLine = chartType === 'line';
  const isArea = chartType === 'area';
  const isBar = chartType === 'bar';

  const chartKeys = Object.keys(chartData[0] || {});
  const xKey = chartKeys.find(k => k !== 'value' && k !== 'values') || chartKeys[0];
  const yKeys = chartKeys.filter(k => k !== xKey && chartData.some(row => typeof row[k] === 'number'));

  const commonProps = {
    margin: { top: 20, right: 20, bottom: 20, left: 20 },
  };

  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{ height: 320 }}>
        <ResponsiveContainer width="100%" height="100%">
          {isLine || isArea ? (
            <ComposedChart data={chartData} {...commonProps}>
              <defs>
                {yKeys.map((key, i) => (
                  <linearGradient key={key} id={`gradient-${i}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={chartColors[i % chartColors.length]} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={chartColors[i % chartColors.length]} stopOpacity={0} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={theme.colors.border} opacity={0.5} />
              <XAxis dataKey={xKey} stroke={theme.colors.textMuted} fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke={theme.colors.textMuted} fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip content={<ChartTooltip theme={theme} />} />
              {yKeys.map((key, i) => (
                <React.Fragment key={i}>
                  {isArea && <Area type="monotone" dataKey={key} stroke="none" fill={`url(#gradient-${i})`} />}
                  <Line
                    key={i}
                    type="monotone"
                    dataKey={key}
                    stroke={chartColors[i % chartColors.length]}
                    strokeWidth={isArea ? 2 : 3}
                    dot={{ fill: chartColors[i % chartColors.length], r: isArea ? 3 : 4, stroke: theme.colors.surface, strokeWidth: 2 }}
                    activeDot={{ r: 6, stroke: chartColors[i % chartColors.length], strokeWidth: 2, fill: theme.colors.surface }}
                  />
                </React.Fragment>
              ))}
            </ComposedChart>
          ) : (
            <BarChart data={chartData} {...commonProps}>
              <CartesianGrid strokeDasharray="3 3" stroke={theme.colors.border} opacity={0.5} />
              <XAxis dataKey={xKey} stroke={theme.colors.textMuted} fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke={theme.colors.textMuted} fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip content={<ChartTooltip theme={theme} />} />
              {yKeys.map((key, i) => (
                <Bar key={i} dataKey={key} radius={[6, 6, 0, 0]} maxBarSize={50}>
                  {chartData.map((entry, j) => (
                    <Cell key={`cell-${j}`} fill={chartColors[i % chartColors.length]} opacity={j === chartData.length - 1 ? 1 : 0.8} />
                  ))}
                </Bar>
              ))}
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </SectionWrapper>
  );
}

/* ─── Pie Chart Section ─────────────────────────────────────────────────── */

function PieChartSection({ section, data }) {
  const { chartColors, theme } = data;
  const chartData = section.content?.data || data.chart_data || [];

  if (chartData.length === 0) return null;

  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{ height: 300 }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={110}
              paddingAngle={4}
              dataKey="value"
              label={({ name, value, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
              labelLine={{ stroke: theme.colors.textMuted, strokeWidth: 1 }}
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={chartColors[index % chartColors.length]} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip theme={theme} />} />
            <Legend wrapperStyle={{ fontSize: 12, color: theme.colors.textMuted }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </SectionWrapper>
  );
}

/* ─── Table Section ─────────────────────────────────────────────────────── */

function TableSection({ section, data }) {
  const { theme } = data;
  const tableData = section.content?.data || data.table_data || [];
  const headers = section.content?.headers || (tableData.length > 0 ? Object.keys(tableData[0]) : []);

  if (tableData.length === 0 || headers.length === 0) return null;

  return (
    <SectionWrapper theme={theme} section={section}>
      <DataExplorer rows={tableData} headers={headers} title={section.title} />
      {section.content?.originalText && <details className="panel-source-evidence"><summary>CSV original</summary><pre>{section.content.originalText}</pre></details>}
    </SectionWrapper>
  );
}

/* ─── Comparison Section ────────────────────────────────────────────────── */

function ComparisonSection({ section, data }) {
  const { chartColors, theme } = data;
  const items = section.content?.data || data.comparison_data || [];

  if (items.length === 0) return null;

  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {items.map((item, i) => {
          const value = parseFloat(item.value) || 0;
          const maxVal = Math.max(...items.map(it => parseFloat(it.value) || 0), 1);
          const pct = Math.min((value / maxVal) * 100, 100);
          const color = chartColors[i % chartColors.length];

          return (
            <div key={i} style={{
              ...premiumCard(theme, { padding: '14px 18px' }),
            }}>
              {gradientAccent(theme, 'left', 3)}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{
                    width: 10, height: 10, borderRadius: '50%',
                    background: color,
                    boxShadow: `0 0 8px ${color}60`,
                  }} />
                  <span style={{ fontSize: 13, fontWeight: 600, color: theme.colors.text }}>
                    {safeRender(item.label)}
                  </span>
                </div>
                <span style={{
                  fontSize: 15, fontWeight: 800, color: color,
                }}>
                  {formatValue(item.value, item.unit)}
                </span>
              </div>
              <div style={{
                height: 10,
                background: `${theme.colors.surfaceHover}80`,
                borderRadius: 6,
                overflow: 'hidden',
              }}>
                <div style={{
                  height: '100%',
                  width: `${pct}%`,
                  background: `linear-gradient(90deg, ${color}, ${color}CC)`,
                  borderRadius: 6,
                  transition: 'width 1s cubic-bezier(0.4, 0, 0.2, 1)',
                  boxShadow: `0 0 12px ${color}40`,
                }} />
              </div>
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

/* ─── Timeline Section ──────────────────────────────────────────────────── */

function TimelineSection({ section, data }) {
  const { theme } = data;
  const events = section.content?.data || [];

  if (events.length === 0) return null;

  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{ position: 'relative', paddingLeft: 28 }}>
        {/* Main line */}
        <div style={{
          position: 'absolute',
          left: 14,
          top: 8,
          bottom: 8,
          width: 2,
          background: `linear-gradient(to bottom, ${theme.colors.primary}, ${theme.colors.secondary}, ${theme.colors.accent})`,
          opacity: 0.4,
          borderRadius: 2,
        }} />
        {events.map((event, i) => (
          <div key={i} style={{
            display: 'flex', gap: 16, marginBottom: 20,
            position: 'relative',
          }}>
            {/* Dot */}
            <div style={{
              position: 'absolute',
              left: -24,
              width: 14, height: 14,
              borderRadius: '50%',
              background: theme.colors.primary,
              border: `3px solid ${theme.colors.surface}`,
              boxShadow: `0 0 0 2px ${theme.colors.primary}40, 0 0 12px ${theme.colors.primary}30`,
              zIndex: 1,
              flexShrink: 0,
            }} />
            <div style={{
              ...premiumCard(theme, { padding: '14px 18px', marginBottom: 0 }),
              flex: 1,
            }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6,
              }}>
                <Calendar size={12} color={theme.colors.primary} />
                <span style={{
                  fontSize: 12, fontWeight: 700, color: theme.colors.primary,
                }}>
                  {safeRender(event.date) || `Item ${i + 1}`}
                </span>
              </div>
              <div style={{ fontSize: 14, color: theme.colors.text, fontWeight: 600, marginBottom: 4 }}>
                {safeRender(event.title || event.label || event.text)}
              </div>
              {event.description && (
                <p style={{
                  fontSize: 13, color: theme.colors.textMuted, margin: 0,
                  lineHeight: 1.6,
                }}>
                  {safeRender(event.description)}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </SectionWrapper>
  );
}

/* ─── Scorecard Section ─────────────────────────────────────────────────── */

function ScorecardSection({ section, data }) {
  const { theme } = data;
  const scores = section.content?.data || section.content?.kpis || [];

  if (scores.length === 0) return null;

  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${Math.min(scores.length, 5)}, 1fr)`,
        gap: 16,
      }}>
        {scores.map((s, i) => {
          const val = Math.max(0, Math.min(100, parseFloat(s.value) || 0));
          const sc = scoreColor(val);
          const circumference = 2 * Math.PI * 40;
          const offset = circumference - (val / 100) * circumference;

          return (
            <div key={i} style={{
              ...premiumCard(theme, { padding: '20px 16px', textAlign: 'center' }),
            }}>
              {gradientAccent(theme, 'top', 3)}
              <div style={{
                position: 'relative',
                width: 90, height: 90,
                margin: '0 auto 12px',
              }}>
                {/* Background circle */}
                <svg viewBox="0 0 100 100" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                  <circle cx="50" cy="50" r="40" fill="none" stroke={theme.colors.surfaceHover} strokeWidth="8" />
                  <circle
                    cx="50" cy="50" r="40" fill="none"
                    stroke={sc}
                    strokeWidth="8"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    strokeLinecap="round"
                    style={{ transition: 'stroke-dashoffset 1s ease' }}
                  />
                </svg>
                <div style={{
                  position: 'absolute', top: '50%', left: '50%',
                  transform: 'translate(-50%, -50%)',
                }}>
                  <span style={{
                    fontSize: 22, fontWeight: 800, color: sc,
                  }}>
                    {val}
                  </span>
                  <span style={{ fontSize: 11, color: theme.colors.textMuted }}>/100</span>
                </div>
              </div>
              <div style={{ fontSize: 12, color: theme.colors.textMuted, fontWeight: 500 }}>
                {safeRender(s.label)}
              </div>
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

/* ─── Stats Section ─────────────────────────────────────────────────────── */

function StatsSection({ section, data }) {
  const { theme } = data;
  const stats = section.content?.data || [];

  if (stats.length === 0) return null;

  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: 14,
      }}>
        {stats.map((s, i) => (
          <div key={i} style={{
            ...premiumCard(theme, { padding: '16px 18px' }),
            display: 'flex',
            alignItems: 'center',
            gap: 14,
          }}>
            {gradientAccent(theme, 'top', 2)}
            <div style={{
              width: 44, height: 44,
              borderRadius: '12px',
              background: `${theme.colors.primary}15`,
              border: `1px solid ${theme.colors.primary}25`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: theme.colors.primary,
              flexShrink: 0,
            }}>
              <Activity size={20} />
            </div>
            <div>
              <div style={{ fontSize: 20, fontWeight: 800, color: theme.colors.text }}>
                {safeRender(s.value)}
              </div>
              <div style={{ fontSize: 11, color: theme.colors.textMuted, fontWeight: 500 }}>
                {safeRender(s.label)}
              </div>
            </div>
          </div>
        ))}
      </div>
    </SectionWrapper>
  );
}

/* ─── Funnel Section ────────────────────────────────────────────────────── */

function FunnelSection({ section, data }) {
  const { chartColors, theme } = data;
  const steps = section.content?.data || [];

  if (steps.length === 0) return null;

  const maxVal = Math.max(...steps.map(s => s.value || 0), 1);

  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
        {steps.map((step, i) => {
          const pct = Math.max((step.value / maxVal) * 100, 20);
          const color = chartColors[i % chartColors.length];

          return (
            <div key={i} style={{ width: '100%' }}>
              <div style={{
                display: 'flex', justifyContent: 'space-between', marginBottom: 6,
              }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: theme.colors.text }}>
                  {safeRender(step.label || step.name)}
                </span>
                <span style={{ fontSize: 13, fontWeight: 700, color }}>
                  {formatValue(step.value, step.unit)}
                </span>
              </div>
              <div style={{
                height: 28,
                background: `${theme.colors.surfaceHover}60`,
                borderRadius: 8,
                overflow: 'hidden',
                position: 'relative',
              }}>
                {/* Funnel effect: progressively narrower */}
                <div style={{
                  height: '100%',
                  width: `${pct}%`,
                  background: `linear-gradient(90deg, ${color}, ${color}AA)`,
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'center',
                  paddingLeft: 12,
                  position: 'relative',
                  transition: 'width 1s ease',
                }}>
                  {pct > 25 && (
                    <span style={{
                      fontSize: 12, fontWeight: 700, color: theme.colors.text,
                    }}>
                      {safeRender(step.value)}
                    </span>
                  )}
                  {/* Arrow indicator */}
                  <div style={{
                    position: 'absolute',
                    right: -12,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: 0, height: 0,
                    borderLeft: '8px solid currentColor',
                    borderTop: '6px solid transparent',
                    borderBottom: '6px solid transparent',
                    color: color,
                    opacity: 0.6,
                  }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

/* ─── Pyramid Section ───────────────────────────────────────────────────── */

function PyramidSection({ section, data }) {
  const { chartColors, theme } = data;
  const layers = section.content?.data || [];

  if (layers.length === 0) return null;

  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{
        display: 'flex', flexDirection: 'column-reverse',
        gap: 4, alignItems: 'center',
      }}>
        {layers.map((layer, i) => {
          const width = 100 - (i * (25 / layers.length));
          const color = chartColors[i % chartColors.length];

          return (
            <div key={i} style={{
              width: `${width}%`,
              background: `linear-gradient(135deg, ${color}, ${color}CC)`,
              padding: '14px 0',
              textAlign: 'center',
              borderRadius: i === 0 ? theme.cardStyle.borderRadius : '0',
              boxShadow: `0 4px 12px ${color}30`,
              transition: 'all 0.3s ease',
              position: 'relative',
            }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: theme.colors.text }}>
                {safeRender(layer.label || layer.name)}
              </div>
              {layer.value && (
                <div style={{ fontSize: 12, color: `${theme.colors.text}CC`, marginTop: 2 }}>
                  {safeRender(layer.value)}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

/* ─── Gauge Section ─────────────────────────────────────────────────────── */

function GaugeSection({ section, data }) {
  const { theme } = data;
  const gauges = section.content?.data || [];

  if (gauges.length === 0) return null;

  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${Math.min(gauges.length, 4)}, 1fr)`,
        gap: 20,
      }}>
        {gauges.map((g, i) => {
          const val = Math.max(0, Math.min(100, parseFloat(g.value) || 0));
          const color = scoreColor(val);
          const circumference = Math.PI * 60;
          const offset = circumference - (val / 100) * circumference;

          return (
            <div key={i} style={{
              ...premiumCard(theme, { padding: '20px', textAlign: 'center' }),
            }}>
              <div style={{
                position: 'relative',
                width: 120, height: 70,
                margin: '0 auto 12px',
              }}>
                <svg viewBox="0 0 160 100" style={{ width: '100%', height: '70px' }}>
                  {/* Background arc */}
                  <path d="M 20 80 A 60 60 0 0 1 140 80" fill="none" stroke={theme.colors.surfaceHover} strokeWidth="10" strokeLinecap="round" />
                  {/* Value arc */}
                  <path d="M 20 80 A 60 60 0 0 1 140 80" fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    style={{ transition: 'stroke-dashoffset 1s ease' }}
                  />
                </svg>
                <div style={{
                  position: 'absolute',
                  bottom: 0, left: '50%',
                  transform: 'translateX(-50%)',
                }}>
                  <span style={{ fontSize: 24, fontWeight: 800, color }}>
                    {Math.round(val)}
                  </span>
                  <span style={{ fontSize: 14, color: theme.colors.textMuted, marginLeft: 2 }}>%</span>
                </div>
              </div>
              <div style={{ fontSize: 12, color: theme.colors.textMuted, fontWeight: 500 }}>
                {safeRender(g.label || g.name)}
              </div>
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

/* ─── Radar Section ─────────────────────────────────────────────────────── */

function RadarSection({ section, data }) {
  const { chartColors, theme } = data;
  const dataArr = section.content?.data || [];

  if (dataArr.length === 0) return null;

  const keys = Object.keys(dataArr[0] || {}).filter(k => k !== 'name' && k !== 'label');

  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{ height: 320 }}>
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={dataArr} cx="50%" cy="50%" outerRadius="75%">
            <PolarGrid stroke={theme.colors.border} />
            <PolarAngleAxis dataKey="name" tick={{ fontSize: 11, fill: theme.colors.text }} />
            <PolarRadiusAxis angle={30} domain={[0, Math.max(...keys.flatMap(k => dataArr.map(d => d[k] || 0))) * 1.2]} tick={false} axisLine={false} />
            {keys.map((key, i) => (
              <Radar key={i} name={key} dataKey={key} stroke={chartColors[i % chartColors.length]} fill={chartColors[i % chartColors.length]} fillOpacity={0.3} strokeWidth={2} />
            ))}
            <Tooltip content={<ChartTooltip theme={theme} />} />
            <Legend wrapperStyle={{ fontSize: 12, color: theme.colors.textMuted }} />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </SectionWrapper>
  );
}

/* ─── Quote Section ─────────────────────────────────────────────────────── */

function QuoteSection({ section, data }) {
  const { theme } = data;
  const quote = section.content?.text || '';
  const author = section.content?.author || '';

  if (!quote) return null;

  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{
        background: `linear-gradient(135deg, ${theme.colors.primary}08, ${theme.colors.secondary}05)`,
        borderLeft: `4px solid ${theme.colors.primary}`,
        borderRadius: '0 14px 14px 0',
        padding: '24px 28px',
        position: 'relative',
      }}>
        {/* Quote mark */}
        <div style={{ position: 'absolute', top: 12, left: 16, fontSize: 48, color: theme.colors.primary, opacity: 0.15, fontFamily: 'Georgia, serif' }}>
          &ldquo;
        </div>
        <p style={{
          fontSize: 16, fontStyle: 'italic', color: theme.colors.text,
          lineHeight: 1.7, margin: '0 0 14px 0', position: 'relative',
          zIndex: 1,
        }}>
          {renderInlineMarkdown(typeof quote === 'string' ? quote : safeRender(quote), theme)}
        </p>
        {author && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 24, height: 1, background: theme.colors.primary, opacity: 0.4 }} />
            <p style={{ fontSize: 13, color: theme.colors.textMuted, fontWeight: 600, margin: 0 }}>
              {safeRender(author)}
            </p>
          </div>
        )}
      </div>
    </SectionWrapper>
  );
}

/* ─── List Section ──────────────────────────────────────────────────────── */

function ListSection({ section, data }) {
  const { theme } = data;
  const items = section.content?.data || [];
  const fallbackText = section.content?.text;

  if (items.length === 0) {
    if (!fallbackText) return null;
    return (
      <SectionWrapper theme={theme} section={section}>
        {renderMarkdown(typeof fallbackText === 'string' ? fallbackText : safeRender(fallbackText), theme)}
      </SectionWrapper>
    );
  }

  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {items.map((item, i) => (
          <div key={i} style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 12,
            padding: '12px 14px',
            borderRadius: '10px',
            background: `${theme.colors.surfaceHover}40`,
            border: `1px solid ${theme.colors.border}30`,
            transition: 'all 0.2s ease',
          }}>
            <div style={{
              width: 22, height: 22,
              borderRadius: '6px',
              background: `${theme.colors.accent}20`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0, marginTop: 1,
            }}>
              <Check size={12} color={theme.colors.accent} />
            </div>
            <span style={{ fontSize: 13, color: theme.colors.text, lineHeight: 1.6 }}>
              {renderInlineMarkdown(safeRender(item.text || item.label || item.name || item), theme)}
              {item.description && <span className="panel-list-description">{renderInlineMarkdown(safeRender(item.description), theme)}</span>}
            </span>
          </div>
        ))}
      </div>
    </SectionWrapper>
  );
}

/* ─── Matrix Section (2×2) ─────────────────────────────────────────────── */

function MatrixSection({ section, data }) {
  const { theme } = data;
  const cells = section.content?.data || [];

  if (cells.length === 0) return null;

  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: 14,
      }}>
        {cells.map((cell, i) => {
          const isPositive = cell.sentiment === 'positive' || cell.category === 'strength' || cell.category === 'opportunity';
          const borderColor = cell.category === 'strength' ? '#22c55e' :
                              cell.category === 'opportunity' ? '#3b82f6' :
                              cell.category === 'threat' ? '#ef4444' :
                              cell.category === 'weakness' ? '#f59e0b' :
                              isPositive ? theme.colors.accent : '#64748b';

          return (
            <div key={i} style={{
              ...premiumCard(theme, { padding: '18px 20px' }),
              borderLeft: `3px solid ${borderColor}`,
            }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8,
              }}>
                <div style={{
                  width: 8, height: 8, borderRadius: '50%',
                  background: borderColor,
                  boxShadow: `0 0 8px ${borderColor}60`,
                }} />
                <div style={{
                  fontSize: 13, fontWeight: 700, color: theme.colors.text,
                }}>
                  {safeRender(cell.label || cell.title || cell.name || `Item ${i + 1}`)}
                </div>
              </div>
              <p style={{
                fontSize: 12, color: theme.colors.textMuted,
                lineHeight: 1.6, margin: 0,
              }}>
                {safeRender(cell.description || cell.text || '')}
              </p>
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

/* ─── Fallback Section ──────────────────────────────────────────────────── */

function FallbackSection({ section, data }) {
  const { theme } = data;
  const { title } = section;

  return (
    <SectionWrapper theme={theme} section={section}>
      <p style={{ fontSize: 13, color: theme.colors.textMuted, margin: 0 }}>
        Tipo de seção não mapeado.
      </p>
    </SectionWrapper>
  );
}

/* ─── Dynamic Grid Renderer ────────────────────────────────────────────── */

const SPAN_COLS = { full: 12, wide: 8, half: 6, narrow: 4 };

function DynamicGrid({ sections, panels, chartColors, theme, trendColorMap, layout, design, editing, onLayoutChange }) {
  const { chart_data = [], kpi_data = [], table_data = [], comparison_data = [] } = panels;
  const gridData = { chartColors, theme, trendColorMap, chart_data, kpi_data, table_data, comparison_data };

  const [dragSrc, setDragSrc] = useState(null);
  const [dragOver, setDragOver] = useState(null);
  const [resizing, setResizing] = useState(null);
  const gridRef = useRef(null);

  const getSectionStyle = (section) => {
    const box = section.box;
    if (!box) return {};
    const style = {};
    if (box.col && box.span) style.gridColumn = `${box.col} / span ${box.span}`;
    if (box.minHeight) style.minHeight = `${box.minHeight}px`;
    return style;
  };

  const onDragStart = (e, index) => {
    setDragSrc(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(index));
  };
  const onDragOver = useCallback((e, index) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOver(index);
  }, []);
  const onDrop = (e, toIndex) => {
    e.preventDefault();
    const from = dragSrc;
    setDragSrc(null);
    setDragOver(null);
    if (from === null || from === toIndex) return;
    const reordered = [...sections];
    const [moved] = reordered.splice(from, 1);
    reordered.splice(toIndex, 0, moved);
    onLayoutChange?.({ sections: reordered.map((s, i) => ({ id: s.id, order: i })) });
  };
  const onDragEnd = () => { setDragSrc(null); setDragOver(null); };

  const startResizeX = useCallback((e, section, index) => {
    e.stopPropagation(); e.preventDefault();
    const grid = gridRef.current;
    if (!grid) return;
    const colW = grid.getBoundingClientRect().width / 12;
    const currentSpan = section.box?.span || SPAN_COLS[sectionSpan(section, index, layout, design)] || 6;
    setResizing({ id: section.id, type: 'x', startX: e.clientX, startSpan: currentSpan, colW, box: section.box || {} });
    e.currentTarget.setPointerCapture(e.pointerId);
  }, [layout, design]);

  const startResizeY = useCallback((e, section) => {
    e.stopPropagation(); e.preventDefault();
    const sectionEl = e.currentTarget.closest('.panel-section');
    const h = sectionEl ? sectionEl.getBoundingClientRect().height : 200;
    setResizing({ id: section.id, type: 'y', startY: e.clientY, startH: section.box?.minHeight || h, box: section.box || {} });
    e.currentTarget.setPointerCapture(e.pointerId);
  }, []);

  const onResizeMove = useCallback((e, type) => {
    if (!resizing || resizing.type !== type) return;
    // Visual feedback only — final value saved on pointerup
  }, [resizing]);

  const onResizeUp = useCallback((e, type) => {
    if (!resizing || resizing.type !== type) return;
    const { id, box } = resizing;
    if (type === 'x') {
      const dx = e.clientX - resizing.startX;
      const delta = Math.round(dx / resizing.colW);
      const col = box.col || 1;
      const newSpan = Math.max(1, Math.min(13 - col, resizing.startSpan + delta));
      onLayoutChange?.({ sections: [{ id, box: { ...box, col, span: newSpan } }] });
    } else {
      const dy = e.clientY - resizing.startY;
      const newH = Math.max(80, Math.round(resizing.startH + dy));
      onLayoutChange?.({ sections: [{ id, box: { ...box, minHeight: newH } }] });
    }
    setResizing(null);
  }, [resizing, onLayoutChange]);

  return (
    <div className={`panel-grid${editing ? ' panel-grid-editing' : ''}`} ref={gridRef}>
      {sections.map((section, index) => {
        const hasBox = !!section.box;
        const spanClass = hasBox ? '' : `span-${sectionSpan(section, index, layout, design)}`;
        const posClass = ['bottom-right', 'bottom-left'].includes(section.position) ? section.position : 'auto';
        const cls = [
          'panel-section',
          spanClass,
          `treatment-${sectionTreatment(section, index, design)}`,
          `position-${posClass}`,
          section.role ? `role-${section.role}` : '',
          editing && dragSrc === index ? 'is-dragging' : '',
          editing && dragOver === index && dragSrc !== index ? 'drag-over' : '',
        ].filter(Boolean).join(' ');
        return (
          <section
            id={section.id}
            key={section.id}
            className={cls}
            style={getSectionStyle(section)}
            aria-label={section.title || section.type}
            draggable={editing}
            onDragStart={editing ? (e) => onDragStart(e, index) : undefined}
            onDragOver={editing ? (e) => onDragOver(e, index) : undefined}
            onDrop={editing ? (e) => onDrop(e, index) : undefined}
            onDragEnd={editing ? onDragEnd : undefined}
          >
            {editing && (
              <div className="section-drag-handle" title="Arrastar para reposicionar">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                  <circle cx="5" cy="4" r="1.3"/><circle cx="11" cy="4" r="1.3"/>
                  <circle cx="5" cy="8" r="1.3"/><circle cx="11" cy="8" r="1.3"/>
                  <circle cx="5" cy="12" r="1.3"/><circle cx="11" cy="12" r="1.3"/>
                </svg>
              </div>
            )}
            <div className="site-section-marker" aria-hidden="true">
              <span>{String(index + 1).padStart(2, '0')}</span>
              {roleLabel(section) && <b className="panel-section-role">{roleLabel(section)}</b>}
              <i />
            </div>
            {section.takeaway && <p className="panel-section-takeaway">{safeRender(section.takeaway)}</p>}
            <SectionRenderer section={section} data={gridData} />
            {section.content?.description && <p className="panel-section-caption">{safeRender(section.content.description)}</p>}
            {editing && (
              <>
                <div
                  className="section-resize-x"
                  title="Arrastar para redimensionar largura"
                  onPointerDown={(e) => startResizeX(e, section, index)}
                  onPointerMove={(e) => onResizeMove(e, 'x')}
                  onPointerUp={(e) => onResizeUp(e, 'x')}
                />
                <div
                  className="section-resize-y"
                  title="Arrastar para redimensionar altura"
                  onPointerDown={(e) => startResizeY(e, section)}
                  onPointerMove={(e) => onResizeMove(e, 'y')}
                  onPointerUp={(e) => onResizeUp(e, 'y')}
                />
                {section.box && (
                  <button
                    className="section-reset-box"
                    title="Remover posição manual"
                    onClick={() => onLayoutChange?.({ sections: [{ id: section.id, clear_box: true }] })}
                    aria-label="Remover posição manual"
                  >×</button>
                )}
              </>
            )}
          </section>
        );
      })}
    </div>
  );
}

/* ─── Fallback View (legacy structure) ─────────────────────────────────── */

function FallbackView({ panels, chartColors, theme, trendColorMap }) {
  const { title, subtitle, summary, chart_data = [], kpi_data = [], table_data = [], insights = [] } = panels;

  return (
    <>
      {summary && (
        <div style={{ ...premiumCard(theme), padding: '24px 28px', marginBottom: 20 }}>
          {gradientAccent(theme, 'top', 3)}
          {sectionHeader(theme, <FileText size={18} />, 'Resumo do Documento')}
          <p style={{ fontSize: 14, color: theme.colors.text, lineHeight: 1.8, margin: 0 }}>
            {safeRender(summary)}
          </p>
        </div>
      )}

      {kpi_data.length > 0 && (
        <KPISection
          section={{ content: { kpis: kpi_data }, title: 'Indicadores-chave' }}
          data={{ chartColors, theme, trendColorMap, kpi_data }}
        />
      )}

      {chart_data.length > 0 && (
        <ChartSection
          section={{ content: { data: chart_data }, title: 'Análise visual' }}
          data={{ chartColors, theme, chart_data }}
        />
      )}

      {table_data.length > 0 && (
        <TableSection
          section={{ content: { data: table_data }, title: 'Dados detalhados' }}
          data={{ theme, table_data }}
        />
      )}

      {insights && insights.length > 0 && (
        <ListSection
          section={{ content: { data: insights }, title: 'Insights' }}
          data={{ theme }}
        />
      )}
    </>
  );
}
