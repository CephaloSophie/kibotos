/*
 * Les tests nomment leur base d'après le processus qui les lance. Deux captures
 * lancées du même terminal auraient alors la même, que la seconde viderait :
 * chacune prend son propre numéro. À importer avant server/test/helpers.js.
 */
Object.defineProperty(process, 'ppid', { get: () => process.pid });
