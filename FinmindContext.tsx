import React, { createContext, useContext, useReducer } from 'react';
import type { Transaction } from '../lib/demoData';
import type { WatcherCase, VerdictJSON, RevisionResult } from '../lib/agents';

export type AppScreen = 'input' | 'analyzing' | 'dashboard' | 'debate' | 'verdict';

interface AppState {
  screen: AppScreen;
  transactions: Transaction[];
  cases: WatcherCase[];
  activeCase: WatcherCase | null;
  verdict: VerdictJSON | null;
  revisions: RevisionResult[];
}

type Action =
  | { type: 'START_ANALYZE'; transactions: Transaction[] }
  | { type: 'SHOW_DASHBOARD'; cases: WatcherCase[] }
  | { type: 'OPEN_CASE'; case: WatcherCase }
  | { type: 'SHOW_VERDICT'; verdict: VerdictJSON }
  | { type: 'ADD_REVISION'; revision: RevisionResult }
  | { type: 'BACK_TO_DASHBOARD' }
  | { type: 'RESET' };

const init: AppState = {
  screen: 'input',
  transactions: [],
  cases: [],
  activeCase: null,
  verdict: null,
  revisions: [],
};

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'START_ANALYZE':
      return { ...state, screen: 'analyzing', transactions: action.transactions };
    case 'SHOW_DASHBOARD':
      return { ...state, screen: 'dashboard', cases: action.cases };
    case 'OPEN_CASE':
      return { ...state, screen: 'debate', activeCase: action.case, verdict: null, revisions: [] };
    case 'SHOW_VERDICT':
      return { ...state, screen: 'verdict', verdict: action.verdict };
    case 'ADD_REVISION':
      return { ...state, revisions: [...state.revisions, action.revision] };
    case 'BACK_TO_DASHBOARD':
      return { ...state, screen: 'dashboard', activeCase: null, verdict: null, revisions: [] };
    case 'RESET':
      return init;
    default:
      return state;
  }
}

const Ctx = createContext<{ state: AppState; dispatch: React.Dispatch<Action> } | null>(null);

export const FinmindProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, init);
  return <Ctx.Provider value={{ state, dispatch }}>{children}</Ctx.Provider>;
};

export const useFinmind = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useFinmind must be used inside FinmindProvider');
  return ctx;
};
