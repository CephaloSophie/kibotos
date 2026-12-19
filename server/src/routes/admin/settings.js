import express from 'express';
import { asyncRoute } from '../../lib.js';
import { audit } from '../../audit.js';
import {
  BINDER_QUOTA_DEFAULT, BINDER_QUOTA_MAX, defaultBinderQuota, parseBinderQuota, setDefaultBinderQuota,
} from '../../binder-quota.js';

/**
 * Réglages généraux des comptes, réservés au super administrateur : pour
 * l'instant, combien de classeurs un compte tient par défaut dans « Mes séries ».
 */
const router = express.Router();

router.get('/', asyncRoute(async (_req, res) => {
  res.json({ maxBinders: await defaultBinderQuota(), initial: BINDER_QUOTA_DEFAULT, limit: BINDER_QUOTA_MAX });
}));

router.patch('/', asyncRoute(async (req, res) => {
  const before = await defaultBinderQuota();
  if (req.body?.maxBinders !== undefined) {
    const value = parseBinderQuota(req.body.maxBinders);
    if (value !== before) {
      await setDefaultBinderQuota(value);
      await audit(req.user, 'settings.update', { type: 'settings', id: null, label: 'Comptes' }, {
        changes: [{ field: 'maxBinders', from: before, to: value }],
      });
    }
  }
  res.json({ maxBinders: await defaultBinderQuota(), initial: BINDER_QUOTA_DEFAULT, limit: BINDER_QUOTA_MAX });
}));

export default router;
