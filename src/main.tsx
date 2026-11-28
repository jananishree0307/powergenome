import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initSession } from './utils/sessionManager.js';

// Run session initialization strictly once before the first render of any page
const initialSessionInfo = initSession();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App initialArchivedToast={initialSessionInfo.archived} />
  </StrictMode>
);
