import { randomBytes } from 'node:crypto';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import mongoose from 'mongoose';
import { Backoffice } from '../../src/Backoffice.js';
import { readConfig } from '../../src/core/config/AppConfig.js';
import { Database } from '../../src/core/database/Database.js';
import { StaffRole } from '../../src/core/access/StaffRole.js';
import { ApiClient } from './ApiClient.js';
import type { KibotosUnderTest } from './KibotosUnderTest.js';

export const PASSWORD = 'mot-de-passe-solide';
const DB = `kibotos_backoffice_autotest_${process.ppid}`;

/** Le back-office et un vrai Kibôtos, chacun sur sa base jetable. */
export async function startStack(over: { serviceUrl?: string } = {}) {
  // Chemin en variable : ce fichier n'a pas de types, TypeScript ne doit pas le suivre.
  const helpers = '../../../../server/test/helpers.js';
  const { startServer } = await import(helpers) as { startServer: () => Promise<KibotosUnderTest> };
  const kibotos = await startServer();

  const config = readConfig({
    BACKOFFICE_MONGO_URL: process.env['MONGO_URL'] ?? 'mongodb://127.0.0.1:27019',
    BACKOFFICE_MONGO_DB: DB,
    BACKOFFICE_MASTER_KEY: randomBytes(32).toString('base64'),
    BACKOFFICE_LOGIN_MAX: '5',
    // Les tests d'API n'ont pas d'interface ; le parcours de bout en bout donne la sienne.
    BACKOFFICE_FRONT_DIST: process.env['BACKOFFICE_FRONT_DIST'] ?? '/inexistant',
    KIBOTOS_SERVICE_URL: over.serviceUrl ?? kibotos.serviceBase,
    KIBOTOS_SERVICE_KEY: process.env['KIBOTOS_SERVICE_KEY'],
  });
  const database = new Database(config.mongoUrl, config.mongoDb);
  const backoffice = new Backoffice(config, database);
  await database.connect();
  await Promise.all(Object.values(mongoose.models).map((m) => m.deleteMany({})));

  const server = await new Promise<Server>((resolve) => {
    const s = backoffice.http().listen(0, '127.0.0.1', () => resolve(s));
  });
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  return {
    kibotos,
    backoffice,
    base,
    client: () => new ApiClient(base),
    async member(username: string, role: StaffRole = StaffRole.SuperAdmin) {
      const staff = await backoffice.staff.service.create({ username, password: PASSWORD, role }, null);
      return { staff, api: await new ApiClient(base).login(username, PASSWORD) };
    },
    async stop() {
      await new Promise((resolve) => server.close(resolve));
      await mongoose.connection.db?.dropDatabase();
      await database.close();
      await kibotos.stop();
    },
  };
}

export type Stack = Awaited<ReturnType<typeof startStack>>;
