/*
 * Les frontières de docs/architecture.md, « Les couches, et ce qui les garde » :
 * une dépendance ne va que dans un sens. `npm run architecture` lit chaque
 * import et échoue si l'un remonte le courant.
 */
const KIBOTOS = '^server/src/';
const WEB = '^client/src/';
const OFFICE_SERVER = '^backoffice/server/src/';
const OFFICE_FRONT = '^backoffice/front/src/';
const MOBILE = '^mobile/app/src/';

const forbid = (name, comment, from, to) => ({ name, comment, severity: 'error', from: { path: from }, to: { path: to } });

module.exports = {
  forbidden: [
    /* Une règle métier */
    forbid(
      'domaine-pur',
      'Une règle de domain/ se lit et se teste sans base, sans réseau et sans cas d\'usage. Du socle, elle ne prend que des valeurs : nombres, textes, réglages, identifiants, erreur métier.',
      `${KIBOTOS}modules/.+/domain/`,
      [
        `${KIBOTOS}modules/.+/(services|middlewares)/`, '\\.routes\\.js$', `${KIBOTOS}(app|bootstrap)/`,
        `${KIBOTOS}core/(cache|http|database)/(?!HttpError\\.js$|objectId\\.js$)`,
        // mongodb est permis : un ObjectId est une valeur, et sans connexion il ne mène à aucune base.
        '^(node:)?(fs|http|https|net|child_process)(/|$)', 'node_modules/(express|multer)/',
      ],
    ),
    forbid(
      'regles-web-pures',
      'Une règle de domain/ côté web ne connaît ni React, ni une requête, ni un composant.',
      `${WEB}features/[^/]+/domain/`,
      ['\\.jsx$', `${WEB}features/[^/]+/(components|pages|hooks)/`, '(Api|Queries|Mutations)\\.js$', `${WEB}shared/(ui|charts|hooks|query|api)/`, 'node_modules/(react|react-dom|react-router-dom|@tanstack)/'],
    ),

    /* Un cas d'usage */
    forbid('services-sans-express', 'Un cas d\'usage reçoit des données et en rend : il ne sait pas qu\'une requête HTTP l\'appelle.', `${KIBOTOS}modules/.+/services/`, 'node_modules/express/'),
    forbid('services-sans-routes', 'Un cas d\'usage ne sait pas qui l\'appelle.', `${KIBOTOS}modules/.+/services/`, ['\\.routes\\.js$', `${KIBOTOS}app/`]),

    /* Ce qui est commun */
    forbid('socle-sans-metier', 'Le socle ne connaît aucun module.', [`${KIBOTOS}core/`, `${OFFICE_SERVER}core/`], [`${KIBOTOS}(modules|app|bootstrap)/`, `${OFFICE_SERVER}modules/`]),
    forbid('partage-sans-metier', 'Les briques partagées ne connaissent aucune fonctionnalité.', [`${WEB}shared/`, `${OFFICE_FRONT}app/shared/`], [`${WEB}(features|app|vitrine)/`, `${OFFICE_FRONT}app/modules/`]),

    /* Ce qui doit pouvoir s'arrêter sans rien casser */
    forbid('joueurs-sans-back-office', 'Aucun module des joueurs ne dépend de celui du back-office.', `${KIBOTOS}modules/(?!backoffice/)`, `${KIBOTOS}modules/backoffice/`),
    forbid('kibotos-sans-back-office', 'Retirer le back-office ne change rien à Kibôtos.', ['^server/', '^client/'], '^backoffice/'),
    forbid('deux-applications', 'Le back-office ne parle à Kibôtos que par son canal de service.', '^backoffice/', ['^server/', '^client/']),
    {
      ...forbid('back-office-front-et-serveur', 'L\'interface et le serveur du back-office ne partagent aucun code.', '^backoffice/(server|front)/', '^backoffice/(server|front)/'),
      to: { path: '^backoffice/(server|front)/', pathNot: '^backoffice/$1/' },
    },

    /* Trois morceaux du web qui se chargent séparément */
    forbid(
      'vitrine-a-part',
      'La vitrine se charge sans l\'application : du web, elle ne prend que ce qui est partagé, des règles pures et le numéro de version.',
      `${WEB}vitrine/`,
      [`${WEB}features/[^/]+/(?!domain/)`, `${WEB}app/(?!version\\.js$)`, `${WEB}templates/`],
    ),
    forbid('application-sans-vitrine', 'L\'application se charge sans la vitrine.', `${WEB}(features|app|shared|templates)/`, `${WEB}vitrine/`),
    forbid('modeles-sans-ecrans', 'Un modèle d\'affichage ne connaît aucun écran.', `${WEB}templates/`, `${WEB}(features|app)/`),

    /* L'application mobile */
    forbid(
      'mobile-regles-seulement',
      'Du serveur et du web, le téléphone ne prend que des règles pures : elles ne s\'écrivent qu\'une fois, le reste passe par l\'API.',
      MOBILE,
      [`${KIBOTOS}(?!modules/.+/domain/)`, `${WEB}(?!features/[^/]+/domain/|shared/format/)`, '^backoffice/', 'node_modules/'],
    ),
    forbid('mobile-noyau-sans-theme', 'Le noyau et ses parties servent les sept thèmes : ils n\'en connaissent aucun.', `${MOBILE}(noyau|parties)/`, `${MOBILE}themes/`),
    forbid('mobile-theme-sans-noyau', 'Un thème parle au noyau par window.KB et window.KIBOTOS, chargés avant lui : l\'importer en embarquerait une seconde copie.', `${MOBILE}themes/`, `${MOBILE}(noyau|parties)/`),
    {
      ...forbid('mobile-un-theme-a-la-fois', 'Un thème ne prend rien à un autre.', `${MOBILE}themes/`, `${MOBILE}themes/`),
      from: { path: `${MOBILE}themes/([^/]+)/` },
      to: { path: `${MOBILE}themes/`, pathNot: `${MOBILE}themes/$1/` },
    },

    /* Hygiène */
    { name: 'sans-cycle', comment: 'Deux fichiers qui s\'importent l\'un l\'autre n\'en font qu\'un, ou il en faut un troisième.', severity: 'error', from: {}, to: { circular: true } },
    { name: 'import-introuvable', comment: 'Un import doit mener à un fichier ou à un paquet installé.', severity: 'error', from: {}, to: { couldNotResolve: true } },
    { name: 'hors-dependances', comment: 'Un paquet importé est déclaré dans le package.json de son application.', severity: 'error', from: {}, to: { dependencyTypes: ['npm-no-pkg', 'npm-unknown'] } },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '(^|/)(dist|\\.angular)/' },
    combinedDependencies: true,
    tsPreCompilationDeps: true,
    enhancedResolveOptions: { exportsFields: ['exports'], conditionNames: ['import', 'node', 'default', 'types'], mainFields: ['module', 'main', 'types'] },
  },
};
