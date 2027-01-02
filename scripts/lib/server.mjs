/** Le serveur de production, tel que les commandes le joignent par SSH (deploy/README.md). */
export const SERVER = {
  host: process.env.KIBOTOS_DEPLOY_HOTE || 'root@217.160.186.250',
  folder: process.env.KIBOTOS_DEPLOY_DOSSIER || '/opt/kibotos',
  domain: process.env.KIBOTOS_DEPLOY_DOMAINE || 'kibotos.cephalosophie.com',
};
