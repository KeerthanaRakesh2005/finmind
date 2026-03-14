import React from 'react';
import { FinmindProvider, useFinmind } from './context/FinmindContext';
import { Screen1Input } from './components/Screen1Input';
import { Screen2Dashboard } from './components/Screen2Dashboard';
import { Screen3Debate } from './components/Screen3Debate';
import { Screen4Verdict } from './components/Screen4Verdict';
import './index.css';

const AppInner: React.FC = () => {
  const { state } = useFinmind();
  switch (state.screen) {
    case 'input':
    case 'analyzing':
      return <Screen1Input />;
    case 'dashboard':
      return <Screen2Dashboard />;
    case 'debate':
      return <Screen3Debate />;
    case 'verdict':
      return <Screen4Verdict />;
    default:
      return <Screen1Input />;
  }
};

const App: React.FC = () => (
  <FinmindProvider>
    <AppInner />
  </FinmindProvider>
);

export default App;
