import { parseArgs } from 'node:util';
import { AppError } from '../core/errors/AppError.js';
import { validate } from '../core/http/validate.js';
import { SYSTEM_ACTOR } from '../modules/kibotos/services/KibotosClient.js';
import { createStaffSchema } from '../modules/staff/dtos/createStaffSchema.js';
import { StaffRole } from '../core/access/StaffRole.js';
import { withBackoffice } from './withBackoffice.js';

/**
 * Crée le premier super administrateur.
 *
 *   BACKOFFICE_ADMIN_PASSWORD='…' npm run setup:admin -- --username ameur
 *
 * Avec `--reset-password`, remplace le mot de passe d'un membre existant : le
 * recours quand plus personne ne peut se connecter.
 *
 * Si Kibôtos a un joueur du même identifiant, le membre prend le même `_id` :
 * les séries qu'il a préparées restent les siennes.
 */
const { values } = parseArgs({ options: { username: { type: 'string' }, name: { type: 'string' }, 'reset-password': { type: 'boolean' } } });

await withBackoffice(async ({ staff, kibotos }) => {
  const dto = validate(createStaffSchema, {
    username: values.username, displayName: values.name, password: process.env['BACKOFFICE_ADMIN_PASSWORD'], role: StaffRole.SuperAdmin,
  });
  if (values['reset-password']) {
    const member = (await staff.service.list()).find((m) => m.username === dto.username);
    if (!member) throw new AppError(404, `Aucun membre « ${dto.username} »`);
    await staff.service.setPassword(member._id, dto.password, SYSTEM_ACTOR);
    console.log(`✔ Mot de passe de ${member.username} remplacé, ses sessions sont fermées`);
    return;
  }
  const player = await kibotos.client.get<{ _id: string; displayName: string }>(`/players/by-username/${dto.username}`, SYSTEM_ACTOR)
    .catch((err: unknown) => {
      if (err instanceof AppError && err.status === 404) return null;
      throw err;
    });
  const created = await staff.service.create({ ...dto, displayName: dto.displayName || player?.displayName }, null, player?._id ?? null);
  console.log(`✔ ${created.displayName} (${created.username}) est super administrateur${player ? ', relié à son compte Kibôtos' : ''}`);
});
