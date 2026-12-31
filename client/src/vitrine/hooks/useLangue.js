import { useEffect, useState } from 'react';
import { TEXTES } from '../textes/index.js';
import { langueInitiale } from '../textes/langueInitiale.js';

/** La langue de la vitrine : celle du document, son titre, sa description. */
export function useLangue() {
  const [langue, setLangue] = useState(langueInitiale);
  const t = TEXTES[langue];

  useEffect(() => {
    document.documentElement.lang = langue;
    document.title = t.titreDoc;
    document.querySelector('meta[name="description"]')?.setAttribute('content', t.description);
    try { window.localStorage.setItem('kb.vitrine.langue', langue); } catch { /* stockage refusé */ }
  }, [langue, t]);

  return { langue, setLangue, t };
}
