import { col } from '../../../../core/database/collections.js';

export async function economySummary() {
  const [accounts, wallets, vip] = await Promise.all([
    col.users().estimatedDocumentCount(),
    col.wallets().estimatedDocumentCount(),
    col.wallets().countDocuments({ vipUntil: { $gt: new Date() } }),
  ]);
  return { accounts, wallets, vip };
}
