import React from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import {
  BarChart3, TrendingUp, TrendingDown, Minus,
  FileText, Download, Info, AlertTriangle, Check,
  Clock, Eye, Star, Zap
} from 'lucide-react';

const COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899', '#f97316', '#6366f1', '#14b8a6'];

export default function PanelDashboard({ panels, document }) {
  const { title, subtitle, summary, kpis = [], charts = [], tables = [], insights = [], metadata = {} } = panels;

  return (
    <div>
      {/* Document Header */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(59,130,246,0.08), rgba(139,92,246,0.08))',
        border: '1px solid #334155',
        borderRadius: 16,
        padding: '24px 28px',
        marginBottom: 24,
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <FileText size={16} color="#3b82f6" />
              <span style={{ fontSize: 12, color: '#64748b', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '1px' }}>
                Documento analisado
              </span>
            </div>
            <h2 style={{ fontSize: 26, fontWeight: 800, color: '#f1f5f9', marginBottom: 4, letterSpacing: '-0.5px' }}>
              {title}
            </h2>
            {subtitle && (
              <p style={{ fontSize: 15, color: '#94a3b8', marginBottom: 4 }}>{subtitle}</p>
            )}
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 12, color: '#64748b' }}>Processado em</div>
            <div style={{ fontSize: 13, color: '#cbd5e1', fontWeight: 500 }}>{document?.processedAt}</div>
          </div>
        </div>
      </div>

      {/* Summary */}
      <div style={{
        background: 'rgba(30, 41, 59, 0.6)',
        border: '1px solid #334155',
        borderRadius: 14,
        padding: '20px 24px',
        marginBottom: 24,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <Info size={16} color="#3b82f6" />
          <span style={{ fontSize: 13, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Resumo Executivo
          </span>
        </div>
        <p style={{ fontSize: 15, color: '#cbd5e1', lineHeight: 1.7 }}>{summary}</p>
      </div>

      {/* KPIs */}
      {kpis.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: '#e2e8f0', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingUp size={18} color="#3b82f6" />
            Indicadores-Chave
          </h3>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
            gap: 14,
          }}>
            {kpis.map((kpi, i) => {
              const color = COLORS[i % COLORS.length];
              const trendColor = kpi.trend === 'up' ? '#10b981' : kpi.trend === 'down' ? '#ef4444' : '#64748b';
              return (
                <div key={i} style={{
                  background: 'rgba(30, 41, 59, 0.6)',
                  border: `1px solid ${color}22`,
                  borderRadius: 14,
                  padding: '18px 20px',
                  position: 'relative',
                  overflow: 'hidden',
                }}>
                  <div style={{
                    position: 'absolute',
                    top: 0, left: 0, right: 0,
                    height: 3,
                    background: `linear-gradient(90deg, ${color}, ${color}00)`,
                  }} />
                  <div style={{ fontSize: 12, color: '#64748b', marginBottom: 6, fontWeight: 500 }}>
                    {kpi.label}
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#f1f5f9', letterSpacing: '-1px' }}>
                    {kpi.value}{kpi.unit ? (
                      <span style={{ fontSize: 16, color: '#94a3b8', fontWeight: 500 }}>{kpi.unit}</span>
                    ) : ''}
                  </div>
                  {kpi.trend && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 8 }}>
                      {kpi.trend === 'up' ? <TrendingUp size={14} color={trendColor} /> :
                       kpi.trend === 'down' ? <TrendingDown size={14} color={trendColor} /> :
                       <Minus size={14} color={trendColor} />}
                      <span style={{ fontSize: 11, color: trendColor, fontWeight: 500 }}>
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

      {/* Charts */}
      {charts.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: '#e2e8f0', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <BarChart3 size={18} color="#8b5cf6" />
            Gráficos Analíticos
          </h3>
          <div style={{
            display: 'grid',
            gridTemplateColumns: charts.length === 1 ? '1fr' : 'repeat(auto-fit, minmax(400px, 1fr))',
            gap: 16,
          }}>
            {charts.map((chart, i) => (
              <ChartCard key={i} chart={chart} color={COLORS[i % COLORS.length]} />
            ))}
          </div>
        </div>
      )}

      {/* Insights */}
      {insights.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: '#e2e8f0', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Zap size={18} color="#f59e0b" />
            Insights & Conclusões
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {insights.map((insight, i) => (
              <div key={i} style={{
                display: 'flex',
                gap: 12,
                padding: '14px 18px',
                background: 'rgba(30, 41, 59, 0.5)',
                border: '1px solid #334155',
                borderRadius: 12,
                alignItems: 'flex-start',
              }}>
                <div style={{
                  minWidth: 24,
                  height: 24,
                  borderRadius: 6,
                  background: 'rgba(245, 158, 11, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <Check size={14} color="#f59e0b" />
                </div>
                <p style={{ fontSize: 14, color: '#cbd5e1', lineHeight: 1.6 }}>{insight}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tables */}
      {tables.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: '#e2e8f0', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileText size={18} color="#06b6d4" />
            Dados Detalhados
          </h3>
          {tables.map((table, i) => (
            <DataTable key={i} table={table} />
          ))}
        </div>
      )}

      {/* Metadata */}
      {Object.keys(metadata).length > 0 && (
        <div style={{
          background: 'rgba(30, 41, 59, 0.4)',
          border: '1px solid #334155',
          borderRadius: 12,
          padding: '16px 20px',
          marginTop: 8,
        }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 10 }}>
            Metadados do Documento
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
            {Object.entries(metadata).map(([key, value]) => (
              key !== 'source' && (
                <div key={key} style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: 11, color: '#475569', textTransform: 'capitalize' }}>{key.replace(/_/g, ' ')}</span>
                  <span style={{ fontSize: 13, color: '#94a3b8', fontWeight: 500 }}>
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

/* ─── Chart Card Component ─────────────────────────────────────────────── */

function ChartCard({ chart, color }) {
  const { type, title, data, x_label, y_label } = chart;

  const chartType = {
    bar: 'Bar',
    line: 'Line',
    area: 'Area',
    pie: 'Pie',
    donut: 'Pie',
  }[type] || 'Bar';

  const isPie = type === 'pie' || type === 'donut';

  const customTooltipStyle = {
    background: '#1e293b',
    border: '1px solid #334155',
    borderRadius: 8,
    color: '#e2e8f0',
    fontSize: 12,
  };

  return (
    <div style={{
      background: 'rgba(30, 41, 59, 0.6)',
      border: '1px solid #334155',
      borderRadius: 14,
      padding: 20,
      minHeight: 300,
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 16,
      }}>
        <h4 style={{ fontSize: 14, fontWeight: 700, color: '#e2e8f0' }}>{title}</h4>
        <span style={{
          fontSize: 10,
          fontWeight: 600,
          padding: '3px 8px',
          borderRadius: 4,
          background: `${color}22`,
          color,
          textTransform: 'uppercase',
        }}>
          {chartType}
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
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip contentStyle={customTooltipStyle} formatter={(v) => v.toLocaleString('pt-BR')} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
          </PieChart>
        </ResponsiveContainer>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          {type === 'bar' ? (
            <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} label={{ value: y_label, angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 11 }} />
              <Tooltip contentStyle={customTooltipStyle} formatter={(v) => v.toLocaleString('pt-BR')} />
              <Bar dataKey="value" fill={color} radius={[4, 4, 0, 0]} />
            </BarChart>
          ) : type === 'line' ? (
            <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} label={{ value: y_label, angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 11 }} />
              <Tooltip contentStyle={customTooltipStyle} formatter={(v) => v.toLocaleString('pt-BR')} />
              <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2.5} dot={{ fill: color, strokeWidth: 2 }} activeDot={{ r: 6 }} />
            </LineChart>
          ) : type === 'area' ? (
            <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} label={{ value: y_label, angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 11 }} />
              <Tooltip contentStyle={customTooltipStyle} formatter={(v) => v.toLocaleString('pt-BR')} />
              <Area type="monotone" dataKey="value" stroke={color} fill={`${color}33`} strokeWidth={2.5} />
            </AreaChart>
          ) : null}
        </ResponsiveContainer>
      )}
    </div>
  );
}

/* ─── Data Table Component ─────────────────────────────────────────────── */

function DataTable({ table }) {
  const { title, headers, rows } = table;

  if (!rows || rows.length === 0) return null;

  return (
    <div style={{
      background: 'rgba(30, 41, 59, 0.5)',
      border: '1px solid #334155',
      borderRadius: 14,
      overflow: 'hidden',
      marginBottom: 14,
    }}>
      <div style={{
        padding: '14px 20px',
        borderBottom: '1px solid #334155',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <h4 style={{ fontSize: 14, fontWeight: 700, color: '#e2e8f0' }}>{title}</h4>
        <span style={{ fontSize: 11, color: '#64748b' }}>{rows.length} registros</span>
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr>
              {headers.map((h, i) => (
                <th key={i} style={{
                  padding: '10px 16px',
                  textAlign: 'left',
                  background: 'rgba(51, 65, 85, 0.5)',
                  color: '#94a3b8',
                  fontWeight: 600,
                  fontSize: 11,
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  borderBottom: '1px solid #334155',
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
                borderBottom: '1px solid rgba(51, 65, 85, 0.3)',
                background: ri % 2 === 0 ? 'transparent' : 'rgba(30, 41, 59, 0.3)',
              }}>
                {row.map((cell, ci) => (
                  <td key={ci} style={{
                    padding: '10px 16px',
                    color: '#cbd5e1',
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
