import { Spinner } from '../../../shared/ui/Spinner.jsx';
import { cx } from '../../../shared/ui/cx.js';
import { useBoard } from '../boardQueries.js';
import { AcquisitionTrend } from './AcquisitionTrend.jsx';
import { BoardFigures } from './BoardFigures.jsx';
import { FavoriteLists } from './FavoriteLists.jsx';
import { Headline } from './Headline.jsx';
import { LevelSpread } from './LevelSpread.jsx';
import { Masterpieces } from './Masterpieces.jsx';
import { QuantitySpread } from './QuantitySpread.jsx';
import { RaritySpread } from './RaritySpread.jsx';
import { TagCloud } from './TagCloud.jsx';
import { TrackedSeriesProgress } from './TrackedSeriesProgress.jsx';

/**
 * Tableau de bord d'un périmètre : toute la collection, une série, une liste
 * de favoris.
 *
 * Le même composant sert les trois, pour que les mêmes mesures soient dites de
 * la même façon partout. Deux mesures de doublons y figurent côte à côte, et
 * c'est voulu : « cartes en double » compte les cartes concernées, « en trop »
 * compte les exemplaires au-delà du premier — une carte détenue 3 fois en
 * donne 2, ce sont ceux dont on peut se séparer.
 */
export function Board({ scope = {}, onOpenCard, className, showHeadline = true, showFigures = true }) {
  const { data, isLoading } = useBoard(scope);

  if (isLoading && !data) return <Spinner className="mx-auto my-12" />;
  if (!data) return null;

  const { counts, value, highlights, distribution, timeline, favorites, series, levels, tags } = data;
  const hasCatalog = counts.missing !== null && counts.missing !== undefined;

  return (
    <div className={cx('space-y-5', className)}>
      {showHeadline ? <Headline data={data} hasCatalog={hasCatalog} /> : null}

      {/* Deux colonnes dès le téléphone : quatre chiffres empilés pleine largeur
          repoussaient tout le reste du tableau de bord sous la ligne de flottaison.
          Sur la page d'une série, l'en-tête dit déjà ces totaux : on ne les redit pas. */}
      <BoardFigures counts={counts} value={value} hasCatalog={hasCatalog} hidden={!showFigures} />

      <section className="grid gap-4 lg:grid-cols-5">
        <Masterpieces highlights={highlights} onOpenCard={onOpenCard} />
        <QuantitySpread quantities={distribution.quantities ?? []} />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <RaritySpread rarities={distribution.rarities ?? []} />
        <AcquisitionTrend timeline={timeline} />
      </section>

      {levels?.length > 1 ? <LevelSpread levels={levels} total={counts.catalog} /> : null}
      {favorites?.length ? <FavoriteLists favorites={favorites} /> : null}
      {tags?.length ? <TagCloud tags={tags} /> : null}
      {series?.length ? <TrackedSeriesProgress series={series} /> : null}
    </div>
  );
}
