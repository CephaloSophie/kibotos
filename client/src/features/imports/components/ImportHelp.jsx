import { ArrowRight, FileJson, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../../shared/ui/Button.jsx';
import { SERIES_TEMPLATE } from '../domain/seriesTemplate.js';
import { Doc } from './Doc.jsx';

function downloadTemplate() {
  const blob = new Blob([JSON.stringify(SERIES_TEMPLATE, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'modele-serie.json';
  a.click();
  URL.revokeObjectURL(url);
}

/** Le format attendu, clé par clé, et le modèle à télécharger. */
export function ImportHelp() {
  return (
    <aside className="space-y-4">
      <div className="surface rounded-2xl p-5">
        <h3 className="flex items-center gap-2 font-display text-[1.02rem] font-semibold">
          <Info className="size-4 text-aqua" /> Format attendu
        </h3>

        <p className="mt-2 text-[0.82rem] text-muted">
          Deux clés : <code className="text-accent">series</code> et{' '}
          <code className="text-accent">cards</code>.
        </p>

        <ul className="mt-3 space-y-2 text-[0.8rem]">
          <Doc label="series.setNumber" required>
            Identifiant court de la série, repris dans les références (« 51/<b>103</b> ») et
            comme nom du dossier d'images.
          </Doc>
          <Doc label="series.name" required>Nom affiché.</Doc>
          <Doc label="series.language">FR par défaut. Deux séries peuvent partager un numéro si la langue diffère.</Doc>
          <Doc label="cards[].name" required>Nom de la carte.</Doc>
          <Doc label="cards[].index / number">
            Position dans la série. Déduite de <code>number</code> si absente.
          </Doc>
          <Doc label="cards[].priceEur">Valeur unitaire en euros.</Doc>
          <Doc label="cards[].imageBase64">Visuel embarqué (<code>data:image/…;base64,…</code>).</Doc>
          <Doc label="cards[].imageFile">Nom du fichier à prendre dans le ZIP.</Doc>
        </ul>

        <p className="mt-3 text-[0.78rem] text-faint">
          Sans <code>imageFile</code>, les visuels du ZIP sont aussi reconnus par leur
          numéro : <code>001.webp</code>, <code>1.jpg</code>…
        </p>

        <div className="mt-4 flex flex-col gap-2">
          <Button variant="secondary" size="sm" onClick={downloadTemplate}>
            <FileJson className="size-4" /> Télécharger le modèle
          </Button>
          <Button as={Link} to="/series" variant="ghost" size="sm">
            Voir mes séries <ArrowRight className="size-3.5" />
          </Button>
        </div>
      </div>

      <div className="surface rounded-2xl p-5">
        <h3 className="font-display text-[1.02rem] font-semibold">Exporter comme modèle</h3>
        <p className="mt-2 text-[0.82rem] text-muted">
          Depuis une série, le bouton d'export produit un JSON au même format — avec ou sans
          visuels en base64. C'est le gabarit le plus sûr pour en créer une nouvelle. Pour
          emporter aussi vos cartes et vos réglages, exportez plutôt le classeur.
        </p>
      </div>
    </aside>
  );
}
