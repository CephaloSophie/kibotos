import { Boxes, ClipboardCheck, Download, Layers, LayoutDashboard, ListChecks, Sparkles } from 'lucide-react';

/*
 * Navigation, rangée par groupes, les mêmes partout — barre latérale comme
 * téléphone : ce qu'on possède, et le catalogue avec les outils.
 *
 * Doublons et favoris sont des filtres de « Mes cartes » ; on cède une carte
 * depuis sa fiche, et l'historique s'ouvre depuis « Mes cartes » et « Mon
 * compte ». Leurs pages restent, rattachées à « Mes cartes » (`also`) : elles
 * n'encombrent plus la navigation principale (2.2.0).
 */
export const NAV_GROUPS = [
  {
    title: 'Ma collection',
    items: [
      { to: '/', label: 'Tableau de bord', short: 'Accueil', icon: LayoutDashboard, hint: 'Vos chiffres d\'un coup d\'œil' },
      { to: '/mes-series', label: 'Mes séries', short: 'Séries', icon: Layers, hint: 'Celles que vous faites' },
      {
        to: '/collection', label: 'Mes cartes', short: 'Cartes', icon: Sparkles, hint: 'Doublons, favoris, échanges',
        also: ['/doublons', '/favoris', '/historique', '/echanges', '/carnet'],
      },
      { to: '/inventaire', label: 'Inventaire', short: 'Inventaire', icon: ClipboardCheck, hint: 'Confronter aux vraies cartes' },
    ],
  },
  {
    title: 'Catalogue et outils',
    items: [
      { to: '/series', label: 'Catalogue des séries', short: 'Catalogue', icon: Boxes, hint: 'Toutes les séries existantes' },
      { to: '/import', label: 'Importer / sauvegarder', short: 'Import', icon: Download, hint: 'Fichiers et sauvegardes' },
      { to: '/fonctionnalites', label: 'Fonctionnalités', short: 'Aide', icon: ListChecks, hint: 'Tout ce que fait l\'application' },
    ],
  },
];

const NAV = NAV_GROUPS.flatMap((g) => g.items);

const byPath = (path) => NAV.find((n) => n.to === path);

/*
 * Onglets (téléphone) : quatre onglets autour du bouton d'ajout — deux de
 * chaque côté — et le reste dans la feuille « Plus ».
 */
export const MOBILE_TABS = ['/', '/mes-series', '/collection', '/series'].map(byPath);

export const MOBILE_REST = NAV_GROUPS
  .map((g) => ({ ...g, items: g.items.filter((n) => !MOBILE_TABS.includes(n)) }))
  .filter((g) => g.items.length);

/** Une série ouverte se range sous « Mes séries », où mène son retour ; « Catalogue » garde sa seule page. */
export const rubriqueDe = (pathname) => (/^\/series\/./.test(pathname) ? '/mes-series' : pathname);

export const sous = (pathname, to) => pathname === to || pathname.startsWith(`${to}/`);
