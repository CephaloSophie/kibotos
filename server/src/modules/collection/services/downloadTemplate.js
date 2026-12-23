import { Reply } from '../../../core/http/Reply.js';
import { collectionTemplate } from '../domain/collectionFormat.js';

/** Modèle de fichier, à remplir pour déclarer des cartes déjà possédées. */
export const downloadTemplate = () => new Reply(collectionTemplate(), {
  headers: { 'Content-Disposition': 'attachment; filename="modele-cartes-possedees.json"' },
});
