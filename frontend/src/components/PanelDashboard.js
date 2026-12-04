import React from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import {
  BarChart3, TrendingUp, TrendingDown, Minus, FileText,
  Info, Check, Zap, TrendingDown as TrendingDownIcon,
  Activity, Target, Award, Clock, Layers, Grid3X3,
  ArrowRight, Star, AlertTriangle, CheckCircle
} from 'lucide-react';

/* ─── Helpers ─────────────────────────────────────────────────────────────── */

const generateChartColors = (theme) => {
  const { primary, secondary, accent } = theme.colors;
  return [
    primary, secondary, accent,
    primary + 'CC', secondary + 'CC', accent + 'CC',
    primary + '88', secondary + '88', accent + '88',
  ];
};

const getCardStyle = (theme) => ({
  background: theme.colors.surface,
  border: `1px solid ${theme.colors.border}`,
  borderRadius: theme.cardStyle.borderRadius,
  backdropFilter: theme.cardStyle.backdropFilter,
  boxShadow: theme.cardStyle.boxShadow,
  transition: 'all 0.3s ease',
});

/* ─── Main Component ──────────────────────────────────────────────────────── */

export default function PanelDashboard({ panels, document, theme }) {
  const { title, subtitle, panel_type = 'full-dashboard', sections = [], chart_data = [], kpi_data = [], table_data = [], comparison_data = [], metadata = {} } = panels;
  const chartColors = generateChartColors(theme);

  const trendColorMap = {
    up: theme.colors.accent,
    down: '#ef4444',
    stable: theme.colors.textMuted,
  };

  return (
    <div style={{
      maxWidth: 1440,
      margin: '0 auto',
      padding: theme.name === 'corporate-clean' || theme.name === 'health-wellness' || theme.name === 'pastel' ? '2rem 1.5rem' : '2rem',
      background: theme.colors.background,
      color: theme.colors.text,
      minHeight: 'calc(100vh - 64px)',
      transition: 'all 0.4s ease',
    }}>
      {/* ─── Header ─── */}
      <div style={{
        background: `linear-gradient(135deg, ${theme.colors.primary}15, ${theme.colors.secondary}15)`,
        border: `1px solid ${theme.colors.border}`,
        borderRadius: theme.cardStyle.borderRadius,
        padding: theme.name === 'mono' || theme.name === 'retro' ? '20px 24px' : '24px 28px',
        marginBottom: 24,
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Decorative top bar */}
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0,
          height: theme.cardStyle.borderRadius === '2px' || theme.cardStyle.borderRadius === '0px' ? 2 : 4,
          background: theme.headerGradient,
        }} />

        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <FileText size={16} color={theme.colors.primary} />
              <span style={{
                fontSize: 11,
                color: theme.colors.textMuted,
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '1px',
              }}>
                {panel_type?.replace(/-/g, ' ').toUpperCase()} • Documento analisado
              </span>
            </div>
            <h2 style={{
              fontSize: 28,
              fontWeight: 800,
              color: theme.colors.text,
              marginBottom: 4,
              letterSpacing: theme.cardStyle.borderRadius === '2px' || theme.cardStyle.borderRadius === '0px' ? '-0.5px' : '-1px',
              background: theme.headerGradient,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}>
              {title}
            </h2>
            {subtitle && (
              <p style={{ fontSize: 15, color: theme.colors.textMuted, marginBottom: 4 }}>{subtitle}</p>
            )}
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 12, color: theme.colors.textMuted }}>Processado em</div>
            <div style={{ fontSize: 13, color: theme.colors.text, fontWeight: 500 }}>{document?.processedAt}</div>
          </div>
        </div>
      </div>

      {/* ─── Seções Dinâmicas ─── */}
      {sections.length > 0 ? (
        <DynamicGrid sections={sections} panels={panels} chartColors={chartColors} theme={theme} trendColorMap={trendColorMap} />
      ) : (
        <FallbackView panels={panels} chartColors={chartColors} theme={theme} trendColorMap={trendColorMap} />
      )}
    </div>
  );
}

/* ─── Data from sections or fallback ─────────────────────────────────────── */

function SectionRenderer({ section, data }) {
  const { type, title } = section;
  const { theme } = data;

  const sectionStyle = {
    ...getCardStyle(theme),
    padding: theme.name === 'mono' || theme.name === 'retro' ? '14px 18px' : '20px 24px',
    marginBottom: 16,
  };

  const sectionTitleStyle = {
    fontSize: 14,
    fontWeight: 700,
    color: theme.colors.text,
    marginBottom: 16,
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  };

  switch (type) {
    case 'narrative':
      return (
        <div style={sectionStyle}>
          {title && (
            <div style={sectionTitleStyle}>
              <Info size={16} color={theme.colors.primary} />
              {title}
            </div>
          )}
          <p style={{ fontSize: 15, color: theme.colors.text, lineHeight: 1.8, margin: 0 }}>
            {section.content?.text || 'Nenhum dado de narrativa disponível.'}
          </p>
        </div>
      );

    case 'kpis':
      return <KPISection section={section} data={data} />;

    case 'charts':
      return <ChartSection section={section} data={data} />;

    case 'table':
      return <TableSection section={section} data={data} />;

    case 'comparison':
      return <ComparisonSection section={section} data={data} />;

    case 'timeline':
      return <TimelineSection section={section} data={data} />;

    case 'scorecard':
      return <ScorecardSection section={section} data={data} />;

    case 'stats':
      return <StatsSection section={section} data={data} />;

    case 'funnel':
      return <FunnelSection section={section} data={data} />;

    case 'pyramid':
      return <PyramidSection section={section} data={data} />;

    case 'gauge':
      return <GaugeSection section={section} data={data} />;

    case 'radar':
      return <RadarSection section={section} data={data} />;

    case 'quote':
      return <QuoteSection section={section} data={data} />;

    case 'list':
      return <ListSection section={section} data={data} />;

    case 'matrix':
      return <MatrixSection section={section} data={data} />;

    default:
      return (
        <div style={sectionStyle}>
          {title && <div style={sectionTitleStyle}>{title}</div>}
          <p style={{ fontSize: 14, color: theme.colors.textMuted }}>Tipo de seção não mapeado: {type}</p>
        </div>
      );
  }
}

/* ─── KPIs Section ───────────────────────────────────────────────────────── */

function KPISection({ section, data }) {
  const { chartColors, theme, trendColorMap } = data;
  const kpis = section.content?.kpis || section.content?.data || [];
  const fallbackKpis = data.kpi_data || [];
  const allKpis = kpis.length > 0 ? kpis : fallbackKpis;

  if (allKpis.length === 0) return null;

  return (
    <div style={getCardStyle(theme)}>
      {section.title && (
        <div style={{ fontSize: 14, fontWeight: 700, color: theme.colors.text, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <TrendingUp size={16} color={theme.colors.primary} />
          {section.title}
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(allKpis.length, 4)}, 1fr)`, gap: 12 }}>
        {allKpis.map((kpi, i) => {
          const color = chartColors[i % chartColors.length];
          const trend = kpi.trend || 'stable';
          const trendColor = trendColorMap[trend] || trendColorMap.stable;

          return (
            <div key={i} style={{
              ...getCardStyle(theme),
              padding: '14px 16px',
              position: 'relative',
              overflow: 'hidden',
            }}>
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: color }} />
              <div style={{ fontSize: 11, color: theme.colors.textMuted, marginBottom: 4, fontWeight: 500 }}>{kpi.label}</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: theme.colors.text, letterSpacing: '-1px' }}>
                {kpi.value}
                {kpi.unit ? <span style={{ fontSize: 14, color: theme.colors.textMuted, fontWeight: 500 }}>{kpi.unit}</span> : ''}
              </div>
              {kpi.trend && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 6 }}>
                  {kpi.trend === 'up' ? <TrendingUp size={12} color={trendColor} /> :
                   kpi.trend === 'down' ? <TrendingDownIcon size={12} color={trendColor} /> :
                   <Minus size={12} color={trendColor} />}
                  <span style={{ fontSize: 10, color: trendColor, fontWeight: 500 }}>
                    {kpi.trend === 'up' ? 'Em alta' : kpi.trend === 'down' ? 'Em baixa' : 'Estável'}
                  </span>
                </div>
              )}
              {kpi.context && (
                <div style={{ fontSize: 10, color: theme.colors.textMuted, marginTop: 4 }}>{kpi.context}</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─── Charts Section ─────────────────────────────────────────────────────── */

function ChartSection({ section, data }) {
  const { chartColors, theme } = data;
  const charts = section.content?.charts || [];
  const chartType = section.content?.chartType || section.type === 'charts' ? 'bar' : 'bar';
  const chartData = section.content?.data || data.chart_data || [];

  if (chartData.length === 0) return null;

  const isPie = chartType === 'pie';
  const isLine = chartType === 'line';
  const isArea = chartType === 'area';
  const isBar = chartType === 'bar';

  const chartKeys = Object.keys(chartData[0] || {});
  const xKey = chartKeys.find(k => k !== 'value' && k !== 'values') || chartKeys[0];
  const yKeys = chartKeys.filter(k => k !== xKey);

  return (
    <div style={getCardStyle(theme)}>
      {section.title && (
        <div style={{ fontSize: 14, fontWeight: 700, color: theme.colors.text, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <BarChart3 size={16} color={theme.colors.primary} />
          {section.title}
        </div>
      )}
      <div style={{ height: 300 }}>
        <ResponsiveContainer width="100%" height="100%">
          {isPie ? (
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value }) => `${name}: ${value}`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={chartColors[index % chartColors.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{
                background: theme.colors.surface,
                border: `1px solid ${theme.colors.border}`,
                borderRadius: theme.cardStyle.borderRadius,
                color: theme.colors.text,
              }} />
              <Legend wrapperStyle={{ fontSize: 12, color: theme.colors.textMuted }} />
            </PieChart>
          ) : isLine || isArea ? (
            <LineChart data={chartData}>
              {isArea && <Area type="monotone" dataKey={yKeys[0]} stroke={chartColors[0]} fill={chartColors[0] + '30'} />}
              <Line type="monotone" dataKey={yKeys[0]} stroke={chartColors[0]} strokeWidth={2} dot={{ fill: chartColors[0] }} />
              {yKeys.slice(1).map((key, i) => (
                <Line key={i} type="monotone" dataKey={key} stroke={chartColors[(i+1) % chartColors.length]} strokeWidth={2} dot={{ fill: chartColors[(i+1) % chartColors.length] }} />
              ))}
              <CartesianGrid strokeDasharray="3 3" stroke={theme.colors.border} />
              <XAxis dataKey={xKey} stroke={theme.colors.textMuted} fontSize={11} />
              <YAxis stroke={theme.colors.textMuted} fontSize={11} />
              <Tooltip contentStyle={{
                background: theme.colors.surface,
                border: `1px solid ${theme.colors.border}`,
                borderRadius: theme.cardStyle.borderRadius,
                color: theme.colors.text,
              }} />
            </LineChart>
          ) : (
            <BarChart data={chartData}>
              {yKeys.map((key, i) => (
                <Bar key={i} dataKey={key} fill={chartColors[i % chartColors.length]} radius={[4, 4, 0, 0]} />
              ))}
              <CartesianGrid strokeDasharray="3 3" stroke={theme.colors.border} />
              <XAxis dataKey={xKey} stroke={theme.colors.textMuted} fontSize={11} />
              <YAxis stroke={theme.colors.textMuted} fontSize={11} />
              <Tooltip contentStyle={{
                background: theme.colors.surface,
                border: `1px solid ${theme.colors.border}`,
                borderRadius: theme.cardStyle.borderRadius,
                color: theme.colors.text,
              }} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* ─── Table Section ──────────────────────────────────────────────────────── */

function TableSection({ section, data }) {
  const { theme } = data;
  const tableData = section.content?.data || data.table_data || [];
  const headers = section.content?.headers || (tableData.length > 0 ? Object.keys(tableData[0]) : []);

  if (tableData.length === 0 || headers.length === 0) return null;

  return (
    <div style={getCardStyle(theme)}>
      {section.title && (
        <div style={{ fontSize: 14, fontWeight: 700, color: theme.colors.text, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Grid3X3 size={16} color={theme.colors.primary} />
          {section.title}
        </div>
      )}
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              {headers.map((h, i) => (
                <th key={i} style={{
                  padding: '10px 14px',
                  textAlign: 'left',
                  fontSize: 11,
                  fontWeight: 700,
                  color: theme.colors.primary,
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  borderBottom: `2px solid ${theme.colors.border}`,
                }}>
                  {h.replace(/_/g, ' ')}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tableData.map((row, i) => (
              <tr key={i} style={{ borderTop: `1px solid ${theme.colors.border}` }}>
                {headers.map((h, j) => (
                  <td key={j} style={{ padding: '10px 14px', fontSize: 13, color: theme.colors.text }}>
                    {String(row[h] || '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ─── Comparison Section ─────────────────────────────────────────────────── */

function ComparisonSection({ section, data }) {
  const { chartColors, theme } = data;
  const items = section.content?.data || data.comparison_data || [];

  if (items.length === 0) return null;

  return (
    <div style={getCardStyle(theme)}>
      {section.title && (
        <div style={{ fontSize: 14, fontWeight: 700, color: theme.colors.text, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Layers size={16} color={theme.colors.primary} />
          {section.title}
        </div>
      )}
      {items.map((item, i) => {
        const value = parseFloat(item.value) || 0;
        const maxVal = Math.max(...items.map(it => parseFloat(it.value) || 0), 1);
        const pct = Math.min((value / maxVal) * 100, 100);

        return (
          <div key={i} style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: theme.colors.text }}>{item.label}</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: chartColors[i % chartColors.length] }}>
                {item.value}{item.unit ? item.unit : ''}
              </span>
            </div>
            <div style={{
              height: 8,
              background: theme.colors.surfaceHover,
              borderRadius: theme.name === 'mono' || theme.name === 'retro' ? 2 : 4,
              overflow: 'hidden',
            }}>
              <div style={{
                height: '100%',
                width: `${pct}%`,
                background: chartColors[i % chartColors.length],
                borderRadius: theme.cardStyle.borderRadius,
                transition: 'width 0.8s ease',
              }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ─── Timeline Section ───────────────────────────────────────────────────── */

function TimelineSection({ section, data }) {
  const { theme } = data;
  const events = section.content?.data || [];

  if (events.length === 0) return null;

  return (
    <div style={getCardStyle(theme)}>
      {section.title && (
        <div style={{ fontSize: 14, fontWeight: 700, color: theme.colors.text, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Clock size={16} color={theme.colors.primary} />
          {section.title}
        </div>
      )}
      <div style={{ position: 'relative', paddingLeft: 20 }}>
        <div style={{
          position: 'absolute',
          left: 5,
          top: 8,
          bottom: 8,
          width: 2,
          background: theme.colors.border,
        }} />
        {events.map((event, i) => (
          <div key={i} style={{ display: 'flex', gap: 14, marginBottom: 16, position: 'relative' }}>
            <div style={{
              position: 'absolute',
              left: -18,
              width: 12,
              height: 12,
              borderRadius: '50%',
              background: theme.colors.primary,
              border: `2px solid ${theme.colors.surface}`,
              zIndex: 1,
            }} />
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: theme.colors.primary, marginBottom: 2 }}>
                {event.date || `Item ${i + 1}`}
              </div>
              <div style={{ fontSize: 13, color: theme.colors.text, fontWeight: 600 }}>{event.title || event.label || event.text}</div>
              {event.description && (
                <div style={{ fontSize: 12, color: theme.colors.textMuted, marginTop: 2, lineHeight: 1.5 }}>
                  {event.description}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Scorecard Section ──────────────────────────────────────────────────── */

function ScorecardSection({ section, data }) {
  const { theme } = data;
  const scores = section.content?.data || section.content?.kpis || [];

  if (scores.length === 0) return null;

  const scoreColor = (s) => {
    const val = parseInt(String(s.value).replace(/[^0-9]/g, ''));
    if (val >= 80) return '#22c55e';
    if (val >= 60) return '#eab308';
    return '#ef4444';
  };

  return (
    <div style={getCardStyle(theme)}>
      {section.title && (
        <div style={{ fontSize: 14, fontWeight: 700, color: theme.colors.text, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Target size={16} color={theme.colors.primary} />
          {section.title}
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
        {scores.map((s, i) => {
          const val = parseInt(String(s.value).replace(/[^0-9]/g, '')) || 0;
          return (
            <div key={i} style={{
              ...getCardStyle(theme),
              padding: '16px',
              textAlign: 'center',
            }}>
              <div style={{ position: 'relative', width: 80, height: 80, margin: '0 auto 10px' }}>
                <svg viewBox="0 0 36 36" style={{ position: 'absolute', top: 0, left: 0, transform: 'rotate(-90deg)' }}>
                  <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none" stroke={theme.colors.surfaceHover} strokeWidth="3" />
                  <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none" stroke={scoreColor(s)} strokeWidth="3"
                    strokeDasharray={`${val}, 100`} strokeDashoffset="0" strokeLinecap="round" />
                </svg>
                <div style={{
                  position: 'absolute', top: '50%', left: '50%',
                  transform: 'translate(-50%, -50%)',
                  fontSize: 18, fontWeight: 800, color: theme.colors.text,
                }}>
                  {val}
                </div>
              </div>
              <div style={{ fontSize: 12, color: theme.colors.textMuted, fontWeight: 500 }}>{s.label}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─── Stats Section ──────────────────────────────────────────────────────── */

function StatsSection({ section, data }) {
  const { theme } = data;
  const stats = section.content?.data || [];

  if (stats.length === 0) return null;

  const iconMap = {
    users: <Activity size={18} />,
    revenue: <Award size={18} />,
    growth: <TrendingUp size={18} />,
    performance: <Zap size={18} />,
  };

  return (
    <div style={getCardStyle(theme)}>
      {section.title && (
        <div style={{ fontSize: 14, fontWeight: 700, color: theme.colors.text, marginBottom: 14 }}>
          {section.title}
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
        {stats.map((s, i) => (
          <div key={i} style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '12px 14px',
            background: theme.colors.surfaceHover,
            borderRadius: theme.cardStyle.borderRadius,
          }}>
            <div style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: `${theme.colors.primary}20`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: theme.colors.primary,
            }}>
              {iconMap[s.icon] || <Activity size={18} />}
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 800, color: theme.colors.text }}>{s.value}</div>
              <div style={{ fontSize: 11, color: theme.colors.textMuted }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Funnel Section ─────────────────────────────────────────────────────── */

function FunnelSection({ section, data }) {
  const { chartColors, theme } = data;
  const steps = section.content?.data || [];

  if (steps.length === 0) return null;

  const maxVal = Math.max(...steps.map(s => s.value || 0), 1);

  return (
    <div style={getCardStyle(theme)}>
      {section.title && (
        <div style={{ fontSize: 14, fontWeight: 700, color: theme.colors.text, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Layers size={16} color={theme.colors.primary} />
          {section.title}
        </div>
      )}
      {steps.map((step, i) => {
        const pct = Math.max((step.value / maxVal) * 100, 15);
        return (
          <div key={i} style={{ marginBottom: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: theme.colors.text }}>{step.label || step.name}</span>
              <span style={{ fontSize: 12, color: theme.colors.textMuted }}>
                {step.value}{step.unit || ''} ({step.conversion || step.pct || ''}%)
              </span>
            </div>
            <div style={{ height: 24, background: theme.colors.surfaceHover, borderRadius: theme.cardStyle.borderRadius, overflow: 'hidden' }}>
              <div style={{
                height: '100%',
                width: `${pct}%`,
                background: `linear-gradient(90deg, ${chartColors[i % chartColors.length]}, ${chartColors[(i+1) % chartColors.length]})`,
                borderRadius: theme.cardStyle.borderRadius,
                display: 'flex',
                alignItems: 'center',
                paddingLeft: 8,
                fontSize: 11,
                fontWeight: 700,
                color: theme.colors.text,
              }}>
                {pct > 20 ? `${step.value}` : ''}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ─── Pyramid Section ────────────────────────────────────────────────────── */

function PyramidSection({ section, data }) {
  const { chartColors, theme } = data;
  const layers = section.content?.data || [];

  if (layers.length === 0) return null;

  return (
    <div style={getCardStyle(theme)}>
      {section.title && (
        <div style={{ fontSize: 14, fontWeight: 700, color: theme.colors.text, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Target size={16} color={theme.colors.primary} />
          {section.title}
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column-reverse', gap: 6, alignItems: 'center' }}>
        {layers.map((layer, i) => {
          const width = 100 - (i * (30 / layers.length));
          return (
            <div key={i} style={{
              width: `${width}%`,
              background: chartColors[i % chartColors.length],
              padding: '10px 0',
              textAlign: 'center',
              borderRadius: i === 0 ? theme.cardStyle.borderRadius : '0',
              transition: 'all 0.3s ease',
            }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: theme.colors.text }}>{layer.label || layer.name}</div>
              {layer.value && (
                <div style={{ fontSize: 11, color: `${theme.colors.text}CC` }}>{layer.value}</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─── Gauge Section ──────────────────────────────────────────────────────── */

function GaugeSection({ section, data }) {
  const { theme } = data;
  const gauges = section.content?.data || [];

  if (gauges.length === 0) return null;

  return (
    <div style={getCardStyle(theme)}>
      {section.title && (
        <div style={{ fontSize: 14, fontWeight: 700, color: theme.colors.text, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Award size={16} color={theme.colors.primary} />
          {section.title}
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 16 }}>
        {gauges.map((g, i) => {
          const val = parseFloat(g.value) || 0;
          const color = val >= 80 ? '#22c55e' : val >= 60 ? '#eab308' : '#ef4444';
          return (
            <div key={i} style={{ textAlign: 'center' }}>
              <div style={{ position: 'relative', width: 100, height: 60, margin: '0 auto' }}>
                <svg viewBox="0 0 100 60" style={{ width: '100%', height: '60px' }}>
                  <path d="M 10 50 A 40 40 0 0 1 90 50" fill="none" stroke={theme.colors.surfaceHover} strokeWidth="8" strokeLinecap="round" />
                  <path d="M 10 50 A 40 40 0 0 1 90 50" fill="none" stroke={color} strokeWidth="8" strokeLinecap="round"
                    strokeDasharray={`${val * 1.26} 126`} />
                </svg>
                <div style={{ position: 'absolute', bottom: 2, left: '50%', transform: 'translateX(-50%)', fontSize: 20, fontWeight: 800, color: theme.colors.text }}>
                  {val}%
                </div>
              </div>
              <div style={{ fontSize: 11, color: theme.colors.textMuted, marginTop: 4 }}>{g.label || g.name}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─── Radar Section ──────────────────────────────────────────────────────── */

function RadarSection({ section, data }) {
  const { chartColors, theme } = data;
  const dataArr = section.content?.data || [];

  if (dataArr.length === 0) return null;

  const keys = Object.keys(dataArr[0]).filter(k => k !== 'name' && k !== 'label');

  return (
    <div style={getCardStyle(theme)}>
      {section.title && (
        <div style={{ fontSize: 14, fontWeight: 700, color: theme.colors.text, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Star size={16} color={theme.colors.primary} />
          {section.title}
        </div>
      )}
      <div style={{ height: 300 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={dataArr} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke={theme.colors.border} />
            <XAxis type="number" stroke={theme.colors.textMuted} fontSize={11} />
            <YAxis dataKey="name" type="category" stroke={theme.colors.textMuted} fontSize={10} width={80} />
            <Tooltip contentStyle={{ background: theme.colors.surface, border: `1px solid ${theme.colors.border}`, borderRadius: theme.cardStyle.borderRadius, color: theme.colors.text }} />
            {keys.map((key, i) => (
              <Bar key={i} dataKey={key} fill={chartColors[i % chartColors.length]} radius={[0, 4, 4, 0]} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* ─── Quote Section ──────────────────────────────────────────────────────── */

function QuoteSection({ section, data }) {
  const { theme } = data;
  const quote = section.content?.text || '';
  const author = section.content?.author || '';

  if (!quote) return null;

  return (
    <div style={{
      ...getCardStyle(theme),
      padding: '24px 28px',
      borderLeft: `4px solid ${theme.colors.primary}`,
    }}>
      <p style={{ fontSize: 16, fontStyle: 'italic', color: theme.colors.text, lineHeight: 1.7, margin: '0 0 12px 0' }}>
        "{quote}"
      </p>
      {author && (
        <p style={{ fontSize: 13, color: theme.colors.textMuted, fontWeight: 600, margin: 0 }}>
          — {author}
        </p>
      )}
    </div>
  );
}

/* ─── List Section ───────────────────────────────────────────────────────── */

function ListSection({ section, data }) {
  const { theme } = data;
  const items = section.content?.data || [];

  if (items.length === 0) return null;

  return (
    <div style={getCardStyle(theme)}>
      {section.title && (
        <div style={{ fontSize: 14, fontWeight: 700, color: theme.colors.text, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <CheckCircle size={16} color={theme.colors.primary} />
          {section.title}
        </div>
      )}
      <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {items.map((item, i) => (
          <li key={i} style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
            padding: '8px 0',
            borderBottom: i < items.length - 1 ? `1px solid ${theme.colors.border}` : 'none',
          }}>
            <Check size={14} color={theme.colors.accent} style={{ marginTop: 3, flexShrink: 0 }} />
            <span style={{ fontSize: 13, color: theme.colors.text, lineHeight: 1.5 }}>
              {item.label || item.text || item.name || item}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ─── Matrix Section (2×2) ──────────────────────────────────────────────── */

function MatrixSection({ section, data }) {
  const { theme } = data;
  const cells = section.content?.data || [];

  if (cells.length === 0) return null;

  return (
    <div style={getCardStyle(theme)}>
      {section.title && (
        <div style={{ fontSize: 14, fontWeight: 700, color: theme.colors.text, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Grid3X3 size={16} color={theme.colors.primary} />
          {section.title}
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        {cells.map((cell, i) => {
          const isPositive = cell.sentiment === 'positive' || cell.category === 'strength' || cell.category === 'opportunity';
          const borderColor = cell.category === 'strength' ? '#22c55e' :
                              cell.category === 'opportunity' ? '#3b82f6' :
                              cell.category === 'threat' ? '#ef4444' :
                              cell.category === 'weakness' ? '#f59e0b' :
                              isPositive ? theme.colors.accent : '#64748b';

          return (
            <div key={i} style={{
              ...getCardStyle(theme),
              padding: '14px 16px',
              borderLeft: `3px solid ${borderColor}`,
            }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: theme.colors.text, marginBottom: 4 }}>
                {cell.label || cell.title || cell.name || `Item ${i + 1}`}
              </div>
              <div style={{ fontSize: 12, color: theme.colors.textMuted, lineHeight: 1.5 }}>
                {cell.description || cell.text || ''}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─── Dynamic Grid Renderer ──────────────────────────────────────────────── */

function DynamicGrid({ sections, panels, chartColors, theme, trendColorMap }) {
  const { chart_data = [], kpi_data = [], table_data = [], comparison_data = [] } = panels;
  const gridData = { chartColors, theme, trendColorMap, chart_data, kpi_data, table_data, comparison_data };

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(2, 1fr)',
      gap: 20,
    }}>
      {sections.map((section, idx) => {
        const isFull = section.colspan === 2 || section.size === 'full';
        return (
          <div key={idx} style={{ gridColumn: isFull ? 'span 2' : 'span 1' }}>
            <SectionRenderer section={section} data={gridData} />
          </div>
        );
      })}
    </div>
  );
}

/* ─── Fallback View (legacy structure) ──────────────────────────────────── */

function FallbackView({ panels, chartColors, theme, trendColorMap }) {
  const { title, subtitle, summary, chart_data = [], kpi_data = [], table_data = [], insights = [] } = panels;

  return (
    <>
      {summary && (
        <div style={{ ...getCardStyle(theme), padding: '20px 24px', marginBottom: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, color: theme.colors.text, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileText size={16} color={theme.colors.primary} /> Resumo
          </h3>
          <p style={{ fontSize: 14, color: theme.colors.text, lineHeight: 1.7, margin: 0 }}>{summary}</p>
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
          data={{ theme, table_data, table_data }}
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
