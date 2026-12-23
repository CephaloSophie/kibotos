import { useState } from 'react';
import { Spinner } from '../../../shared/ui/Spinner.jsx';
import { useInventorySessions } from '../inventoryQueries.js';
import { SessionLauncher } from './SessionLauncher.jsx';
import { SessionSheet } from './SessionSheet.jsx';

export function InventorySession() {
  const [openId, setOpenId] = useState(null);
  const { data: sessions, isLoading } = useInventorySessions({ limit: 20 });
  const current = sessions?.data?.find((s) => s.status === 'open');

  if (isLoading) return <Spinner className="mx-auto my-10" />;
  if (openId) return <SessionSheet id={openId} onClose={() => setOpenId(null)} />;
  if (current) return <SessionSheet id={current._id} onClose={() => setOpenId(null)} />;

  return <SessionLauncher sessions={sessions?.data ?? []} onOpen={setOpenId} />;
}
