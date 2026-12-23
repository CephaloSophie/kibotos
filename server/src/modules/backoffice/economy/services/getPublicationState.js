import { defaultBinderQuota } from '../../../binders/services/binderQuota.js';
import { publicationState } from '../../../economy/services/publication.js';

export async function getPublicationState() {
  // `defaultFreeBinders` : la limite réglée avant le back-office, pour qu'il reparte d'elle.
  return { ...publicationState(), defaultFreeBinders: await defaultBinderQuota() };
}
