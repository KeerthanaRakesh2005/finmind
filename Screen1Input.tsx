import React, { useState, useRef, useCallback } from 'react';
import { Upload, FileText, ChevronRight } from 'lucide-react';
import { useFinmind } from '../context/FinmindContext';
import { parseUniversalFile, parseTextInput, ACCEPT_ALL, SUPPORTED_FORMATS } from '../lib/TransactionParser';
import { runWatcher } from '../lib/agents';
import { DEMO_TRANSACTIONS, DEMO_CSV_TEXT } from '../lib/demoData';

const ANALYZE_STEPS = [
  'Ingesting transaction records...',
  'Running recurring transaction detector...',
  'Scanning for category drift (30-day window)...',
  'Checking income vs prior 3-month average...',
  'Flagging single transaction anomalies...',
  'Projecting 90-day savings trajectory...',
  'Identifying forgotten subscriptions...',
  'Ranking cases by severity × impact...',
];

export const Screen1Input: React.FC = () => {
  const { dispatch } = useFinmind();
  const [text, setText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeStep, setAnalyzeStep] = useState(0);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const runAnalysis = useCallback(async (file?: File, pastedText?: string) => {
    setError('');
    setLoading(true);
    let transactions;
    try {
      if (file) {
        transactions = await parseUniversalFile(file);
      } else if (pastedText?.trim()) {
        transactions = parseTextInput(pastedText);
      }
      if (!transactions || transactions.length === 0) {
        setError('Could not parse any transactions from that input. Try a CSV, XLSX, JSON, or paste data directly.');
        setLoading(false);
        return;
      }
    } catch (e) {
      setError('Failed to parse file. Please check the format and try again.');
      setLoading(false);
      return;
    }
    setLoading(false);
    dispatch({ type: 'START_ANALYZE', transactions });
    setAnalyzing(true);

    // Simulate Watcher analysis steps
    let step = 0;
    const interval = setInterval(() => {
      step++;
      setAnalyzeStep(step);
      if (step >= ANALYZE_STEPS.length - 1) {
        clearInterval(interval);
        setTimeout(() => {
          const cases = runWatcher(transactions!);
          dispatch({ type: 'SHOW_DASHBOARD', cases });
          setAnalyzing(false);
        }, 700);
      }
    }, 480);
  }, [dispatch]);

  const handleFile = (f: File) => {
    setSelectedFile(f);
    setText('');
    setError('');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const canAnalyze = (selectedFile || text.trim().length > 10) && !loading;

  const handleAnalyze = () => {
    if (selectedFile) runAnalysis(selectedFile);
    else if (text.trim()) runAnalysis(undefined, text);
  };

  const handleDemo = () => {
    setText(DEMO_CSV_TEXT);
    setSelectedFile(null);
    setTimeout(() => {
      dispatch({ type: 'START_ANALYZE', transactions: DEMO_TRANSACTIONS });
      setAnalyzing(true);
      let step = 0;
      const interval = setInterval(() => {
        step++;
        setAnalyzeStep(step);
        if (step >= ANALYZE_STEPS.length - 1) {
          clearInterval(interval);
          setTimeout(() => {
            const cases = runWatcher(DEMO_TRANSACTIONS);
            dispatch({ type: 'SHOW_DASHBOARD', cases });
            setAnalyzing(false);
          }, 700);
        }
      }, 480);
    }, 200);
  };

  if (analyzing) {
    return (
      <div className="analyzing-overlay">
        <div className="analyzing-pulse">
          <div className="analyzing-dot" />
          <div className="analyzing-dot" />
          <div className="analyzing-dot" />
        </div>
        <div className="analyzing-label">Watcher is analyzing</div>
        <div className="analyzing-stream">
          {ANALYZE_STEPS.slice(0, analyzeStep + 1).map((step, i) => (
            <div key={i} style={{
              opacity: i === analyzeStep ? 1 : 0.35,
              transition: 'opacity 0.3s',
              color: i === analyzeStep ? 'var(--judge)' : undefined
            }}>
              {i === analyzeStep ? '→ ' : '✓ '}{step}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="screen center-screen">
      <div className="s1-container">
        <div className="s1-logo">FinMind</div>
        <h1 className="s1-headline">Your finances deserve<br />a second opinion.</h1>
        <p className="s1-subline">Upload or paste your bank statement. The Watcher runs silently — no category selection, no forms.</p>

        {/* Drop Zone */}
        <div
          className={`drop-zone${dragOver ? ' drag-over' : ''}`}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => !selectedFile && fileRef.current?.click()}
        >
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPT_ALL}
            onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
            style={{ display: selectedFile ? 'none' : undefined }}
          />
          {selectedFile ? (
            <div className="selected-file" style={{ width: '100%' }}>
              <FileText size={16} />
              <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{selectedFile.name}</span>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>{(selectedFile.size / 1024).toFixed(0)} KB</span>
              <button
                onClick={e => { e.stopPropagation(); setSelectedFile(null); fileRef.current!.value = ''; }}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1rem', lineHeight: 1 }}
              >×</button>
            </div>
          ) : (
            <>
              <div className="drop-zone-icon"><Upload size={22} /></div>
              <div className="drop-zone-label">
                <strong>Drop any file here</strong> or click to browse
              </div>
              <div className="drop-zone-formats">{SUPPORTED_FORMATS}</div>
            </>
          )}
        </div>

        {/* Divider */}
        <div className="or-divider">or paste data directly</div>

        {/* Paste Area */}
        <textarea
          className="paste-area"
          placeholder={"Paste CSV, JSON, tab-separated, or raw transaction data here...\n\nDate,Description,Amount\n2026-01-01,SALARY CREDIT,85000\n2026-01-03,AMAZON SHOPPING,-3200"}
          value={text}
          onChange={e => { setText(e.target.value); setSelectedFile(null); setError(''); }}
          disabled={!!selectedFile}
        />

        {error && (
          <div style={{ marginTop: '0.75rem', color: 'var(--challenger)', fontSize: '0.8125rem', fontFamily: 'var(--mono)' }}>
            ⚠ {error}
          </div>
        )}

        <button className="btn-analyze" disabled={!canAnalyze} onClick={handleAnalyze}>
          {loading ? <span className="spinner" /> : <><ChevronRight size={16} /> Analyze Transactions</>}
        </button>

        <button className="btn-demo" onClick={handleDemo}>
          Run Hackathon Demo — pre-loaded statement
        </button>

        <p style={{ textAlign: 'center', marginTop: '1.25rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--mono)' }}>
          All processing is local — nothing leaves your browser
        </p>
      </div>
    </div>
  );
};
