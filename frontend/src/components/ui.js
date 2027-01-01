import React from 'react';
import { formatNumber, statusMeta } from '../lib/sim';

export function Panel({ title, icon: Icon, action, children, className = '', accent }) {
  return (
    <section
      className={`panel ${className}`}
      style={accent ? { '--panel-accent': accent } : undefined}
    >
      {(title || action) && (
        <header className="panel-header">
          <h3 className="panel-title">
            {Icon && <Icon size={16} aria-hidden="true" />}
            {title}
          </h3>
          {action}
        </header>
      )}
      <div className="panel-body">{children}</div>
    </section>
  );
}

export function Stat({ label, value, hint, icon: Icon, tone, size = 'md' }) {
  return (
    <div className={`stat stat-${size}`} style={tone ? { '--tone': tone } : undefined}>
      <span className="stat-label">
        {Icon && <Icon size={14} aria-hidden="true" />}
        {label}
      </span>
      <strong className="stat-value">
        {typeof value === 'number' ? formatNumber(value, 2) : value}
      </strong>
      {hint && <span className="stat-hint">{hint}</span>}
    </div>
  );
}

export function Meter({ value, max = 100, tone = 'var(--cyan)', label, showValue = true }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className="meter">
      {label && (
        <div className="meter-head">
          <span>{label}</span>
          {showValue && <strong>{formatNumber(value, 1)}</strong>}
        </div>
      )}
      <div
        className="meter-track"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={Number(value) || 0}
        aria-label={label}
      >
        <div className="meter-fill" style={{ width: `${pct}%`, background: tone }} />
      </div>
    </div>
  );
}

export function StatusBadge({ status }) {
  const meta = statusMeta(status);
  return (
    <span className="status-badge" style={{ '--tone': meta.color }}>
      <span className="status-dot" aria-hidden="true" />
      {status || 'Unknown'}
    </span>
  );
}

export function Row({ label, value, tone }) {
  return (
    <div className="row">
      <span>{label}</span>
      <strong style={tone ? { color: tone } : undefined}>
        {typeof value === 'number' ? formatNumber(value, 2) : value}
      </strong>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children }) {
  return (
    <div className="empty-state">
      {Icon && <Icon size={22} aria-hidden="true" />}
      <strong>{title}</strong>
      {children && <p>{children}</p>}
    </div>
  );
}

export const chartTheme = {
  grid: 'rgba(148, 163, 184, 0.08)',
  axis: '#5b6b86',
  tick: { fill: '#7b8aa5', fontSize: 11 },
  tooltip: {
    contentStyle: {
      background: 'rgba(8, 13, 24, 0.96)',
      border: '1px solid rgba(34, 211, 238, 0.35)',
      borderRadius: 8,
      color: '#e2e8f0',
      fontSize: 12,
      boxShadow: '0 8px 30px rgba(0,0,0,0.5)'
    },
    labelStyle: { color: '#94a3b8', marginBottom: 4 },
    itemStyle: { padding: 0 },
    cursor: { stroke: 'rgba(34, 211, 238, 0.35)', strokeWidth: 1 }
  }
};
