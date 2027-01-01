import { useState } from 'react';
import { Button } from '../../../shared/ui/Button.jsx';
import { Input } from '../../../shared/ui/Input.jsx';
import { Modal } from '../../../shared/ui/Modal.jsx';
import { Stepper } from '../../../shared/ui/Stepper.jsx';
import { Choices } from './physical/Choices.jsx';
import { PageColors } from './physical/PageColors.jsx';
import { PocketGrid } from './physical/PocketGrid.jsx';
import { SheetCount } from './physical/SheetCount.jsx';

const ORDERS = [
  { value: null, label: 'Par rangées', hint: 'De gauche à droite, puis la rangée du dessous' },
  { value: 'columns', label: 'Par colonnes', hint: 'De haut en bas, puis la colonne suivante' },
];
const SIDES = [
  { value: null, label: 'Recto et verso', hint: 'Deux cartes dos à dos dans chaque pochette' },
  { value: 1, label: 'Une seule face', hint: 'Seules les pages de droite sont garnies' },
];
const PRINTINGS = [
  { value: null, label: 'Une pochette par carte', hint: 'La reverse ne prend pas de place à elle' },
  { value: 'beside', label: 'À côté de la carte', hint: 'La normale, puis sa reverse' },
  { value: 'end', label: 'Après toutes les cartes', hint: 'Les reverses à la fin du classeur' },
];
const BINDINGS = [
  { value: null, label: 'Auto' }, { value: 'rings', label: 'Anneaux' }, { value: 'sewn', label: 'Pages cousues' },
];

/**
 * « Mon classeur » : tout ce qui fait qu'il ressemble à celui de l'étagère.
 * Chaque choix s'applique aussitôt, au web comme au téléphone.
 */
export function PhysicalBinder({ open, onClose, layout, level, hasPrintings, volumes, arrangement, onChange, onArrange }) {
  const [place, setPlace] = useState(null);
  const savePlace = () => {
    if (place !== null && place.trim() !== (layout.place ?? '')) onChange({ place: place.trim() || null });
    setPlace(null);
  };
  const moved = (arrangement?.moved ?? 0) + (arrangement?.blanks?.length ?? 0) + (arrangement?.breaks?.length ?? 0);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={level > 1 ? `Mon classeur ${level}` : 'Mon classeur'}
      subtitle="Réglez-le comme celui posé à côté de vous"
      size="md"
    >
      <div className="space-y-5">
        <Part title="Pochettes par page"><PocketGrid layout={layout} onChange={onChange} /></Part>
        <Part title="Feuilles"><SheetCount layout={layout} volumes={volumes} onChange={(sheets) => onChange({ sheets })} /></Part>
        <Part title="Couleur des pages"><PageColors value={layout.pageColor} onChange={(pageColor) => onChange({ pageColor })} /></Part>
        <Part title="Reliure"><Choices label="Reliure" options={BINDINGS} value={layout.binding} onChange={(binding) => onChange({ binding })} /></Part>
        <Part title="Comment vous rangez">
          <div className="space-y-2">
            <Choices label="Sens du rangement" options={ORDERS} value={layout.order} onChange={(order) => onChange({ order })} />
            <Choices label="Faces garnies" options={SIDES} value={layout.sides} onChange={(sides) => onChange({ sides })} />
          </div>
        </Part>
        {hasPrintings && level === 1 && (
          <Part title="Reverses et autres tirages">
            <Choices label="Place des tirages" options={PRINTINGS} value={layout.printings} onChange={(printings) => onChange({ printings })} />
          </Part>
        )}
        <Part title="Pochettes laissées vides au début">
          <div className="flex flex-wrap items-center gap-3">
            <Stepper label="Pochettes vides au début" value={arrangement?.lead ?? 0} max={36} onChange={(count) => onArrange({ action: 'lead', count })} />
            <Button variant="ghost" size="sm" onClick={() => onArrange({ action: 'lead', count: layout.rows * layout.cols })}>Une page de garde</Button>
          </div>
        </Part>
        <Part title="Où est-il rangé ?">
          <Input
            value={place ?? layout.place ?? ''}
            onChange={(e) => setPlace(e.target.value)}
            onBlur={savePlace}
            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
            maxLength={60}
            placeholder="ex. Salon, étagère 2"
            aria-label="Où est-il rangé ?"
          />
        </Part>
        {moved > 0 && (
          <Button variant="secondary" size="sm" onClick={() => onArrange({ action: 'reset' })}>
            Remettre dans l'ordre des numéros
          </Button>
        )}
      </div>
    </Modal>
  );
}

function Part({ title, children }) {
  return (
    <section>
      <h3 className="mb-2 text-[0.78rem] font-semibold text-[var(--text-2)]">{title}</h3>
      {children}
    </section>
  );
}
