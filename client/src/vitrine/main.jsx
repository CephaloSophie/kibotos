import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/eb-garamond';
import '@fontsource-variable/eb-garamond/wght-italic.css';
import '@fontsource-variable/inter';
import './styles/index.css';
import { Vitrine } from './Vitrine.jsx';

createRoot(document.getElementById('vitrine')).render(
  <StrictMode>
    <Vitrine />
  </StrictMode>,
);
