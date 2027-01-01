/** Nombres, euros, dates et texte sûr. */
export const fmtNb = new Intl.NumberFormat('fr-FR');
const fmtEur = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export function eur(n) { return fmtEur.format(n || 0) + ' €'; }
export function esc(s) {
  return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (m) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[m];
  });
}
export function aujourdhui() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
export function sansAccent(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }

const fmtJour = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export function quand(d) { try { return fmtJour.format(new Date(d)); } catch (e) { return ''; } }
