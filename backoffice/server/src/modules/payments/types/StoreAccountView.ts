import type { StoreAccountDocument } from './StoreAccountDocument.js';

/** Ce que l'interface voit : si une clé est là, et de quoi la reconnaître. Jamais la clé. */
export type StoreAccountView = Omit<StoreAccountDocument, 'sealedKey'> & { readonly hasKey: boolean };
