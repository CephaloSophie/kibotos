/** Le viseur : ses éléments, son habillage, ses signaux. */
import { KB, RETOUR_MS } from './reglages.js';
import { etat } from './etat.js';
import { ETATS, ICONES } from './icones.js';
import { STYLE } from './style.js';

export function construire(natif) {
  const hote = document.createElement('div');
  hote.className = 'kb-lecteur-hote';
  const ombre = hote.attachShadow({ mode: 'open' });
  ombre.innerHTML = '<style>' + STYLE + '</style>' +
    '<div class="viseur' + (natif ? ' natif' : '') + '" data-etat="prepare" role="dialog" aria-modal="true" aria-label="Lecture des cartes par la caméra">' +
      '<div class="scene">' + (natif ? '' : '<video playsinline muted autoplay disablepictureinpicture></video>') + '</div>' +
      '<div class="cadre" aria-hidden="true"><i class="coin hg"></i><i class="coin hd"></i><i class="coin bg"></i><i class="coin bd"></i>' +
        '<i class="balayage"></i><i class="sortie"></i><span class="jauge"><i></i></span></div>' +
      '<p class="pastille" role="status" aria-live="polite"></p>' +
      '<div class="haut">' +
        '<button type="button" class="rond fermer" aria-label="Fermer la caméra">' + ICONES.fermer + '</button>' +
        '<div class="modes" role="radiogroup" aria-label="Que faire des cartes lues"><button type="button" role="radio" data-mode="ajouter">Ajouter</button><button type="button" role="radio" data-mode="verifier">Vérifier</button></div>' +
        '<span class="scans" hidden></span>' +
        '<button type="button" class="rond lampe" aria-label="Lampe" aria-pressed="false" hidden>' + ICONES.lampe + '</button>' +
      '</div><p class="serie" style="margin:0"></p>' +
      '<div class="plateau">' +
        '<div class="vignettes" aria-label="Cartes prises à la caméra"><span class="vide">Aucune carte prise</span></div>' +
        '<div class="lot"><span class="compte"></span>' +
          '<button type="button" class="valider valider-lot" disabled>' + ICONES.valider + 'Valider</button></div>' +
      '</div>' +
      '<div class="rideau" hidden><div class="decor" aria-hidden="true"></div></div><p class="dit" role="status" aria-live="assertive"></p>' +
      '<div class="confirmation" hidden>' +
        '<div class="grande"><img alt=""><b></b></div>' +
        '<p class="legende"><strong></strong><span></span><em hidden></em></p>' +
        '<div class="tirages" role="radiogroup" aria-label="Tirage" hidden></div>' +
        '<div class="actions">' +
          '<button type="button" class="non">' + ICONES.annuler + '<span>Annuler</span></button>' +
          '<button type="button" class="oui">' + ICONES.valider + '<span>Confirmer</span></button>' +
        '</div>' +
      '</div>' +
      '<div class="centre prepa"><span class="roue" aria-hidden="true"></span><p>Préparation du lecteur…</p></div>' +
      '<div class="centre refus" hidden><p class="refus-txt"></p>' +
        '<button type="button" class="valider reessayer">Réessayer</button>' +
        '<button type="button" class="second clavier">' + ICONES.clavier + 'Revenir au clavier</button></div>' +
      '<div class="centre pause" hidden><p>Caméra en pause, pour la batterie.</p>' +
        '<button type="button" class="valider reprendre">Reprendre</button></div>' +
    '</div>';
  const $ = function (s) { return ombre.querySelector(s); };
  return {
    hote: hote, ombre: ombre, viseur: $('.viseur'), scene: $('.scene'), video: $('video'), cadre: $('.cadre'), pastille: $('.pastille'),
    modes: $('.modes'), clavier: $('.clavier'), serie: $('.serie'), scans: $('.scans'), lampe: $('.lampe'), vignettes: $('.vignettes'), compte: $('.compte'), validerLot: $('.valider-lot'),
    rideau: $('.rideau'), decor: $('.decor'), dit: $('.dit'),
    confirmation: $('.confirmation'), grande: $('.grande'), legende: $('.legende'), tirages: $('.tirages'),
    prepa: $('.prepa'), refus: $('.refus'), refusTxt: $('.refus-txt'), pause: $('.pause'), $: $
  };
}

/* Les couleurs, la police et les rayons du thème : il les pose sur son champ de saisie. */
const VARIABLES = ['--lecteur-accent', '--lecteur-fond', '--lecteur-encre', '--lecteur-rayon', '--lecteur-police', '--lecteur-graisse', '--lecteur-bouton', '--lecteur-bouton-encre'];
export function habiller(hote, champ) {
  const cs = champ ? getComputedStyle(champ) : null;
  VARIABLES.forEach(function (v) {
    const val = cs && cs.getPropertyValue(v).trim();
    if (val) hote.style.setProperty(v, val);
  });
}

/* Dans l'APK, la caméra est sous la page : la page se fait transparente, le temps du viseur. */
export function styleDocument() {
  if (document.getElementById('kb-lecteur-style')) return;
  const st = document.createElement('style');
  st.id = 'kb-lecteur-style';
  st.textContent = 'html.kb-scan-natif,html.kb-scan-natif body{background:transparent!important;background-image:none!important}' +
    'html.kb-scan-natif body>*:not(.kb-lecteur-hote){visibility:hidden!important}' +
    'html.kb-scan-natif::before,html.kb-scan-natif::after,html.kb-scan-natif body::before,html.kb-scan-natif body::after{display:none!important}' +
    'html.kb-scan{overflow:hidden!important}';
  document.head.appendChild(st);
}

/** L'état du viseur : la couleur du cadre, son geste, la pastille. */
export function poser(nom, mot) {
  const e = etat;
  if (!e) return;
  const def = ETATS[nom] || ETATS.cherche, texte = mot || def.mot;
  if (e.etatAffiche === nom && e.motAffiche === texte) return;
  e.etatAffiche = nom;
  e.motAffiche = texte;
  e.ui.viseur.setAttribute('data-etat', nom);
  e.ui.pastille.innerHTML = ICONES[def.icone] + '<span></span>';
  e.ui.pastille.lastChild.textContent = texte;
}
/** Un signal qui reste un moment (illisible, plus loin), puis la recherche reprend. */
export function signalerUnMoment(nom, mot) {
  const e = etat;
  poser(nom, mot);
  e.tenuJusqua = Date.now() + RETOUR_MS;
}
export function signalTenu() { return etat && etat.tenuJusqua && Date.now() < etat.tenuJusqua; }
export function vibrer(motif) { KB.vibrer(motif); }
