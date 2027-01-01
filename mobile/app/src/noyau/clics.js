/** Un menu de thème délègue au noyau par data-kb. */
import { aller } from './navigation.js';

/* Ce que les thèmes délèguent au noyau, par un attribut posé dans leur menu :
     data-kb="reglages" · "catalogue" · "serie:<id>" · "classeur:<id>:<n>" · "indispo:<nom>"
              · "couvertures" (Réglages, couvertures des classeurs) · "couverture:<id>:<n>" (un classeur)
              · "retour" (de la fiche d'une carte à la page d'où on l'a ouverte, KB.retourFiche())
              · "livre" (le grand classeur, deux pages, téléphone couché)
              · "verifier" (la caméra dit si l'on a la carte, sans rien ajouter)
              · "carnet" (le carnet d'échange : ce que je cherche, ce que j'échange)
              · "tous-les-classeurs" (le mur : tous d'un coup, par emplacement)
              · "reglages-classeur" (format, pochettes vides, accueil) · "choisir-classeur" (accueil)
              · "ceder:<index>" (échanger, donner, vendre, perdue) · "historique" (lots et mouvements)
              · "boutique" (diamants, VIP, scans, classeurs)
              · "objectifs" (set principal, master set… et ce qui manque) · "tirages:<index>" (reverse, tampon…)
              · "tirage-lot:<index>" (le tirage d'une ligne du lot en cours)
              · "favori:<cle>" (le cœur d'un classeur de la bibliothèque).
   Intercepté avant les gestionnaires du thème, qui n'ont rien à en savoir. */
document.addEventListener('click', function (e) {
  const cible = e.target.closest && e.target.closest('[data-kb]');
  if (!cible) return;
  e.preventDefault();
  e.stopPropagation();
  // Dans un rayon, un livre de côté vient d'abord au centre ; un clic de clavier ou de lecteur d'écran ouvre.
  const livre = cible.closest('[data-kb-livre]');
  if (livre && livre.kbRayon && e.detail && !livre.kbRayon.estCentre(livre)) { livre.kbRayon.aller(livre); return; }
  aller(cible.getAttribute('data-kb'), cible);
}, true);
