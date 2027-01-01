/* Assemblé depuis mobile/app/src/ par npm run mobile:assemble : ne pas modifier ici. */
(() => {
  // parties/entree.js
  var KB = window.KB;
  var el = KB.el;
  var esc = KB.esc;
  var racine = el('<div class="entree"><div class="entree__col"><div class="entree__marque"><span class="logo" aria-hidden="true">K</span><h1>Kibôtos</h1><p>Le coffre de vos collections de cartes</p><p class="entree__version">Version ' + esc(KB.version) + '</p></div><div class="etape"></div></div></div>');
  KB.couche().appendChild(racine);
  var zone = racine.querySelector(".etape");
  function afficher(noeud) {
    zone.innerHTML = "";
    zone.appendChild(noeud);
    const premier = Array.prototype.find.call(noeud.querySelectorAll("input"), function(i) {
      return !i.closest("[hidden]");
    });
    if (premier && !KB.natif) premier.focus({ preventScroll: true });
  }
  function messageErreur(carte, texte) {
    let e = carte.querySelector(".erreur");
    if (!e) {
      e = el('<p class="erreur" role="alert"></p>');
      carte.querySelector("form, .choix, .themes").before(e);
    }
    e.textContent = texte;
  }
  function etapeServeur(message) {
    const c = el('<section class="carte"><h2>Votre serveur Kibôtos</h2><p class="discret">L’adresse de l’ordinateur où tourne Kibôtos, sur le même réseau. Depuis l’émulateur Android : http://10.0.2.2:4000.</p><form novalidate><label class="champ"><span>Adresse</span><input name="url" type="url" inputmode="url" autocomplete="url" autocapitalize="none" spellcheck="false" placeholder="http://192.168.1.20:4000" value="' + esc(KB.serveur()) + '"></label><button class="bouton bouton--plein bouton--large" type="submit">Se relier</button></form></section>');
    const form = c.querySelector("form");
    form.addEventListener("submit", function(e) {
      e.preventDefault();
      const url = KB.normaliserServeur(form.url.value);
      if (!url) {
        messageErreur(c, "Adresse invalide");
        return;
      }
      const bouton = form.querySelector("button");
      bouton.disabled = true;
      KB.definirServeur(url);
      KB.requete("/health").then(function() {
        demarrer();
      }, function() {
        bouton.disabled = false;
        messageErreur(c, "Aucun Kibôtos ne répond à cette adresse. Le serveur doit écouter sur le réseau (HOST=0.0.0.0), et Kibôtos avoir le droit de joindre les appareils du réseau local (réglages d’Android, Applications, Kibôtos, Autorisations).");
      });
    });
    afficher(c);
    if (message) messageErreur(c, message);
  }
  function etapeConnexion(config) {
    let mode = "connexion";
    const c = el('<section class="carte">' + (config.signupOpen ? '<div class="onglets" role="tablist"><button type="button" role="tab" data-mode="connexion" aria-selected="true">Connexion</button><button type="button" role="tab" data-mode="inscription" aria-selected="false">Créer un compte</button></div>' : "<h2>Connexion</h2>") + '<form novalidate><label class="champ champ--nom" hidden><span>Nom affiché</span><input name="displayName" autocomplete="name"></label><label class="champ"><span>Identifiant</span><input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required></label><label class="champ"><span>Mot de passe</span><input name="password" type="password" autocomplete="current-password" required></label><button class="bouton bouton--plein bouton--large" type="submit">Se connecter</button></form>' + (KB.natif ? '<button type="button" class="lien">Changer de serveur · ' + esc(KB.serveur().replace(/^https?:\/\//, "")) + "</button>" : "") + "</section>");
    const form = c.querySelector("form");
    c.querySelectorAll("[data-mode]").forEach(function(b) {
      b.addEventListener("click", function() {
        mode = b.dataset.mode;
        c.querySelectorAll("[data-mode]").forEach(function(x) {
          x.setAttribute("aria-selected", String(x === b));
        });
        c.querySelector(".champ--nom").hidden = mode !== "inscription";
        form.password.autocomplete = mode === "inscription" ? "new-password" : "current-password";
        form.querySelector("button[type=submit]").textContent = mode === "inscription" ? "Créer mon compte" : "Se connecter";
      });
    });
    const lien = c.querySelector(".lien");
    if (lien) lien.addEventListener("click", function() {
      etapeServeur();
    });
    form.addEventListener("submit", function(e) {
      e.preventDefault();
      const bouton = form.querySelector("button[type=submit]");
      bouton.disabled = true;
      const p = mode === "inscription" ? KB.inscrire({ username: form.username.value.trim(), password: form.password.value, displayName: form.displayName.value.trim() || void 0 }) : KB.connecter(form.username.value.trim(), form.password.value);
      p.then(suite, function(err) {
        bouton.disabled = false;
        messageErreur(c, err.message);
      });
    });
    afficher(c);
  }
  function etapeCollections(user) {
    KB.requete("/categories").then(function(r) {
      const c = el('<section class="carte"><h2>Que collectionnez-vous ?</h2><p class="discret">Choisissez une ou plusieurs collections ; vous en ajouterez d’autres dans les réglages.</p><div class="choix"></div><button type="button" class="bouton bouton--plein bouton--large">Continuer</button></section>');
      const choix = c.querySelector(".choix");
      r.data.forEach(function(cat, i) {
        const l = el('<label><input type="checkbox" value="' + esc(cat._id) + '"' + (r.data.length === 1 || i === 0 ? " checked" : "") + '><span class="serie__texte"><span class="serie__nom">' + esc(cat.icon ? cat.icon + " " : "") + esc(cat.name) + '</span><span class="serie__meta">' + cat.series + " série" + (cat.series > 1 ? "s" : "") + "</span></span></label>");
        choix.appendChild(l);
      });
      c.querySelector(".bouton").addEventListener("click", function() {
        const ids = Array.prototype.map.call(choix.querySelectorAll("input:checked"), function(i) {
          return i.value;
        });
        if (!ids.length) {
          messageErreur(c, "Choisissez au moins une collection");
          return;
        }
        KB.mettreAJourCompte({ categoryIds: ids, activeCategoryId: ids[0] }).then(suite, function(err) {
          messageErreur(c, err.message);
        });
      });
      afficher(c);
    }, function(err) {
      etapeConnexion({});
      KB.toast(err.message, "erreur");
    });
    return user;
  }
  function etapeTheme() {
    const c = el('<section class="carte"><h2>Choisissez votre thème</h2><p class="discret">Sept façons de tenir la même collection. Vous en changerez quand vous voudrez, dans les réglages.</p></section>');
    c.appendChild(KB.blocThemes(null));
    afficher(c);
  }
  function suite(user) {
    if (!(user.categoryIds || []).length) return etapeCollections(user);
    const theme = KB.themeCourant();
    if (!theme) return etapeTheme();
    location.replace(KB.urlTheme(theme, location.hash && location.hash !== "#" ? location.hash : "#/accueil"));
    return null;
  }
  function demarrer() {
    if (KB.natif && !KB.serveur()) {
      etapeServeur();
      return;
    }
    zone.innerHTML = '<p class="discret" role="status">Connexion…</p>';
    KB.moi().then(suite, function(err) {
      if (err.statut === 401) {
        KB.requete("/auth/config").then(etapeConnexion, function() {
          etapeConnexion({});
        });
      } else if (KB.natif) {
        etapeServeur(err.message);
      } else {
        zone.innerHTML = '<p class="erreur" role="alert">' + esc(err.message) + "</p>";
      }
    });
  }
  demarrer();
})();
