/* Kibôtos mobile — l'accord avant le lecteur de cartes de l'APK.
   ML Kit envoie à Google des mesures que rien ne coupe (docs/juridique.md, sujet 4) : on le dit
   avant la première lecture, et qui refuse garde la saisie au clavier. Le lecteur du navigateur
   n'envoie rien : il ne demande rien. */
(function () {
  'use strict';
  var KB = window.KB, el = KB.el;

  var EXPLICATION = '<ul class="parties">' +
    '<li><b>Vos photos restent sur ce téléphone.</b> Ni elles, ni le texte lu sur vos cartes ne partent.</li>' +
    '<li>Le lecteur est celui de Google, ML Kit. Il envoie à Google des <b>mesures techniques</b> : le modèle du téléphone, les versions d’Android et de Kibôtos, la durée et les erreurs de lecture, un identifiant d’installation.</li>' +
    '<li><b>Vous pouvez refuser</b> : vous ajoutez vos cartes en tapant leur numéro.</li></ul>';

  /** Pose la question ; `suite(true | false)` à la réponse, rien si on ferme sans répondre. */
  function demander(suite) {
    var corps = el('<div class="reglages"><section class="section">' + EXPLICATION +
      '<div class="deux-choix"><button type="button" class="bouton" data-non>Refuser</button><button type="button" class="bouton" data-oui>Accepter</button></div>' +
      '<p class="discret">Votre choix se change dans les Réglages.</p></section></div>');
    function repondre(oui) { KB.lecteur.accorder(oui); KB.fermerFeuille(); suite(oui); }
    corps.querySelector('[data-oui]').addEventListener('click', function () { repondre(true); });
    corps.querySelector('[data-non]').addEventListener('click', function () { repondre(false); });
    KB.ouvrirFeuille('Lire vos cartes avec la caméra', corps);
  }

  /** Le même choix, dans les Réglages. */
  function bloc() {
    var b = el('<div><div class="choix"><label><input type="checkbox"' + (KB.lecteur.accord() ? ' checked' : '') + '><span>Lire les cartes avec la caméra</span></label></div>' + EXPLICATION + '</div>');
    b.querySelector('input').addEventListener('change', function (e) { KB.lecteur.accorder(e.target.checked); });
    return b;
  }

  window.KBAccord = { demander: demander, bloc: bloc };
})();
