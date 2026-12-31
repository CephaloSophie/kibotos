export enum PublicationStatus {
  /** À envoyer, ou à renvoyer. */
  Pending = 'pending',
  /** Reçue et appliquée par Kibôtos. */
  Sent = 'sent',
  /** Remplacée par une plus récente avant d'être partie. */
  Superseded = 'superseded',
  /** Refusée par Kibôtos : un réglage qu'il n'accepte pas. */
  Rejected = 'rejected',
}
