import React, { useEffect, useState, useRef } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useFinmind } from '../context/FinmindContext';
import { getChallengerScript, getDefenderScript, getVerdict } from '../lib/agents';
import type { DebateOutput } from '../lib/agents';

const STREAM_SPEED = 18; // ms per char

function useTextStream(fullText: string, delay: number = 0, isPaused: boolean = false) {
  const [rendered, setRendered] = useState('');
  const [done, setDone] = useState(false);
  const index = useRef(0);

  useEffect(() => {
    setRendered('');
    setDone(false);
    index.current = 0;
  }, [fullText]);

  useEffect(() => {
    if (isPaused || done) return;

    let timeoutId: ReturnType<typeof setTimeout>;
    let interval: ReturnType<typeof setInterval>;

    const start = () => {
      interval = setInterval(() => {
        if (index.current >= fullText.length) {
          clearInterval(interval);
          setDone(true);
          return;
        }
        index.current++;
        setRendered(fullText.slice(0, index.current));
      }, STREAM_SPEED);
    };

    if (delay > 0 && index.current === 0) {
      timeoutId = setTimeout(() => { start(); }, delay);
    } else {
      start();
    }

    return () => {
      clearTimeout(timeoutId);
      clearInterval(interval);
    };
  }, [fullText, delay, isPaused, done]);

  return { rendered, done };
}

const DebatePanel: React.FC<{
  agent: 'challenger' | 'defender';
  script: DebateOutput;
  delay?: number;
  isPaused: boolean;
  onDone: () => void;
}> = ({ agent, script, delay = 0, isPaused, onDone }) => {
  const isChallenger = agent === 'challenger';
  const color = isChallenger ? 'var(--challenger)' : 'var(--defender)';
  const dim   = isChallenger ? 'var(--challenger-dim)' : 'var(--defender-dim)';
  const label = isChallenger ? 'CHALLENGER' : 'DEFENDER';

  const { rendered, done } = useTextStream(script.text, delay, isPaused);
  const [confidence, setConfidence] = useState(0);
  const [showQuestion, setShowQuestion] = useState(false);
  const doneRef = useRef(false);

  useEffect(() => {
    if (done && !doneRef.current) {
      doneRef.current = true;
      // Animate confidence
      let c = 0;
      const target = script.confidence;
      const step = target / 30;
      const interval = setInterval(() => {
        c += step;
        if (c >= target) { c = target; clearInterval(interval); }
        setConfidence(Math.round(c));
      }, 25);
      // Show question
      setTimeout(() => { setShowQuestion(true); onDone(); }, 600);
    }
  }, [done, script.confidence, onDone]);

  return (
    <div className={`debate-panel ${agent}`}>
      <div className="debate-agent-header">
        <div className="debate-agent-dot" style={{ background: color }} />
        <div className="debate-agent-name" style={{ color }}>{label}</div>
        <div className="debate-confidence" style={{ color }}>
          {confidence}<span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>/100</span>
        </div>
      </div>

      <div className="debate-text">
        {rendered}
        {!done && <span className="debate-text-cursor" style={{ color }} />}
      </div>

      {showQuestion && (
        <div
          className="debate-question"
          style={{ background: dim, border: `1px solid ${color}33`, color: 'var(--text-primary)' }}
        >
          <span style={{ color, fontFamily: 'var(--mono)', fontSize: '0.65rem', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
            Question
          </span>
          <div style={{ marginTop: '0.4rem' }}>{script.question}</div>
        </div>
      )}
    </div>
  );
};

export const Screen3Debate: React.FC = () => {
  const { state, dispatch } = useFinmind();
  const c = state.activeCase;
  const [challengerDone, setChallengerDone] = useState(false);
  const [defenderDone, setDefenderDone] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [deliberating, setDeliberating] = useState(false);
  const didJudge = useRef(false);

  const challenger = c ? getChallengerScript(c.case_id) : null;
  const defender   = c ? getDefenderScript(c.case_id)   : null;

  useEffect(() => {
    if (isPaused || (challengerDone && defenderDone)) return;
    const interval = setInterval(() => setElapsed(e => e + 100), 100);
    return () => clearInterval(interval);
  }, [isPaused, challengerDone, defenderDone]);

  const totalChars = (challenger?.text.length ?? 0) + (defender?.text.length ?? 0);
  const totalTime = (totalChars / 2) * STREAM_SPEED + 300;
  const progress = Math.min((elapsed / totalTime) * 100, 95);

  useEffect(() => {
    if (challengerDone && defenderDone && !didJudge.current) {
      didJudge.current = true;
      setElapsed(totalTime * 1.5); // Snap progress to 100%
      setDeliberating(true);
      setTimeout(() => {
        const verdict = getVerdict(c!.case_id);
        dispatch({ type: 'SHOW_VERDICT', verdict });
      }, 2400);
    }
  }, [challengerDone, defenderDone, c, dispatch]);

  if (!c || !challenger || !defender) return null;

  return (
    <div className="s3-container">
      {/* Header */}
      <div className="s3-header">
        <button className="s3-back" onClick={() => dispatch({ type: 'BACK_TO_DASHBOARD' })}>
          <ArrowLeft size={14} /> Back
        </button>
        <div className="s3-case-info">
          <div className="s3-case-label">{c.case_id} · {c.pattern_type}</div>
          <div className="s3-case-title">{c.headline}</div>
        </div>
        {!deliberating && (
          <button 
            onClick={() => setIsPaused(!isPaused)} 
            style={{ 
              background: isPaused ? 'var(--judge)' : 'var(--bg-card)', 
              color: isPaused ? '#0F0F1A' : 'var(--text-primary)',
              border: '1px solid var(--border-subtle)', 
              borderRadius: 'var(--radius-sm)', 
              padding: '0.4rem 0.8rem', 
              cursor: 'pointer', 
              fontSize: '0.8125rem', 
              fontWeight: isPaused ? 600 : 400,
              display: 'flex', 
              alignItems: 'center', 
              gap: '0.5rem',
              transition: 'all 0.2s'
            }}
          >
            {isPaused ? '▶ Resume Debate' : '⏸ Pause'}
          </button>
        )}
      </div>

      {/* Arena */}
      <div className="debate-arena" style={{ flex: 1 }}>
        <DebatePanel
          agent="challenger"
          script={challenger}
          delay={300}
          isPaused={isPaused}
          onDone={() => setChallengerDone(true)}
        />
        <DebatePanel
          agent="defender"
          script={defender}
          delay={300}
          isPaused={isPaused}
          onDone={() => setDefenderDone(true)}
        />
      </div>

      {/* Timeline */}
      <div className="timeline-bar">
        <span className="timeline-label" style={{ color: 'var(--challenger)' }}>Challenger</span>
        <div className="timeline-track">
          <div className="timeline-fill" style={{ width: `${progress}%` }} />
        </div>
        <span className="timeline-label" style={{ color: 'var(--defender)' }}>Defender</span>
      </div>

      {deliberating && (
        <div className="deliberating-banner">
          Judge is deliberating...
        </div>
      )}
    </div>
  );
};
