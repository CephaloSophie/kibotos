import { AppError } from '../../../core/errors/AppError.js';
import { SYSTEM_ACTOR, type KibotosClient } from '../../kibotos/services/KibotosClient.js';
import type { Actor } from '../../../core/access/Actor.js';
import { PublicationStatus } from '../enums/PublicationStatus.js';
import type { PublicationRepository } from '../repositories/PublicationRepository.js';
import type { PublicationDocument } from '../types/PublicationDocument.js';
import type { PublicationSection } from '../types/PublicationSection.js';
import type { PublicationView } from '../types/PublicationView.js';
import { fingerprint } from './fingerprint.js';

const HISTORY = 20;

/**
 * Porte les réglages de l'économie jusqu'à Kibôtos.
 *
 * Chaque enregistrement produit une révision complète et numérotée. Elle part
 * tout de suite ; si Kibôtos ne répond pas, elle reste en attente et la tâche
 * de fond la renvoie. Enregistrer ne dépend donc jamais de Kibôtos.
 */
export class PublicationService {
  private readonly sections: PublicationSection[] = [];
  private queue: Promise<unknown> = Promise.resolve();
  /** Vrai une fois l'état de Kibôtos comparé au nôtre, tout enregistrement assemblé. */
  private caughtUp = false;

  constructor(private readonly publications: PublicationRepository, private readonly kibotos: KibotosClient) {}

  register(section: PublicationSection): void {
    this.sections.push(section);
  }

  /** Après un enregistrement : assemble, numérote, envoie. */
  publish(by: Actor): Promise<PublicationView> {
    return this.serialize(async () => {
      await this.assemble(by.username);
      await this.sendPending();
      return this.view();
    });
  }

  /** Tâche de fond : renvoie ce qui attend, et finit un rattrapage que Kibôtos absent a empêché. */
  retry(): Promise<void> {
    return this.serialize(async () => {
      if (!this.caughtUp) await this.catchUp();
      await this.sendPending();
    });
  }

  /**
   * Au démarrage : rattrape un arrêt entre un enregistrement et sa
   * publication, ou une base de Kibôtos restaurée d'une copie plus ancienne.
   */
  reconcile(): Promise<void> {
    return this.serialize(async () => {
      await this.catchUp();
      await this.sendPending();
    });
  }

  async view(): Promise<PublicationView> {
    const history = await this.publications.history(HISTORY);
    const last = history[0];
    return {
      revision: last?.revision ?? 0,
      status: last?.status ?? null,
      lastError: last?.lastError ?? null,
      sentAt: last?.sentAt ?? null,
      history: history.map(({ _id, ...line }) => ({ ...line, _id: String(_id) })),
    };
  }

  private async catchUp(): Promise<void> {
    const started = await Promise.all(this.sections.map((s) => s.started()));
    if (!started.some(Boolean)) { this.caughtUp = true; return; }
    if (!(await this.assemble('back-office'))) return;
    const state = await this.kibotos.economyState().catch(() => null);
    if (!state) return;
    this.caughtUp = true;
    const current = await this.publications.latest();
    if (current?.status === PublicationStatus.Sent && state.hash !== current.hash) {
      await this.publications.create(await this.next(current.payload, current.hash, 'back-office'));
    }
  }

  /** Faux si une part manque encore : rien n'est publié à sa place, la tâche de fond recommencera. */
  private async assemble(by: string): Promise<boolean> {
    const last = await this.publications.latest();
    const parts: [string, unknown][] = [];
    for (const section of this.sections) {
      try {
        parts.push([section.key, await section.build()]);
      } catch (err) {
        if (!(err instanceof AppError)) throw err;
        const known = last?.payload[section.key];
        if (known === undefined) { this.caughtUp = false; return false; }
        parts.push([section.key, known]);
      }
    }
    // Un aller-retour JSON donne ce que Kibôtos lira : dates en texte, champs indéfinis absents.
    const payload = JSON.parse(JSON.stringify(Object.fromEntries(parts))) as Record<string, unknown>;
    const hash = fingerprint(payload);
    if (last?.hash !== hash || last.status === PublicationStatus.Rejected) await this.publications.create(await this.next(payload, hash, by));
    return true;
  }

  /** Numéro suivant : au-dessus du nôtre **et** de celui de Kibôtos, dont la base a pu garder plus haut. */
  private async next(payload: Record<string, unknown>, hash: string, by: string): Promise<Omit<PublicationDocument, '_id'>> {
    const [last, state] = await Promise.all([this.publications.latest(), this.kibotos.economyState().catch(() => null)]);
    return {
      revision: Math.max(last?.revision ?? 0, state?.revision ?? 0) + 1,
      hash, payload, status: PublicationStatus.Pending, attempts: 0, lastError: null, createdBy: by, createdAt: new Date(), sentAt: null,
    };
  }

  private async sendPending(renumbered = false): Promise<void> {
    const pending = await this.publications.latestPending();
    if (!pending) return;
    try {
      await this.kibotos.send('PUT', '/economy/publication', SYSTEM_ACTOR, { revision: pending.revision, hash: pending.hash, payload: pending.payload });
      await this.publications.mark(pending._id, { status: PublicationStatus.Sent, sentAt: new Date(), lastError: null });
    } catch (err) {
      const error = err instanceof AppError ? err : new AppError(500, 'Envoi impossible');
      if (error.code === 'revision-depassee' && !renumbered) {
        await this.publications.create(await this.next(pending.payload, pending.hash, pending.createdBy));
        await this.sendPending(true);
        return;
      }
      const refused = error.status === 400;
      await this.publications.mark(pending._id, { status: refused ? PublicationStatus.Rejected : PublicationStatus.Pending, lastError: error.message });
    }
  }

  /** Une à la fois : deux enregistrements simultanés prendraient le même numéro. */
  private serialize<T>(task: () => Promise<T>): Promise<T> {
    const run = this.queue.then(task);
    this.queue = run.catch(() => undefined);
    return run;
  }
}
