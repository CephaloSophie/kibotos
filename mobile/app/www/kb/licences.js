/* Assemblé depuis mobile/app/src/ par npm run mobile:assemble : ne pas modifier ici. */
(() => {
  // parties/licences.js
  var KB = window.KB;
  var el = KB.el;
  var esc = KB.esc;
  function groupe(g) {
    const noms = g.elements.map(function(e) {
      return e.nom;
    });
    return '<details class="licence"><summary><span class="serie__texte"><span class="serie__nom">' + esc(g.licence) + '</span><span class="serie__meta">' + esc(noms.slice(0, 4).join(", ")) + (noms.length > 4 ? " et " + (noms.length - 4) + " autres" : "") + "</span></span></summary><ul>" + g.elements.map(function(e) {
      return "<li><b>" + esc(e.nom) + "</b> " + esc(e.version || "") + (e.droits ? "<br>" + esc(e.droits) : "") + "</li>";
    }).join("") + "</ul><pre>" + esc(g.texte) + "</pre></details>";
  }
  function ouvrir() {
    return fetch(KB.racine + "kb/licences.json").then(function(r) {
      if (!r.ok) throw new Error("Les licences n’ont pas pu se charger");
      return r.json();
    }).then(function(liste) {
      KB.ouvrirFeuille("Licences", el('<div class="reglages"><section class="section"><p class="discret">Kibôtos s’appuie sur ces logiciels et ces polices. Merci à celles et ceux qui les font.</p>' + liste.groupes.map(groupe).join("") + "</section></div>"));
    });
  }
  window.KBLicences = { ouvrir };
})();
