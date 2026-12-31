/**
 * Une part du contenu publié. Chaque module y inscrit la sienne ;
 * `publication` n'en connaît aucun, ce qui évite un cycle entre eux.
 */
export interface PublicationSection {
  readonly key: string;
  /** Échoue par une `AppError` si le contenu dépend de Kibôtos, et qu'il ne répond pas. */
  build(): Promise<unknown>;
  /** L'équipe y a-t-elle déjà enregistré quelque chose ? */
  started(): Promise<boolean>;
}
