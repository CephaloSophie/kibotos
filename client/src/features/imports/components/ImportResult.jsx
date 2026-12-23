import { ArrowRight, CheckCircle2, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { count } from '../../../shared/format/numbers.js';
import { Badge } from '../../../shared/ui/Badge.jsx';
import { Button } from '../../../shared/ui/Button.jsx';
import { Metric } from './Metric.jsx';

/** Ce que l'import a écrit, et les cartes restées sans visuel. */
export function ImportResult({ result }) {
  return (
    <div className="surface space-y-3 rounded-2xl border-mint-500/35 p-5 anim-rise">
      <div className="flex items-center gap-2.5">
        <CheckCircle2 className="size-5 shrink-0 text-mint" />
        <h3 className="font-display text-lg font-semibold">
          {result.series.name} <span className="text-faint">({result.series.setNumber})</span>
        </h3>
        <Badge tone={result.created ? 'mint' : 'volt'}>
          {result.created ? 'série créée' : 'série mise à jour'}
        </Badge>
        <Badge tone="aqua"><Lock className="size-3" /> privée</Badge>
      </div>

      <dl className="grid grid-cols-2 gap-2 text-[0.82rem] sm:grid-cols-4">
        <Metric label="Cartes" value={count(result.cardsImported)} />
        <Metric label="Visuels écrits" value={count(result.imagesWritten)} />
        <Metric label="Depuis le ZIP" value={count(result.imagesFromZip)} />
        <Metric label="Depuis base64" value={count(result.imagesFromBase64)} />
      </dl>

      {result.imagesMissing?.length > 0 && (
        <p className="text-[0.78rem] text-muted">
          Sans visuel : {result.imagesMissing.slice(0, 10).join(', ')}
          {result.imagesMissing.length > 10 && ` … (+${result.imagesMissing.length - 10})`}
        </p>
      )}

      <Button as={Link} to={`/series/${result.seriesId}`} variant="primary" size="sm">
        Ouvrir la série <ArrowRight className="size-4" />
      </Button>
    </div>
  );
}
