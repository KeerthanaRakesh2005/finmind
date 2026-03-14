import React from 'react';
import { ChevronRight, RotateCcw } from 'lucide-react';
import { useFinmind } from '../context/FinmindContext';
import type { WatcherCase } from '../lib/agents';

const PATTERN_LABELS: Record<string, string> = {
  drift:        'Category Drift',
  anomaly:      'Single Anomaly',
  subscription: 'Subscription Leak',
  trajectory:   'Savings Trajectory',
  income:       'Income Irregularity',
};

const ACCENT: Record<string, { color: string; dim: string; border: string }> = {
  drift:        { color: 'var(--challenger)',    dim: 'var(--challenger-dim)',    border: 'var(--challenger-border)' },
  anomaly:      { color: 'var(--defender)',      dim: 'var(--defender-dim)',      border: 'var(--defender-border)' },
  subscription: { color: '#F5A623',             dim: 'rgba(245,166,35,0.12)',    border: 'rgba(245,166,35,0.3)' },
  trajectory:   { color: 'var(--challenger)',    dim: 'var(--challenger-dim)',    border: 'var(--challenger-border)' },
  income:       { color: 'var(--defender)',      dim: 'var(--defender-dim)',      border: 'var(--defender-border)' },
};

const CaseCard: React.FC<{ c: WatcherCase; onClick: () => void; index: number }> = ({ c, onClick, index }) => {
  const acc = ACCENT[c.pattern_type] ?? ACCENT.anomaly;
  return (
    <div
      className="case-card"
      style={{
        '--card-accent': acc.color,
        '--card-dim': acc.dim,
        '--card-border': acc.border,
        animationDelay: `${index * 0.1}s`,
      } as React.CSSProperties}
      onClick={onClick}
    >
      <div className="case-card-top">
        <div>
          <span className="case-type-badge">{PATTERN_LABELS[c.pattern_type] ?? c.pattern_type}</span>
          <div style={{ marginTop: '0.6rem', fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            {c.headline}
          </div>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div className="case-impact">₹{Math.round(c.estimated_impact).toLocaleString('en-IN')}</div>
          <div className="case-impact-label">est. impact</div>
        </div>
      </div>

      <div className="case-description">{c.context_window} · {c.data_points.length} data points</div>

      <div className="severity-bar">
        <div className="severity-pips">
          {[1,2,3,4,5].map(i => (
            <div key={i} className={`severity-pip${i <= c.severity ? ' active' : ''}`} />
          ))}
        </div>
        <span className="severity-label">severity {c.severity}/5</span>
      </div>

      <div className="case-cta">Open investigation <ChevronRight size={14} /></div>
    </div>
  );
};

export const Screen2Dashboard: React.FC = () => {
  const { state, dispatch } = useFinmind();

  return (
    <div className="screen">
      <div className="s2-container">
        <div className="s2-header">
          <div>
            <h2 className="s2-title">Open Investigations</h2>
            <p className="s2-subtitle">
              {state.transactions.length} transactions analysed · {state.cases.length} pattern{state.cases.length !== 1 ? 's' : ''} detected
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span className="s2-badge">
              {new Date().toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
            </span>
            <button
              onClick={() => dispatch({ type: 'RESET' })}
              style={{ background: 'none', border: '1px solid var(--border-mid)', borderRadius: 'var(--radius-sm)', padding: '0.35rem 0.6rem', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem' }}
            >
              <RotateCcw size={12} /> New
            </button>
          </div>
        </div>

        {state.cases.length === 0 ? (
          <div className="empty-state">
            Nothing unusual detected this period
          </div>
        ) : (
          <div className="case-list">
            {state.cases.map((c, i) => (
              <CaseCard
                key={c.case_id}
                c={c}
                index={i}
                onClick={() => dispatch({ type: 'OPEN_CASE', case: c })}
              />
            ))}
          </div>
        )}

        <p style={{ marginTop: '2rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--mono)', textAlign: 'center' }}>
          Cases ranked by severity × estimated impact
        </p>
      </div>
    </div>
  );
};
