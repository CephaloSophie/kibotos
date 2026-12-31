import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { cx } from './cx.js';

const ToastCtx = createContext(() => {});

export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const idRef = useRef(0);

  const push = useCallback((message, tone = 'info', ms = 3600) => {
    const id = ++idRef.current;
    setItems((list) => [...list, { id, message, tone }]);
    setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), ms);
  }, []);

  const value = useMemo(() => Object.assign(push, {
    success: (m) => push(m, 'success'),
    error: (m) => push(m, 'error', 5200),
    info: (m) => push(m, 'info'),
  }), [push]);

  const tones = {
    success: 'border-mint-500/40 bg-mint-500/12 text-mint',
    error: 'border-rose-500/40 bg-rose-500/12 text-rose',
    info: 'border-[var(--line-strong)] bg-[var(--surface-2)] text-[var(--text-1)]',
  };

  return (
    <ToastCtx.Provider value={value}>
      {children}
      {/* Position verticale : le modèle la règle (au-dessus des onglets s'il y en a). */}
      <div className="tpl-toasts inset-x-0 flex flex-col items-center gap-2 px-4 sm:right-6 sm:left-auto sm:items-end">
        {items.map((t) => (
          <div
            key={t.id}
            className={cx(
              'glass pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-2xl border px-4 py-3',
              'text-[0.85rem] font-medium shadow-lift anim-pop',
              tones[t.tone],
            )}
          >
            {t.tone === 'success' && <Check className="size-4 shrink-0" />}
            <span className="min-w-0">{t.message}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
