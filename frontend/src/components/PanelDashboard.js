/**
 * PanelDashboard v3.0 — Visual Premium
 * Design system completo com glassmorphism, gradientes animados,
 * tipografia refinada e consistência visual em todas as seções.
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { getStyleTheme, resolveStyle, STYLE_OPTIONS } from '../panelStyles';
import SectionTools from './SectionTools';
import { LAYOUTS, resolveLayout, normalizeSections, sectionSpan, resolveDesign, sectionTreatment } from '../panelModel';
import './PanelDashboard.css';
import './PanelIdentity.css';
import '../panelStyles.css';
import { MotionSection, CountUp, KineticTitle, Marquee, PunchText } from './PanelMotion';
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
  Calendar, Download, Share2, Search, Settings,
  Flame, TreePine, Droplets, Hash, Flag, CircleDot, Megaphone,
  CheckSquare, Milestone, GitBranch, LayoutGrid, Lightbulb,
  ChevronsUp, Circle, Boxes, FileStack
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
  if (theme.series) return theme.series;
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
  const { title, type } = section;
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
    heatmap: <Flame size={18} />,
    treemap: <TreePine size={18} />,
    waterfall: <Droplets size={18} />,
    histogram: <Hash size={18} />,
    progress: <Flag size={18} />,
    ranking: <Award size={18} />,
    callout: <Megaphone size={18} />,
    checklist: <CheckSquare size={18} />,
    milestones: <Milestone size={18} />,
    flowchart: <GitBranch size={18} />,
    'metrics-grid': <LayoutGrid size={18} />,
    highlights: <Lightbulb size={18} />,
    accordion: <ChevronsUp size={18} />,
    bubble: <Circle size={18} />,
    swot: <Boxes size={18} />,
    'summary-cards': <FileStack size={18} />,
  };
  return (
    <div className="panel-card" data-type={type} style={{
      ...premiumCard(theme),
      padding: theme.name === 'mono' || theme.name === 'retro' ? '16px 20px' : '24px 28px',
      marginBottom: 20,
    }}>
      {gradientAccent(theme, 'top', 3)}
      {sectionHeader(theme, iconMap[type], title)}

      {children}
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

export default function PanelDashboard({ panels, document, theme: documentTheme, editor, onSettings }) {
  const [localStyle, setLocalStyle] = useState(null);
  const palette = localStyle || resolveStyle(panels, document?.id);
  const theme = useMemo(() => getStyleTheme(palette, document?.id, documentTheme), [palette, document?.id, documentTheme]);
  const sections = useMemo(() => normalizeSections(panels), [panels]);
  const design = useMemo(() => resolveDesign(panels), [panels]);
  const designClasses = design ? Object.entries(design).map(([key, value]) => `design-${key}-${value}`).join(" ") : "";
  const [layout, setLayout] = useState(() => resolveLayout(panels));
  const [activeSection, setActiveSection] = useState('');
  const chartColors = generateChartColors(theme);
  const tColors = trendColorMap(theme);
  const [readingProgress, setReadingProgress] = useState(0);
  // Só redefine a composição quando ela muda no painel; reordenar não descarta a escolha do usuário.
  useEffect(() => { setLocalStyle(null); }, [panels.style]);
  useEffect(() => { setLayout(resolveLayout(panels)); }, [panels.layout, panels.panel_type]);  useEffect(() => {
    if (!window.IntersectionObserver) return;
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting);
      if (visible.length) setActiveSection(visible[0].target.id);
    }, { rootMargin: '-15% 0px -55% 0px' });
    sections.forEach(section => {
      const element = window.document.getElementById(section.id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [sections, layout]);
  useEffect(() => {
    const update = () => {
      const height = window.document.documentElement.scrollHeight - window.innerHeight;
      setReadingProgress(height > 0 ? Math.min(100, window.scrollY / height * 100) : 100);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => { window.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, [layout, sections]);
  const lead = panels.introduction || panels.subtitle;
  const takeaway = panels.key_takeaway;
  const light = theme.light ?? ['Corporate Clean', 'Arctic Ice', 'Pastel', 'Mono', 'Desert Sand', 'Vintage', 'Health Wellness'].includes(theme.name);
  return (
    <article id="panel-top" className={`panel-experience layout-${layout} ${light ? 'panel-light' : 'panel-dark'} palette-${palette} ${designClasses}`}  style={{
      '--panel-primary': theme.colors.primary, '--panel-accent': theme.colors.accent,
      '--panel-secondary': theme.colors.secondary, '--panel-bg': theme.colors.background,
      '--panel-surface': theme.colors.surface, '--panel-text': theme.colors.text,
      '--panel-muted': theme.colors.textMuted, '--panel-border': theme.colors.border,
      '--panel-radius': theme.cardStyle.borderRadius,
    }}>
      <AnimatedBackground />
      <div className="motion-orbs" aria-hidden="true"><i /><i /><i /></div>
      <div className="panel-reading-track" aria-hidden="true"><span style={{ width: `${readingProgress}%` }} /></div>
      <div className="panel-content">
        <div className="panel-toolbar">
          <p>{LAYOUTS[layout].description}</p>
          <label className="panel-layout-control">Composição
            <span><select value={layout} onChange={event => { setLayout(event.target.value); onSettings?.({ layout: event.target.value }); }} aria-label="Composição do painel">
              {Object.entries(LAYOUTS).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}
            </select><ChevronRight size={14} aria-hidden="true" /></span>
          </label>
          <label className="panel-layout-control">Estilo
            <span><select value={palette} onChange={event => { setLocalStyle(event.target.value); onSettings?.({ style: event.target.value }); }} aria-label="Estilo do painel">
              {STYLE_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select><ChevronRight size={14} aria-hidden="true" /></span>
          </label>
        </div>
        <header className="panel-hero">
          <div className="panel-hero-main">
            <div className="panel-eyebrow"><span className="panel-edition">{LAYOUTS[layout].label}</span><span>{theme.name}</span></div>
            <KineticTitle text={safeRender(panels.title)} />
            {lead && <p className="panel-lead">{safeRender(lead)}</p>}
            <div className="panel-document-meta"><FileText size={15} /><span>{document?.name || 'Documento analisado'}</span><span>{document?.processedAt}</span></div>
            {sections.length > 0 && <a className="panel-start" href={`#${sections[0].id}`}>Explorar análise</a>}
          </div>
          <aside className="panel-cover-note">
            <span className="panel-note-label">{takeaway ? 'O que merece atenção' : 'Nesta análise'}</span>
            {takeaway ? <p>{safeRender(takeaway)}</p> : <ul>{sections.slice(0, 3).map(section => <li key={section.id}>{section.title || section.type}</li>)}</ul>}
            <div className="panel-note-footer"><span>{sections.length} seções</span><span>Leitura interativa</span></div>
          </aside>
        </header>
        <Marquee items={sections.map(section => section.title).filter(Boolean)} />
        <div className="panel-body">
          {sections.length > 0 && <nav className="panel-navigation" aria-label="Seções da análise">
            <span className="panel-nav-label">Explore o documento</span>
            {sections.map(section => <a key={section.id} href={`#${section.id}`} aria-current={activeSection === section.id ? 'location' : undefined} onClick={() => setActiveSection(section.id)}>{section.title || section.type}</a>)}
          </nav>}
          {sections.length > 0
            ? <DynamicGrid sections={sections} panels={panels} chartColors={chartColors} theme={theme} trendColorMap={tColors} layout={layout} design={design} editor={editor} />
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
    case 'heatmap': return <HeatmapSection section={section} data={data} />;
    case 'treemap': return <TreemapSection section={section} data={data} />;
    case 'waterfall': return <WaterfallSection section={section} data={data} />;
    case 'histogram': return <HistogramSection section={section} data={data} />;
    case 'progress': return <ProgressSection section={section} data={data} />;
    case 'ranking': return <RankingSection section={section} data={data} />;
    case 'callout': return <CalloutSection section={section} data={data} />;
    case 'checklist': return <ChecklistSection section={section} data={data} />;
    case 'milestones': return <MilestonesSection section={section} data={data} />;
    case 'flowchart': return <FlowchartSection section={section} data={data} />;
    case 'metrics-grid': return <MetricsGridSection section={section} data={data} />;
    case 'highlights': return <HighlightsSection section={section} data={data} />;
    case 'accordion': return <AccordionSection section={section} data={data} />;
    case 'bubble': return <BubbleSection section={section} data={data} />;
    case 'swot': return <SwotSection section={section} data={data} />;
    case 'summary-cards': return <SummaryCardsSection section={section} data={data} />;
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
        <PunchText text={safeRender(text)} />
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
                <CountUp text={formatValue(kpi.value, kpi.unit)} />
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

  const mark = theme.chart || { curve: 'monotone', radius: 6, bar: 50, grid: '3 3' };

  const commonProps = {
    margin: { top: 20, right: 20, bottom: 20, left: 20 },
  };

  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{ height: section.height ? Math.max(120, section.height - 130) : 320 }}>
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
              <CartesianGrid strokeDasharray={mark.grid} vertical={false} stroke={theme.colors.border} opacity={0.5} />
              <XAxis dataKey={xKey} stroke={theme.colors.textMuted} fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke={theme.colors.textMuted} fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip content={<ChartTooltip theme={theme} />} />
              {yKeys.length > 1 && <Legend />}
              {yKeys.map((key, i) => (
                <React.Fragment key={i}>
                  {isArea && <Area type={mark.curve} dataKey={key} stroke="none" fill={`url(#gradient-${i})`} />}
                  <Line
                    key={i}
                    type={mark.curve}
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
              <CartesianGrid strokeDasharray={mark.grid} vertical={false} stroke={theme.colors.border} opacity={0.5} />
              <XAxis dataKey={xKey} stroke={theme.colors.textMuted} fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke={theme.colors.textMuted} fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip content={<ChartTooltip theme={theme} />} />
              {yKeys.length > 1 && <Legend />}
              {yKeys.map((key, i) => (
                <Bar key={i} dataKey={key} radius={[mark.radius, mark.radius, 0, 0]} maxBarSize={mark.bar} stroke={mark.stroke} strokeWidth={mark.stroke ? 3 : 0}>
                  {chartData.map((entry, j) => (
                    <Cell key={`cell-${j}`} fill={chartColors[i % chartColors.length]}  />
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
      <div style={{ height: section.height ? Math.max(120, section.height - 130) : 300 }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={theme.chart ? theme.chart.inner : 60}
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
      <div style={{ overflowX: 'auto', borderRadius: '10px', border: `1px solid ${theme.colors.border}40` }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr>
              {headers.map((h, i) => (
                <th key={i} style={{
                  padding: '12px 16px',
                  textAlign: 'left',
                  fontSize: 11,
                  fontWeight: 700,
                  color: theme.colors.primary,
                  textTransform: 'uppercase',
                  letterSpacing: '0.8px',
                  borderBottom: `2px solid ${theme.colors.primary}30`,
                  background: `${theme.colors.primary}06`,
                }}>
                  {safeRender(h).replace(/_/g, ' ')}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tableData.map((row, i) => (
              <tr key={i} style={{
                borderTop: `1px solid ${theme.colors.border}30`,
                transition: 'background 0.2s ease',
              }}>
                {headers.map((h, j) => (
                  <td key={j} style={{
                    padding: '11px 16px',
                    color: theme.colors.text,
                    borderBottom: `1px solid ${theme.colors.border}20`,
                  }}>
                    {safeRender(row[h] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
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
                  <CountUp text={formatValue(item.value, item.unit)} />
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
                <CountUp text={safeRender(s.value)} />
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
          {safeRender(quote)}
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

  if (items.length === 0) return null;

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
              {safeRender(item.text || item.label || item.name || item)}
              {item.description && <span className="panel-list-description">{safeRender(item.description)}</span>}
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

/* ─── Heatmap Section ──────────────────────────────────────────────────── */

function HeatmapSection({ section, data }) {
  const { theme } = data;
  const rows = section.content?.rows || [];
  const cols = section.content?.cols || [];
  const grid = section.content?.data || [];
  if (rows.length === 0 || cols.length === 0) return null;
  const allVals = grid.flat().filter(v => typeof v === 'number');
  const minVal = Math.min(...allVals, 0);
  const maxVal = Math.max(...allVals, 1);
  const intensity = (v) => Math.max(0.1, (v - minVal) / (maxVal - minVal || 1));
  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 3 }}>
          <thead><tr><th />{cols.map((c, i) => <th key={i} style={{ fontSize: 11, color: theme.colors.textMuted, fontWeight: 600, padding: '4px 8px', textAlign: 'center' }}>{safeRender(c)}</th>)}</tr></thead>
          <tbody>{rows.map((r, ri) => <tr key={ri}>
            <td style={{ fontSize: 11, color: theme.colors.textMuted, fontWeight: 600, padding: '4px 8px', whiteSpace: 'nowrap' }}>{safeRender(r)}</td>
            {(grid[ri] || []).map((v, ci) => <td key={ci} style={{
              textAlign: 'center', fontSize: 12, fontWeight: 700, padding: '8px 6px',
              borderRadius: 6, color: intensity(v) > 0.5 ? '#fff' : theme.colors.text,
              background: `${theme.colors.primary}${Math.round(intensity(v) * 220).toString(16).padStart(2, '0')}`,
            }}>{safeRender(v)}</td>)}
          </tr>)}</tbody>
        </table>
      </div>
    </SectionWrapper>
  );
}

/* ─── Treemap Section ──────────────────────────────────────────────────── */

function TreemapSection({ section, data }) {
  const { chartColors, theme } = data;
  const items = section.content?.data || [];
  if (items.length === 0) return null;
  const total = items.reduce((s, it) => s + (it.value || 0), 0) || 1;
  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, minHeight: 120 }}>
        {items.map((it, i) => {
          const pct = Math.max((it.value / total) * 100, 8);
          return (
            <div key={i} style={{
              flex: `1 1 ${pct}%`, minWidth: 60, minHeight: 50,
              background: `${chartColors[i % chartColors.length]}25`,
              border: `2px solid ${chartColors[i % chartColors.length]}60`,
              borderRadius: 8, padding: '10px 12px',
              display: 'flex', flexDirection: 'column', justifyContent: 'center',
            }}>
              <div style={{ fontSize: 15, fontWeight: 800, color: chartColors[i % chartColors.length] }}>{formatValue(it.value, it.unit)}</div>
              <div style={{ fontSize: 11, color: theme.colors.textMuted, marginTop: 2 }}>{safeRender(it.name || it.label)}</div>
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

/* ─── Waterfall Section ────────────────────────────────────────────────── */

function WaterfallSection({ section, data }) {
  const { theme } = data;
  const items = section.content?.data || [];
  if (items.length === 0) return null;
  const maxAbsVal = Math.max(...items.map(it => Math.abs(it.value || 0)), 1);
  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {items.map((it, i) => {
          const isIncrease = it.type === 'increase' || (it.type !== 'decrease' && it.type !== 'total' && it.value > 0);
          const isTotal = it.type === 'total';
          const pct = Math.max(Math.abs(it.value) / maxAbsVal * 100, 10);
          const color = isTotal ? theme.colors.primary : isIncrease ? '#22c55e' : '#ef4444';
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 80, fontSize: 12, fontWeight: 600, color: theme.colors.text, textAlign: 'right' }}>{safeRender(it.name || it.label)}</div>
              <div style={{ flex: 1, height: 24, background: `${theme.colors.surfaceHover}60`, borderRadius: 6, overflow: 'hidden', position: 'relative' }}>
                <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: 8 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#fff' }}>{formatValue(it.value, it.unit)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

/* ─── Histogram Section ────────────────────────────────────────────────── */

function HistogramSection({ section, data }) {
  const { chartColors, theme } = data;
  const bins = section.content?.data || [];
  if (bins.length === 0) return null;
  const maxCount = Math.max(...bins.map(b => b.count || b.value || 0), 1);
  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 140, padding: '0 4px' }}>
        {bins.map((b, i) => {
          const h = Math.max(((b.count || b.value || 0) / maxCount) * 100, 4);
          return (
            <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <span style={{ fontSize: 10, fontWeight: 700, color: theme.colors.text }}>{safeRender(b.count || b.value)}</span>
              <div style={{ width: '100%', height: `${h}%`, background: chartColors[i % chartColors.length], borderRadius: '4px 4px 0 0', minHeight: 4 }} />
              <span style={{ fontSize: 9, color: theme.colors.textMuted, textAlign: 'center' }}>{safeRender(b.range || b.name || b.label)}</span>
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

/* ─── Progress Section ─────────────────────────────────────────────────── */

function ProgressSection({ section, data }) {
  const { chartColors, theme } = data;
  const items = section.content?.data || [];
  if (items.length === 0) return null;
  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {items.map((it, i) => {
          const pct = Math.min(100, Math.max(0, (it.current / (it.target || 100)) * 100));
          const color = chartColors[i % chartColors.length];
          return (
            <div key={i}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: theme.colors.text }}>{safeRender(it.label)}</span>
                <span style={{ fontSize: 12, fontWeight: 700, color }}>{formatValue(it.current, it.unit)} / {formatValue(it.target, it.unit)}</span>
              </div>
              <div style={{ height: 10, background: `${theme.colors.surfaceHover}60`, borderRadius: 5, overflow: 'hidden', position: 'relative' }}>
                <div style={{ width: `${pct}%`, height: '100%', background: `linear-gradient(90deg, ${color}, ${color}BB)`, borderRadius: 5, transition: 'width 1s ease' }} />
                <div style={{ position: 'absolute', right: `${100 - Math.min(100, (it.target / (it.target || 100)) * 100)}%`, top: 0, bottom: 0, width: 2, background: theme.colors.text, opacity: 0.3 }} />
              </div>
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

/* ─── Ranking Section ──────────────────────────────────────────────────── */

function RankingSection({ section, data }) {
  const { theme } = data;
  const items = section.content?.data || [];
  if (items.length === 0) return null;
  const medalColors = ['#fbbf24', '#94a3b8', '#d97706'];
  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {items.map((it, i) => {
          const pos = it.position || (i + 1);
          const isMedal = pos <= 3;
          return (
            <div key={i} style={{
              ...premiumCard(theme, { padding: '12px 16px' }),
              display: 'flex', alignItems: 'center', gap: 12,
              borderLeft: isMedal ? `3px solid ${medalColors[pos - 1]}` : 'none',
            }}>
              <div style={{ width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: isMedal ? `${medalColors[pos - 1]}20` : `${theme.colors.surfaceHover}`, color: isMedal ? medalColors[pos - 1] : theme.colors.textMuted,
                fontSize: 14, fontWeight: 800, flexShrink: 0 }}>
                {pos}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: theme.colors.text }}>{safeRender(it.label || it.name)}</div>
              </div>
              <div style={{ fontSize: 16, fontWeight: 800, color: theme.colors.primary }}><CountUp text={formatValue(it.value, it.unit)} /></div>
              {it.change && <div style={{ fontSize: 11, color: it.change === 'up' ? '#22c55e' : it.change === 'down' ? '#ef4444' : theme.colors.textMuted }}>
                {it.change === 'up' ? '▲' : it.change === 'down' ? '▼' : '—'}
              </div>}
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

/* ─── Callout Section ──────────────────────────────────────────────────── */

function CalloutSection({ section, data }) {
  const { theme } = data;
  const text = section.content?.text || '';
  const value = section.content?.value || '';
  const context = section.content?.context || '';
  const sentiment = section.content?.sentiment || 'neutral';
  const color = sentiment === 'positive' ? '#22c55e' : sentiment === 'negative' ? '#ef4444' : theme.colors.primary;
  if (!text && !value) return null;
  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{ textAlign: 'center', padding: '20px 16px', background: `${color}08`, borderRadius: 14, border: `1px solid ${color}20` }}>
        {value && <div style={{ fontSize: 36, fontWeight: 900, color, lineHeight: 1.1, marginBottom: 8 }}>{safeRender(value)}</div>}
        {context && <div style={{ fontSize: 13, color: theme.colors.textMuted, marginBottom: 10 }}>{safeRender(context)}</div>}
        {text && <p style={{ fontSize: 15, color: theme.colors.text, lineHeight: 1.6, margin: 0 }}>{safeRender(text)}</p>}
      </div>
    </SectionWrapper>
  );
}

/* ─── Checklist Section ────────────────────────────────────────────────── */

function ChecklistSection({ section, data }) {
  const { theme } = data;
  const items = section.content?.data || [];
  if (items.length === 0) return null;
  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {items.map((it, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 8,
            background: `${theme.colors.surfaceHover}30`, opacity: it.done ? 1 : 0.7 }}>
            <div style={{ width: 22, height: 22, borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
              background: it.done ? `${theme.colors.accent}20` : 'transparent', border: it.done ? `1px solid ${theme.colors.accent}40` : `1px solid ${theme.colors.border}` }}>
              {it.done && <Check size={13} color={theme.colors.accent} />}
            </div>
            <span style={{ fontSize: 13, color: theme.colors.text, textDecoration: it.done ? 'line-through' : 'none', opacity: it.done ? 0.7 : 1 }}>
              {safeRender(it.text || it.label)}
            </span>
          </div>
        ))}
      </div>
    </SectionWrapper>
  );
}

/* ─── Milestones Section ───────────────────────────────────────────────── */

function MilestonesSection({ section, data }) {
  const { theme } = data;
  const items = section.content?.data || [];
  if (items.length === 0) return null;
  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{ position: 'relative', paddingLeft: 28 }}>
        <div style={{ position: 'absolute', left: 10, top: 0, bottom: 0, width: 2, background: `${theme.colors.border}60` }} />
        {items.map((it, i) => {
          const isDone = it.status === 'done' || it.status === 'completed';
          const isCurrent = it.status === 'current' || it.status === 'active';
          const dotColor = isDone ? '#22c55e' : isCurrent ? theme.colors.primary : theme.colors.textMuted;
          return (
            <div key={i} style={{ position: 'relative', marginBottom: 20 }}>
              <div style={{ position: 'absolute', left: -22, top: 4, width: 14, height: 14, borderRadius: '50%',
                background: isDone ? dotColor : 'transparent', border: `2px solid ${dotColor}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {isDone && <Check size={8} color="#fff" />}
              </div>
              <div style={{ fontSize: 11, color: theme.colors.textMuted, fontWeight: 600, marginBottom: 2 }}>{safeRender(it.date || '')}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: theme.colors.text }}>{safeRender(it.title)}</div>
              {it.description && <div style={{ fontSize: 12, color: theme.colors.textMuted, lineHeight: 1.5, marginTop: 2 }}>{safeRender(it.description)}</div>}
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

/* ─── Flowchart Section ────────────────────────────────────────────────── */

function FlowchartSection({ section, data }) {
  const { chartColors, theme } = data;
  const steps = section.content?.data || [];
  if (steps.length === 0) return null;
  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0 }}>
        {steps.map((st, i) => {
          const isDone = st.status === 'done' || st.status === 'completed';
          const isCurrent = st.status === 'current' || st.status === 'active';
          const color = isDone ? '#22c55e' : isCurrent ? theme.colors.primary : theme.colors.textMuted;
          return (
            <React.Fragment key={i}>
              <div style={{
                ...premiumCard(theme, { padding: '14px 20px' }),
                borderLeft: `3px solid ${color}`, width: '80%', textAlign: 'left',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 24, height: 24, borderRadius: '50%', background: `${color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {isDone ? <Check size={12} color={color} /> : <span style={{ fontSize: 11, fontWeight: 800, color }}>{i + 1}</span>}
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: theme.colors.text }}>{safeRender(st.step || st.title || st.label)}</div>
                </div>
                {st.description && <div style={{ fontSize: 12, color: theme.colors.textMuted, marginTop: 4, paddingLeft: 32 }}>{safeRender(st.description)}</div>}
              </div>
              {i < steps.length - 1 && (
                <div style={{ width: 2, height: 20, background: `${theme.colors.border}60` }} />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

/* ─── Metrics Grid Section ─────────────────────────────────────────────── */

function MetricsGridSection({ section, data }) {
  const { theme } = data;
  const items = section.content?.data || [];
  if (items.length === 0) return null;
  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        {items.map((it, i) => (
          <div key={i} style={{ ...premiumCard(theme, { padding: '12px 14px' }), textAlign: 'center' }}>
            {gradientAccent(theme, 'top', 2)}
            <div style={{ fontSize: 20, fontWeight: 800, color: theme.colors.primary }}><CountUp text={formatValue(it.value, it.unit)} /></div>
            <div style={{ fontSize: 11, color: theme.colors.textMuted, marginTop: 2 }}>{safeRender(it.label)}</div>
            {it.delta && <div style={{ fontSize: 11, fontWeight: 700, marginTop: 4,
              color: it.trend === 'up' ? '#22c55e' : it.trend === 'down' ? '#ef4444' : theme.colors.textMuted }}>
              {safeRender(it.delta)}
            </div>}
          </div>
        ))}
      </div>
    </SectionWrapper>
  );
}

/* ─── Highlights Section ───────────────────────────────────────────────── */

function HighlightsSection({ section, data }) {
  const { theme } = data;
  const items = section.content?.data || [];
  if (items.length === 0) return null;
  const colorMap = { primary: theme.colors.primary, accent: theme.colors.accent, secondary: theme.colors.secondary };
  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{ display: 'grid', gridTemplateColumns: items.length > 2 ? 'repeat(2, 1fr)' : '1fr', gap: 12 }}>
        {items.map((it, i) => {
          const c = colorMap[it.color] || theme.colors.primary;
          return (
            <div key={i} style={{ padding: '16px 18px', borderRadius: 12, background: `${c}10`, borderLeft: `4px solid ${c}` }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: c, marginBottom: 4 }}>{safeRender(it.title || it.label)}</div>
              <p style={{ fontSize: 13, color: theme.colors.text, lineHeight: 1.6, margin: 0 }}>{safeRender(it.text || it.description)}</p>
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

/* ─── Accordion Section ────────────────────────────────────────────────── */

function AccordionSection({ section, data }) {
  const { theme } = data;
  const items = section.content?.data || [];
  if (items.length === 0) return null;
  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {items.map((it, i) => (
          <div key={i} style={{ ...premiumCard(theme, { padding: '14px 18px' }) }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <ChevronRight size={14} color={theme.colors.primary} style={{ transform: 'rotate(90deg)' }} />
              <div style={{ fontSize: 14, fontWeight: 700, color: theme.colors.text }}>{safeRender(it.title || it.label)}</div>
            </div>
            <p style={{ fontSize: 13, color: theme.colors.textMuted, lineHeight: 1.6, margin: '0 0 0 22px' }}>{safeRender(it.content || it.text || it.description)}</p>
          </div>
        ))}
      </div>
    </SectionWrapper>
  );
}

/* ─── Bubble Section ───────────────────────────────────────────────────── */

function BubbleSection({ section, data }) {
  const { chartColors, theme } = data;
  const items = section.content?.data || [];
  if (items.length === 0) return null;
  const maxVal = Math.max(...items.map(it => it.value || 0), 1);
  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', padding: '10px 0' }}>
        {items.map((it, i) => {
          const size = Math.max(50, Math.min(120, (it.value / maxVal) * 120));
          const color = chartColors[i % chartColors.length];
          return (
            <div key={i} style={{
              width: size, height: size, borderRadius: '50%',
              background: `${color}20`, border: `2px solid ${color}60`,
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            }}>
              <div style={{ fontSize: Math.max(11, size / 5), fontWeight: 800, color }}>{formatValue(it.value, it.unit)}</div>
              <div style={{ fontSize: Math.max(8, size / 8), color: theme.colors.textMuted, textAlign: 'center', padding: '0 4px' }}>{safeRender(it.name || it.label)}</div>
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

/* ─── SWOT Section ─────────────────────────────────────────────────────── */

function SwotSection({ section, data }) {
  const { theme } = data;
  const items = section.content?.data || [];
  if (items.length === 0) return null;
  const categories = { strength: { label: 'Forças', color: '#22c55e', icon: '💪' }, weakness: { label: 'Fraquezas', color: '#f59e0b', icon: '⚠' },
    opportunity: { label: 'Oportunidades', color: '#3b82f6', icon: '🎯' }, threat: { label: 'Ameaças', color: '#ef4444', icon: '🛡' } };
  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
        {items.map((it, i) => {
          const cat = categories[it.category] || { label: it.category, color: theme.colors.primary, icon: '•' };
          const list = it.items || [it.description || it.text || ''];
          return (
            <div key={i} style={{ padding: '14px 16px', borderRadius: 10, background: `${cat.color}08`, border: `1px solid ${cat.color}25` }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: cat.color, marginBottom: 8 }}>{cat.label}</div>
              <ul style={{ margin: 0, paddingLeft: 16 }}>
                {(Array.isArray(list) ? list : [list]).map((txt, j) => (
                  <li key={j} style={{ fontSize: 12, color: theme.colors.text, lineHeight: 1.6, marginBottom: 2 }}>{safeRender(txt)}</li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

/* ─── Summary Cards Section ────────────────────────────────────────────── */

function SummaryCardsSection({ section, data }) {
  const { theme } = data;
  const items = section.content?.data || [];
  if (items.length === 0) return null;
  const iconMap = { chart: <BarChartIcon size={18} />, target: <Target size={18} />, clock: <Clock size={18} />, star: <Star size={18} />,
    award: <Award size={18} />, check: <CheckCircle size={18} />, alert: <AlertTriangle size={18} />, info: <Info size={18} /> };
  return (
    <SectionWrapper theme={theme} section={section}>
      <div style={{ display: 'grid', gridTemplateColumns: items.length > 2 ? 'repeat(2, 1fr)' : '1fr', gap: 12 }}>
        {items.map((it, i) => (
          <div key={i} style={{ ...premiumCard(theme, { padding: '16px 18px' }), display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            {gradientAccent(theme, 'left', 3)}
            <div style={{ width: 36, height: 36, borderRadius: 10, background: `${theme.colors.primary}15`, display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: theme.colors.primary, flexShrink: 0 }}>
              {iconMap[it.icon] || <Info size={18} />}
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: theme.colors.text, marginBottom: 4 }}>{safeRender(it.title || it.label)}</div>
              <p style={{ fontSize: 12, color: theme.colors.textMuted, lineHeight: 1.6, margin: 0 }}>{safeRender(it.text || it.description)}</p>
            </div>
          </div>
        ))}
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

function DynamicGrid({ sections, panels, chartColors, theme, trendColorMap, layout, design, editor }) {
  const { chart_data = [], kpi_data = [], table_data = [], comparison_data = [] } = panels;
  const gridData = { chartColors, theme, trendColorMap, chart_data, kpi_data, table_data, comparison_data };
  const [dragId, setDragId] = useState(null);
  const [overId, setOverId] = useState(null);
  const [resizing, setResizing] = useState(false);
  const endDrag = () => { setDragId(null); setOverId(null); };
  const move = (fromId, toId) => {
    const from = sections.findIndex(s => s.id === fromId);
    const to = sections.findIndex(s => s.id === toId);
    if (from < 0 || to < 0 || from === to) return;
    const next = [...sections];
    next.splice(to, 0, ...next.splice(from, 1));
    editor.onSections(next);
  };
  const dragProps = id => editor ? {
    draggable: !resizing,
    onDragStart: e => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', id); setDragId(id); },
    onDragOver: e => { if (!dragId) return; e.preventDefault(); setOverId(id); },
    onDrop: e => { e.preventDefault(); move(dragId, id); endDrag(); },
    onDragEnd: endDrag,
  } : {};
  // Cor própria do bloco: só aceita hexadecimal (o valor entra em CSS).
  const dataFor = section => {
    if (!/^#[0-9a-f]{6}$/i.test(section.accent || '')) return gridData;
    const own = { ...theme, colors: { ...theme.colors, primary: section.accent }, headerGradient: section.accent, series: theme.series && [section.accent, ...theme.series.slice(1)] };
    return { ...gridData, theme: own, chartColors: generateChartColors(own) };
  };
  const sizeStyle = section => ({
    ...(section.width ? { '--w': section.width } : {}),
    ...(section.height ? { '--h': `${section.height}px` } : {}),
    ...(/^#[0-9a-f]{6}$/i.test(section.accent || '') ? { '--panel-primary': section.accent } : {}),
  });
  return <div className="panel-grid">
    {sections.map((section, index) => <MotionSection index={index} id={section.id} key={section.id} {...dragProps(section.id)}
      style={sizeStyle(section)}
      className={`panel-section span-${sectionSpan(section, index, layout, design)} treatment-${sectionTreatment(section, index, design)}${section.width ? ' has-width' : ''}${section.height ? ' has-height' : ''}${editor ? ' is-editable' : ''}${dragId === section.id ? ' is-dragging' : ''}${overId === section.id && dragId !== section.id ? ' is-drop-target' : ''}`} aria-label={section.title || section.type}>
      {editor && <SectionTools section={section} index={index} total={sections.length} onResizing={setResizing}
        onMove={delta => move(section.id, sections[index + delta].id)}
        onUpdate={patch => editor.onSections(sections.map(s => s.id === section.id ? { ...s, ...patch } : s))}
        onDuplicate={() => editor.onSections([...sections.slice(0, index + 1), { ...section }, ...sections.slice(index + 1)])}
        onRemove={() => editor.onSections(sections.filter(s => s.id !== section.id))} />}
      {section.takeaway && <p className="panel-section-takeaway">{safeRender(section.takeaway)}</p>}
      <SectionRenderer section={section} data={dataFor(section)} />
      {section.content?.description && <p className="panel-section-caption">{safeRender(section.content.description)}</p>}
    </MotionSection>)}
  </div>;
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
