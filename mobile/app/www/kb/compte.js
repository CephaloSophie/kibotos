/* Kibôtos mobile — supprimer son compte.
   Chargé par le noyau au premier usage : presque personne n'ouvre cette feuille. */
(function () {
  'use strict';
  var KB = window.KB, el = KB.el, esc = KB.esc;

  var PARTIES = [
    'vos cartes, vos doublons et leurs dates',
    'vos classeurs, leurs couvertures et vos objectifs',
    'vos favoris, vos étiquettes et vos échanges',
    'vos séries personnelles et leurs visuels',
    'vos diamants, vos scans et votre VIP'
  ];

  /** Votre copie : dans un navigateur, le fichier se télécharge ; l'APK n'a pas de téléchargement. */
  function copie() {
    if (KB.natif) return el('<p class="discret">Pour garder une copie de votre collection, téléchargez-la d’abord depuis Kibôtos sur ordinateur.</p>');
    return el('<a class="bouton bouton--large" href="' + esc(KB.serveur()) + '/api/v1/collection/export" download>Télécharger ma collection</a>');
  }

  function supprimer(utilisateur) {
    var nom = utilisateur.username;
    var corps = el('<div class="reglages"><section class="section"><h3>Ce qui sera effacé, pour toujours</h3><ul class="parties"></ul></section>' +
      '<section class="section"><h3>Confirmer</h3><form class="champs-libres" novalidate>' +
      '<label class="champ"><span>Votre mot de passe</span><input name="password" type="password" autocomplete="current-password"></label>' +
      '<label class="champ"><span>Retapez votre identifiant : ' + esc(nom) + '</span><input name="username" autocomplete="off" autocapitalize="none" spellcheck="false"></label>' +
      '<p class="erreur" role="alert" hidden></p>' +
      '<button type="submit" class="bouton bouton--confirmer bouton--large" disabled>Tout effacer</button>' +
      '<button type="button" class="bouton bouton--large">Garder mon compte</button></form></section></div>');
    PARTIES.forEach(function (p) { corps.querySelector('.parties').appendChild(el('<li>' + esc(p) + '</li>')); });
    corps.querySelector('.section').appendChild(copie());

    var form = corps.querySelector('form'), effacer = form.querySelector('[type=submit]'), erreur = form.querySelector('.erreur');
    form.querySelector('[type=button]').addEventListener('click', function () { KB.fermerFeuille(); });
    form.addEventListener('input', function () {
      erreur.hidden = true;
      effacer.disabled = !form.password.value || form.username.value.trim().toLowerCase() !== nom;
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (effacer.disabled) return;
      effacer.disabled = true;
      KB.requete('/auth/me', { methode: 'DELETE', corps: { password: form.password.value, username: form.username.value } }).then(KB.oublierSession, function (err) {
        effacer.disabled = false;
        erreur.textContent = err.message;
        erreur.hidden = false;
      });
    });
    KB.ouvrirFeuille('Supprimer mon compte', corps);
  }

  window.KBCompte = { supprimer: supprimer };
})();
