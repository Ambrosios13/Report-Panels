import React from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import {
  BarChart3, TrendingUp, TrendingDown, Minus, FileText,
  Info, Check, Zap
} from 'lucide-react';

/* Cores dinâmicas dos gráficos baseadas no tema */
const generateChartColors = (theme) => {
  return [
    theme.colors.primary,
    theme.colors.secondary,
    theme.colors.accent,
    theme.colors.primary + 'CC',
    theme.colors.secondary + 'CC',
    theme.colors.accent + 'CC',
    theme.colors.primary + '88',
    theme.colors.secondary + '88',
  ];
};

/* Estilos baseados no tema */
const getCardStyle = (theme) => ({
  background: theme.colors.surface,
  border: `1px solid ${theme.colors.border}`,
  borderRadius: theme.cardStyle.borderRadius,
  backdropFilter: theme.cardStyle.backdropFilter,
  boxShadow: theme.cardStyle.boxShadow,
  transition: 'all 0.3s ease',
});

const getStyleVariable = (varName) => `var(${varName})`;

export default function PanelDashboard({ panels, document, theme }) {
  const { title, subtitle, summary, kpis = [], charts = [], tables = [], insights = [], metadata = {} } = panels;
  const chartColors = generateChartColors(theme);

  /* Helpers de cor baseados no tema */
  const trendColorMap = {
    up: theme.colors.accent,
    down: '#ef4444',
    stable: theme.colors.textMuted,
  };

  return (
    <div style={{ maxWidth: 1440, margin: '0 auto', padding: '2rem' }}>
      {/* ─── Header do Documento ─── */}
      <div style={{
        background: `linear-gradient(135deg, ${theme.colors.primary}15, ${theme.colors.secondary}15)`,
        border: `1px solid ${theme.colors.border}`,
        borderRadius: theme.cardStyle.borderRadius,
        padding: '24px 28px',
        marginBottom: 24,
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Barra decorativa no topo */}
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0,
          height: 4,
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
                Documento analisado
              </span>
            </div>
            <h2 style={{
              fontSize: 28,
              fontWeight: 800,
              color: theme.colors.text,
              marginBottom: 4,
              letterSpacing: '-0.5px',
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

      {/* ─── Resumo Executivo ─── */}
      <div style={getCardStyle(theme)}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <Info size={16} color={theme.colors.primary} />
          <span style={{
            fontSize: 13,
            fontWeight: 600,
            color: theme.colors.textMuted,
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
          }}>
            Resumo Executivo
          </span>
        </div>
        <p style={{ fontSize: 15, color: theme.colors.text, lineHeight: 1.7 }}>
          {summary}
        </p>
      </div>

      {/* ─── KPIs ─── */}
      {kpis.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <h3 style={{
            fontSize: 16,
            fontWeight: 700,
            color: theme.colors.text,
            marginBottom: 14,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}>
            <TrendingUp size={18} color={theme.colors.primary} />
            Indicadores-Chave
          </h3>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
            gap: 14,
          }}>
            {kpis.map((kpi, i) => {
              const color = chartColors[i % chartColors.length];
              const trend = kpi.trend || 'stable';
              const trendColor = trendColorMap[trend] || trendColorMap.stable;

              return (
                <div key={i} style={{
                  ...getCardStyle(theme),
                  position: 'relative',
                  overflow: 'hidden',
                }}>
                  {/* Barra superior colorida */}
                  <div style={{
                    position: 'absolute',
                    top: 0, left: 0, right: 0,
                    height: 3,
                    background: `linear-gradient(90deg, ${color}, ${color}00)`,
                  }} />

                  <div style={{ fontSize: 12, color: theme.colors.textMuted, marginBottom: 6, fontWeight: 500 }}>
                    {kpi.label}
                  </div>
                  <div style={{
                    fontSize: 28,
                    fontWeight: 800,
                    color: theme.colors.text,
                    letterSpacing: '-1px',
                  }}>
                    {kpi.value}
                    {kpi.unit ? (
                      <span style={{
                        fontSize: 16,
                        color: theme.colors.textMuted,
                        fontWeight: 500,
                        marginLeft: 2,
                      }}>{kpi.unit}</span>
                    ) : ''}
                  </div>
                  {kpi.trend && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 8 }}>
                      {kpi.trend === 'up' ? <TrendingUp size={14} color={trendColor} /> :
                       kpi.trend === 'down' ? <TrendingDown size={14} color={trendColor} /> :
                       <Minus size={14} color={trendColor} />}
                      <span style={{
                        fontSize: 11,
                        color: trendColor,
                        fontWeight: 500,
                      }}>
                        {kpi.trend === 'up' ? 'Em alta' : kpi.trend === 'down' ? 'Em baixa' : 'Estável'}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ─── Gráficos ─── */}
      {charts.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <h3 style={{
            fontSize: 16,
            fontWeight: 700,
            color: theme.colors.text,
            marginBottom: 14,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}>
            <BarChart3 size={18} color={theme.colors.secondary} />
            Gráficos Analíticos
          </h3>
          <div style={{
            display: 'grid',
            gridTemplateColumns: charts.length === 1 ? '1fr' : 'repeat(auto-fit, minmax(400px, 1fr))',
            gap: 16,
          }}>
            {charts.map((chart, i) => (
              <ChartCard key={i} chart={chart} theme={theme} color={chartColors[i % chartColors.length]} />
            ))}
          </div>
        </div>
      )}

      {/* ─── Insights ─── */}
      {insights.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <h3 style={{
            fontSize: 16,
            fontWeight: 700,
            color: theme.colors.text,
            marginBottom: 14,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}>
            <Zap size={18} color={theme.colors.accent} />
            Insights & Conclusões
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {insights.map((insight, i) => (
              <div key={i} style={getCardStyle(theme)}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <div style={{
                    minWidth: 24,
                    height: 24,
                    borderRadius: theme.cardStyle.borderRadius === '2px' ? '2px' : '6px',
                    background: `${theme.colors.accent}22`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <Check size={14} color={theme.colors.accent} />
                  </div>
                  <p style={{ fontSize: 14, color: theme.colors.text, lineHeight: 1.6, margin: 0 }}>
                    {insight}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── Tabelas ─── */}
      {tables.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <h3 style={{
            fontSize: 16,
            fontWeight: 700,
            color: theme.colors.text,
            marginBottom: 14,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}>
            <FileText size={18} color={theme.colors.primary} />
            Dados Detalhados
          </h3>
          {tables.map((table, i) => (
            <DataTable key={i} table={table} theme={theme} />
          ))}
        </div>
      )}

      {/* ─── Metadados ─── */}
      {Object.keys(metadata).length > 0 && (
        <div style={getCardStyle(theme)}>
          <div style={{
            fontSize: 12,
            color: theme.colors.textMuted,
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            marginBottom: 10,
          }}>
            Metadados do Documento
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
            {Object.entries(metadata).map(([key, value]) => (
              key !== 'source' && (
                <div key={key} style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{
                    fontSize: 11,
                    color: theme.colors.textMuted,
                    textTransform: 'capitalize',
                  }}>
                    {key.replace(/_/g, ' ')}
                  </span>
                  <span style={{
                    fontSize: 13,
                    color: theme.colors.text,
                    fontWeight: 500,
                  }}>
                    {typeof value === 'number'
                      ? key.includes('count') ? `${value.toLocaleString('pt-BR')} itens` : value.toLocaleString('pt-BR')
                      : String(value)}
                  </span>
                </div>
              )
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Chart Card Component ─────────────────────────────────────────── */

function ChartCard({ chart, theme, color }) {
  const { type, title, data, x_label, y_label } = chart;
  const isPie = type === 'pie' || type === 'donut';

  const customTooltipStyle = {
    background: theme.colors.surface,
    border: `1px solid ${theme.colors.border}`,
    borderRadius: theme.cardStyle.borderRadius,
    color: theme.colors.text,
    fontSize: 12,
    backdropFilter: theme.cardStyle.backdropFilter,
  };

  return (
    <div style={getCardStyle(theme)}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 16,
      }}>
        <h4 style={{
          fontSize: 14,
          fontWeight: 700,
          color: theme.colors.text,
        }}>
          {title}
        </h4>
        <span style={{
          fontSize: 10,
          fontWeight: 600,
          padding: '3px 8px',
          borderRadius: theme.cardStyle.borderRadius,
          background: `${color}22`,
          color: color,
          textTransform: 'uppercase',
        }}>
          {type?.toUpperCase() || 'CHART'}
        </span>
      </div>

      {isPie ? (
        <ResponsiveContainer width="100%" height={260}>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={type === 'donut' ? 45 : 0}
              outerRadius={type === 'donut' ? 80 : 95}
              paddingAngle={2}
              dataKey="value"
              stroke="none"
            >
              {data.map((_, i) => (
                <Cell key={i} fill={generateChartColors(theme)[i % generateChartColors(theme).length]} />
              ))}
            </Pie>
            <Tooltip contentStyle={customTooltipStyle} formatter={(v) => v.toLocaleString('pt-BR')} />
            <Legend wrapperStyle={{ fontSize: 11, color: theme.colors.textMuted }} />
          </PieChart>
        </ResponsiveContainer>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          {type === 'bar' ? (
            <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={theme.colors.border} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: theme.colors.textMuted }} />
              <YAxis tick={{ fontSize: 11, fill: theme.colors.textMuted }} />
              <Tooltip contentStyle={customTooltipStyle} formatter={(v) => v.toLocaleString('pt-BR')} />
              <Bar dataKey="value" fill={color} radius={[4, 4, 0, 0]} />
            </BarChart>
          ) : type === 'line' ? (
            <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={theme.colors.border} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: theme.colors.textMuted }} />
              <YAxis tick={{ fontSize: 11, fill: theme.colors.textMuted }} />
              <Tooltip contentStyle={customTooltipStyle} formatter={(v) => v.toLocaleString('pt-BR')} />
              <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2.5} dot={{ fill: color, strokeWidth: 2 }} activeDot={{ r: 6 }} />
            </LineChart>
          ) : type === 'area' ? (
            <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={theme.colors.border} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: theme.colors.textMuted }} />
              <YAxis tick={{ fontSize: 11, fill: theme.colors.textMuted }} />
              <Tooltip contentStyle={customTooltipStyle} formatter={(v) => v.toLocaleString('pt-BR')} />
              <Area type="monotone" dataKey="value" stroke={color} fill={`${color}33`} strokeWidth={2.5} />
            </AreaChart>
          ) : null}
        </ResponsiveContainer>
      )}
    </div>
  );
}

/* ─── Data Table Component ─────────────────────────────────────────── */

function DataTable({ table, theme }) {
  const { title, headers, rows } = table;

  if (!rows || rows.length === 0) return null;

  const tableRadius = theme.cardStyle.borderRadius === '2px' ? 2 : 8;

  return (
    <div style={{
      ...getCardStyle(theme),
      overflow: 'hidden',
      marginBottom: 14,
    }}>
      <div style={{
        padding: '14px 20px',
        borderBottom: `1px solid ${theme.colors.border}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <h4 style={{ fontSize: 14, fontWeight: 700, color: theme.colors.text }}>
          {title}
        </h4>
        <span style={{ fontSize: 11, color: theme.colors.textMuted }}>
          {rows.length} registros
        </span>
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr>
              {headers.map((h, i) => (
                <th key={i} style={{
                  padding: '10px 16px',
                  textAlign: 'left',
                  background: `${theme.colors.textMuted}10`,
                  color: theme.colors.textMuted,
                  fontWeight: 600,
                  fontSize: 11,
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  borderBottom: `1px solid ${theme.colors.border}`,
                  whiteSpace: 'nowrap',
                }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, ri) => (
              <tr key={ri} style={{
                borderBottom: `1px solid ${theme.colors.border}`,
                background: ri % 2 === 0 ? 'transparent' : `${theme.colors.textMuted}05`,
              }}>
                {row.map((cell, ci) => (
                  <td key={ci} style={{
                    padding: '10px 16px',
                    color: theme.colors.text,
                    whiteSpace: 'nowrap',
                  }}>
                    {cell}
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
