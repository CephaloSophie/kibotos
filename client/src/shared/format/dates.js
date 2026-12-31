export const dateShort = (v) =>
  v ? new Date(v).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export const dateLong = (v) =>
  v ? new Date(v).toLocaleString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

export const dateInput = (v) => (v ? new Date(v).toISOString().slice(0, 10) : '');

/** Le jour, comme l'attend un champ de date. */
export const today = () => new Date().toISOString().slice(0, 10);
