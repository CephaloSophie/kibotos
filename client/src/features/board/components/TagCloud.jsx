import { Tag as TagIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../../../shared/ui/Badge.jsx';
import { Title } from './Figure.jsx';

export function TagCloud({ tags }) {
  return (
    <section className="card p-4">
      <Title icon={TagIcon}>Étiquettes</Title>
      <div className="mt-3 flex flex-wrap gap-2">
        {tags.map((t) => (
          <Link key={t.tag} to={`/collection?tag=${encodeURIComponent(t.tag)}`}>
            <Badge tone="neutral" title={`${t.copies} exemplaires`}>
              {t.tag} <span className="tabular text-muted">{t.cards}</span>
            </Badge>
          </Link>
        ))}
      </div>
    </section>
  );
}
