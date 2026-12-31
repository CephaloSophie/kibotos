import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './environment.js';

/** Version de Kibôtos : le package.json racine, seule source (npm run version:set). */
export const VERSION = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
