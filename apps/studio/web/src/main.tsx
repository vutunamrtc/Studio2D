import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.js';
import { HeadlessStageRunner } from './HeadlessStageRunner.js';
import './index.css';

const isHeadless = typeof window !== 'undefined' && window.location.search.includes('headless=1');

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {isHeadless ? <HeadlessStageRunner /> : <App />}
  </React.StrictMode>,
);
