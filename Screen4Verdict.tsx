import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useFinmind } from '../context/FinmindContext';
import { getRevision } from '../lib/agents';
import type { RevisionResult } from '../lib/agents';

const fmt = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

const SECTION_DELAYS = [100, 500, 1000, 1600, 2100, 2600];

export const Screen4Verdict: React.FC = () => {
  const { state, dispatch } = useFinmind();
  const verdict = state.verdict;
  const [visibleSections, setVisibleSections] = useState(0);
  const [response, setResponse] = useState('');
  const [revisions, setRevisions] = useState<RevisionResult[]>([]);
  const [sending, setSending] = useState(false);
  const [confidence, setConfidence] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!verdict) return;
    SECTION_DELAYS.forEach((delay, i) => {
      setTimeout(() => setVisibleSections(i + 1), delay);
    });
    // Animate confidence score
    setTimeout(() => {
      let c = 0;
      const target = verdict.confidence_score;
      const step = target / 40;
      const interval = setInterval(() => {
        c += step;
        if (c >= target) { c = target; clearInterval(interval); }
        setConfidence(Math.round(c));
      }, 25);
    }, 2600);
  }, [verdict]);

  const handleRespond = () => {
    if (!response.trim() || !verdict) return;
    setSending(true);
    setTimeout(() => {
      const rev = getRevision(response, verdict);
      setRevisions(prev => [...prev, rev]);
      setResponse('');
      setSending(false);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    }, 1200);
  };

  if (!verdict) return null;

  const diag = verdict.pattern_diagnosis;

  return (
    <div className="screen">
      <div className="s4-container">

        {/* Back */}
        <button className="btn-back" onClick={() => dispatch({ type: 'BACK_TO_DASHBOARD' })}>
          <ArrowLeft size={14} /> Back to investigations
        </button>

        {/* Judge Badge */}
        <div className="judge-badge">Judge · Verdict</div>

        {/* Section 1 — Situation */}
        {visibleSections >= 1 && (
          <div className="verdict-section" style={{ animationDelay: '0ms' }}>
            <div className="verdict-section-label">Situation</div>
            <div className="verdict-text">{verdict.situation_summary}</div>
          </div>
        )}

        {/* Section 2 — Pattern Diagnosis */}
        {visibleSections >= 2 && (
          <div className="verdict-section" style={{ animationDelay: '0ms' }}>
            <div className="verdict-section-label">Pattern Diagnosis</div>
            <div
              className={`diagnosis-chip ${diag.type}`}
              style={{ marginBottom: '0.75rem' }}
            >
              {diag.type === 'behavioral' ? '⚡' : '◌'} {diag.type.toUpperCase()}
            </div>
            <div className="verdict-text">
              I side with the{' '}
              <span style={{ color: diag.agrees_with === 'challenger' ? 'var(--challenger)' : 'var(--defender)', fontWeight: 600 }}>
                {diag.agrees_with}
              </span>
              {'. '}
              {diag.reason}
            </div>
          </div>
        )}

        {/* Section 3 — One Action */}
        {visibleSections >= 3 && (
          <div className="verdict-section" style={{ animationDelay: '0ms' }}>
            <div className="verdict-section-label">One Action</div>
            <div className="one-action-box">
              <div className="verdict-text">{verdict.one_action}</div>
            </div>
          </div>
        )}

        {/* Section 4 — Projections */}
        {visibleSections >= 4 && (
          <div className="verdict-section">
            <div className="verdict-section-label">90-Day Fork in the Road</div>
            <div className="projection-grid">
              <div className="projection-card changed">
                <div className="projection-card-label">If you do this</div>
                <div className="projection-balance">{fmt(verdict.projection_if_changed.balance)}</div>
                <div className="projection-savings">
                  Savings rate: {verdict.projection_if_changed.savings_rate}%
                </div>
                <div className="projection-narrative">{verdict.projection_if_changed.narrative}</div>
              </div>
              <div className="projection-card unchanged">
                <div className="projection-card-label">If you don't</div>
                <div className="projection-balance">{fmt(verdict.projection_if_unchanged.balance)}</div>
                <div className="projection-savings">
                  Savings rate: {verdict.projection_if_unchanged.savings_rate}%
                </div>
                <div className="projection-narrative">{verdict.projection_if_unchanged.narrative}</div>
              </div>
            </div>
          </div>
        )}

        {/* Section 5 — Confidence */}
        {visibleSections >= 5 && (
          <div className="verdict-section">
            <div className="verdict-section-label">Confidence</div>
            <div className="confidence-badge">
              <div className="confidence-score">{confidence}</div>
              <div className="confidence-note">{verdict.confidence_note}</div>
            </div>
          </div>
        )}

        {/* Revision History */}
        {revisions.map((rev, i) => (
          <div key={i} className="revision-card">
            <div className="revision-card-header">
              ◎ Revised Verdict
              <span className="revised-score" style={{ marginLeft: 'auto', fontSize: '1rem', color: 'var(--judge)' }}>
                {rev.new_confidence}/100
              </span>
            </div>
            {rev.new_diagnosis && (
              <div className={`diagnosis-chip ${rev.new_diagnosis}`} style={{ marginBottom: '0.75rem' }}>
                {rev.new_diagnosis === 'behavioral' ? '⚡' : '◌'} RECLASSIFIED: {rev.new_diagnosis.toUpperCase()}
              </div>
            )}
            <div className="verdict-text" style={{ marginBottom: '0.75rem', color: 'var(--judge)', fontStyle: 'italic' }}>
              "{rev.acknowledgment}"
            </div>
            <div className="verdict-text">{rev.revised_narrative}</div>
          </div>
        ))}

        {/* Respond Section */}
        {visibleSections >= 6 && (
          <div className="respond-section">
            <div className="verdict-divider" />
            <div className="respond-label">Respond to the Judge</div>
            <div className="respond-input-wrap">
              <textarea
                className="respond-textarea"
                placeholder={`Tell the Judge what they might be missing...\n\n"But this was my friend's birthday dinner — I had no choice."`}
                value={response}
                onChange={e => setResponse(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleRespond(); }}
              />
              <button className="respond-send" onClick={handleRespond} disabled={!response.trim() || sending}>
                {sending ? '...' : 'Send'}
              </button>
            </div>
            <div style={{ marginTop: '0.5rem', fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--mono)' }}>
              Try: "But this was my friend's birthday dinner — I had no choice."
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  );
};
