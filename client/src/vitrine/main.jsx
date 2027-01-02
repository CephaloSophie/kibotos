import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/commissioner/flar.css';
import './styles/index.css';
import { Vitrine } from './Vitrine.jsx';

createRoot(document.getElementById('vitrine')).render(
  <StrictMode>
    <Vitrine />
  </StrictMode>,
);
