import { useState } from 'react';
import { BadgeCheck, Columns2, Eye, EyeOff, Grid2x2, Search, Square } from 'lucide-react';
import { Button } from '../../../shared/ui/Button.jsx';
import { Input } from '../../../shared/ui/Input.jsx';
import { Select } from '../../../shared/ui/Select.jsx';
import { BINDER_FORMATS } from '../domain/binderLayout.js';
import { SettingsField } from './SettingsField.jsx';
import { Toggle } from './Toggle.jsx';

/**
 * Les réglages du classeur, les mêmes en ligne sur grand écran et dans une feuille
 * en dessous. `onBinder` change l'objet (gardé sur le compte), `onChange` la façon
 * de le regarder ici.
 */
export function BinderSettings({ layout, onChange, onBinder, canDouble, page, pages, search, onSearch, onGo, onFind }) {
  const [pageDraft, setPageDraft] = useState('');

  const submitFind = (e) => {
    e.preventDefault();
    const value = search.trim();
    if (value) onFind(value);
  };

  const submitPage = (e) => {
    e.preventDefault();
    const n = Number.parseInt(pageDraft, 10);
    if (!Number.isFinite(n)) return;
    onGo(Math.min(pages ?? 1, Math.max(1, n)));
    setPageDraft('');
  };

  return (
    <>
      {/* Pleine largeur sur téléphone : le libellé complet (« 3 × 3 — 9 cartes — le
          classique ») ne tient pas dans une demi-ligne et se faisait tronquer. */}
      <SettingsField as="label" label="Format des pochettes" className="block min-w-0 flex-1 basis-full sm:flex-none sm:basis-auto">
        <Select
          className="w-full sm:w-auto sm:min-w-44"
          value={`${layout.rows}x${layout.cols}`}
          onChange={(e) => {
            const [rows, cols] = e.target.value.split('x').map(Number);
            onBinder({ rows, cols });
          }}
        >
          {!BINDER_FORMATS.some((f) => f.rows === layout.rows && f.cols === layout.cols) && (
            <option value={`${layout.rows}x${layout.cols}`}>{layout.rows} × {layout.cols} — {layout.rows * layout.cols} cartes</option>
          )}
          {BINDER_FORMATS.map((f) => (
            <option key={f.label} value={`${f.rows}x${f.cols}`}>{f.label} — {f.hint}</option>
          ))}
        </Select>
      </SettingsField>

      {canDouble && (
        <SettingsField label="Affichage" toggles className="min-w-0 flex-1 basis-[47%] sm:flex-none sm:basis-auto">
          <Toggle active={layout.spread === 1} onClick={() => onChange({ spread: 1 })} icon={Square}>
            <span className="sm:hidden">1 page</span>
            <span className="hidden sm:inline">Une page</span>
          </Toggle>
          <Toggle active={layout.spread === 2} onClick={() => onChange({ spread: 2 })} icon={Columns2}>
            <span className="sm:hidden">2 pages</span>
            <span className="hidden sm:inline">Double page</span>
          </Toggle>
        </SettingsField>
      )}

      {/* « Opaque / Transparent » déborde en demi-ligne sur téléphone : ligne entière. */}
      <SettingsField label="Pochettes vides" toggles>
        <Toggle
          active={!layout.transparent}
          onClick={() => onBinder({ transparent: false })}
          icon={EyeOff}
          title="La carte manquante apparaît en noir, à sa place"
        >
          Opaque
        </Toggle>
        <Toggle
          active={layout.transparent}
          onClick={() => onBinder({ transparent: true })}
          icon={Eye}
          title="On voit au travers : la carte possédée qui occupe la même pochette, pages précédentes"
        >
          Transparent
        </Toggle>
      </SettingsField>

      {/* En transparent, les pochettes vides se fondent dans les cartes vues
          au travers : ce repère redessine la grille du classeur. */}
      {layout.transparent && (
        <SettingsField label="Repères" toggles>
          <Toggle
            active={!!layout.showEmpty}
            onClick={() => onChange({ showEmpty: !layout.showEmpty })}
            icon={Grid2x2}
            title="Assombrir les pochettes vides et numéroter leur place dans la page"
          >
            Marquer les places vides
          </Toggle>
        </SettingsField>
      )}

      <SettingsField label="Pages" toggles>
        <Toggle
          active={!!layout.markComplete}
          onClick={() => onChange({ markComplete: !layout.markComplete })}
          icon={BadgeCheck}
          title="Afficher une marque sur chaque page dont toutes les pochettes sont garnies"
        >
          Marquer les pages complètes
        </Toggle>
      </SettingsField>

      <SettingsField as="form" label="Aller à la page d'une carte" onSubmit={submitFind} className="min-w-0 flex-1 basis-56">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-3)]" />
          <Input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="N° ou nom — ex. 51, 051/103, Dracolosse"
            className="pl-9"
          />
        </div>
      </SettingsField>

      <SettingsField as="form" label="Page exacte" onSubmit={submitPage} className="">
        <div className="flex items-center gap-1.5">
          <Input
            value={pageDraft}
            onChange={(e) => setPageDraft(e.target.value)}
            inputMode="numeric"
            placeholder={String(page)}
            className="w-20 text-center"
            aria-label="Numéro de page"
          />
          <Button type="submit" variant="secondary">Aller</Button>
        </div>
      </SettingsField>
    </>
  );
}
