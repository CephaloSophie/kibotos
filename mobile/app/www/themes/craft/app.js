/* Assemblé depuis mobile/app/src/ par npm run mobile:assemble : ne pas modifier ici. */
(() => {
  // themes/craft/outils.js
  var K = window.KIBOTOS;
  var $ = function(s, r) {
    return (r || document).querySelector(s);
  };
  var $$ = function(s, r) {
    return Array.prototype.slice.call((r || document).querySelectorAll(s));
  };
  var reduit = function() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  };
  var nf2 = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var nf0 = new Intl.NumberFormat("fr-FR");
  function eur(n) {
    return nf2.format(n) + " €";
  }
  function int(n) {
    return nf0.format(n);
  }
  function pad3(n) {
    return String(n).padStart(3, "0");
  }
  function pct(n) {
    return Math.floor(n) + " %";
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function(c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function norm(s) {
    return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  }
  function ico(n, cls) {
    return '<svg class="ico ' + (cls || "") + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>';
  }
  function src(c) {
    return K.imageBase + c.image;
  }
  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }
  function pluriel(n, un, plusieurs) {
    return n + " " + (n > 1 ? plusieurs : un);
  }
  var MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  var JOURS = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
  function dateFr(iso, an) {
    if (!iso) return "—";
    const p = iso.split("-").map(Number);
    return p[2] + " " + MOIS[p[1] - 1] + (an ? " " + p[0] : "");
  }
  function pastel(hex, k) {
    k = k == null ? 0.52 : k;
    const h = hex.replace("#", ""), base2 = [255, 250, 240];
    const c = [0, 2, 4].map(function(i, j) {
      return Math.round(parseInt(h.substr(i, 2), 16) * (1 - k) + base2[j] * k);
    });
    return "rgb(" + c.join(",") + ")";
  }
  function hasard(i) {
    const x = Math.sin(i * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }

  // themes/craft/donnees.js
  var cards = K.cards;
  cards.forEach(function(c) {
    c.seq = 0;
  });
  var byIndex = new Map(cards.map(function(c) {
    return [c.index, c];
  }));
  var SERIE = K.series.find(function(s) {
    return s.id === K.currentSeriesId;
  }) || K.series[0];
  var COLS = SERIE.binder.cols;
  var ROWS = SERIE.binder.rows;
  var TODAY = K.today;
  var FAV1 = K.favorites[0];
  var seq = 0;
  function prochaineSeq() {
    seq += 1;
    return seq;
  }
  var state = {
    page: 1,
    marquer: true,
    noms: true,
    vue: "toutes",
    tri: "numero",
    sens: "asc",
    fav: null,
    q: "",
    lot: [],
    derniere: null,
    anime: null,
    ajoutDirect: false
  };
  try {
    document.documentElement.dataset.main = localStorage.getItem("kibotos-craft-main") || "droite";
  } catch (e) {
  }
  function totaux() {
    const t = { catalogue: cards.length, distinct: 0, qty: 0, singles: 0, dupCards: 0, dupCopies: 0, value: 0, catValue: 0 };
    cards.forEach(function(c) {
      t.catValue += c.price;
      if (c.qty > 0) {
        t.distinct++;
        t.qty += c.qty;
        t.value += c.price * c.qty;
        if (c.qty === 1) t.singles++;
        else {
          t.dupCards++;
          t.dupCopies += c.qty;
        }
      }
    });
    t.extra = t.qty - t.distinct;
    return t;
  }
  var aTrouver = KB.objectifs.aTrouver;
  function nbPages() {
    return KB.classeur.pages();
  }
  function pageCards(p) {
    return KB.classeur.cartes(p);
  }
  function pageInfo(p) {
    const e = KB.classeur.etat(p);
    return { page: p, owned: e.garnies, slots: e.cartes.length, cards: e.cartes, status: e.statut };
  }
  function prochaineManquante() {
    for (let k = 1, n = nbPages(); k <= n; k++) {
      const p = (state.page - 1 + k) % n + 1;
      const m = pageCards(p).filter(aTrouver)[0];
      if (m) return { page: p, carte: m };
    }
    return null;
  }

  // themes/craft/objectif.js
  function rubanObjectif(avecPct) {
    if (!KB.objectifs.liste().length) return "";
    const a = KB.objectifs.actif();
    return '<button class="objectif" type="button" data-kb="objectifs" aria-haspopup="dialog" aria-label="Objectif : ' + esc(a.nom) + ", " + pct(a.pct) + '. En changer"><span class="objectif-ruban" style="--p:' + Math.floor(a.pct) + '%"><span class="but-long">' + esc(a.nom) + '</span><span class="but-court">' + esc(a.court) + "</span>" + (avecPct ? " · " + pct(a.pct) : "") + '<i class="metre"></i></span></button>';
  }
  function tirageCourt(nom) {
    return nom.split(" (")[0];
  }
  function languette(c) {
    const m = KB.objectifs.manque(c);
    return m.length ? '<span class="languette" data-kb-manque="' + c.index + '">+ ' + (m.length > 1 ? m.length + " tirages" : esc(tirageCourt(m[0]))) + "</span>" : "";
  }
  function ditManque(c) {
    const m = KB.objectifs.manque(c);
    return m.length ? ", il manque : " + esc(m.join(", ")) : "";
  }

  // themes/craft/billet.js
  var billetMinuteur;
  function billet(txt) {
    const b = $("#billet");
    b.textContent = txt;
    b.classList.add("vu");
    clearTimeout(billetMinuteur);
    billetMinuteur = setTimeout(function() {
      b.classList.remove("vu");
    }, 2600);
  }
  function verrou(on) {
    document.body.style.overflow = on ? "hidden" : "";
  }

  // themes/craft/registre.js
  var TITRES = { accueil: "Accueil", series: "Mes séries", classeurs: "Mes classeurs", classeur: "Classeur", cartes: "Mes cartes", carte: "Fiche carte", ajout: "Ajouter des cartes" };
  var VUES = {};

  // themes/craft/vues/reglages.js
  function reglagesHTML() {
    const infos = [];
    for (let p = 1, np = nbPages(); p <= np; p++) infos.push(pageInfo(p));
    const n = { complete: 0, partielle: 0, vide: 0 };
    infos.forEach(function(i) {
      n[i.status]++;
    });
    const proch = prochaineManquante();
    const STAT = { complete: "complète", partielle: "incomplète", vide: "vide" };
    const vign = infos.map(function(i) {
      let mini = "";
      KB.classeur.pochettes(i.page).forEach(function(c) {
        mini += '<i class="' + (!c ? "x" : !c.qty ? "v" : aTrouver(c) ? "r" : "") + '"></i>';
      });
      return '<button class="vignette ' + (i.status === "complete" ? "complete" : i.status === "vide" ? "vide" : "") + (i.page === state.page ? " ici" : "") + '" type="button" data-page="' + i.page + '"' + (i.page === state.page ? ' aria-current="page"' : "") + ' aria-label="Page ' + i.page + " : " + i.owned + " sur " + i.slots + ", " + STAT[i.status] + '"><b>' + i.page + '</b><span class="mini" aria-hidden="true" style="--c:' + COLS + '">' + mini + '</span><span class="vignette-jauge" aria-hidden="true"><i style="--p:' + (i.owned / (i.slots || 1) * 100).toFixed(0) + '%"></i></span></button>';
    }).join("");
    return '<div class="fb-tete"><div><h2>Réglages du classeur</h2><span class="main">fiche n° ' + esc(SERIE.setNumber || SERIE.code) + " — " + esc(SERIE.name) + '</span></div><button class="fermer" type="button" data-action="fermer-feuille" aria-label="Fermer les réglages">' + ico("fermer") + '</button></div><label class="coche-ligne"><input type="checkbox" data-reglage="marquer"' + (state.marquer ? " checked" : "") + '><span class="coche-case">' + ico("coche") + '</span><span class="coche-txt">Marquer les pages complètes<small>un coup de tampon « COMPLÈTE » sur la page</small></span></label><label class="coche-ligne"><input type="checkbox" data-reglage="noms"' + (state.noms ? " checked" : "") + '><span class="coche-case">' + ico("coche") + '</span><span class="coche-txt">Écrire le nom des manquantes<small>au crayon, dans la pochette vide</small></span></label><div class="carte-pages-tete"><h3>Carte des pages</h3><p>' + pluriel(n.complete, "complète", "complètes") + " · " + pluriel(n.partielle, "incomplète", "incomplètes") + " · " + pluriel(n.vide, "vide", "vides") + '</p></div><div class="carte-pages">' + vign + '</div><div class="legende-pages" aria-hidden="true"><span><i style="background:#f3dcd4;box-shadow:0 0 0 1.3px #b0362b"></i>complète</span><span><i style="background:var(--creme);box-shadow:0 0 0 1.3px rgba(34,26,20,.55)"></i>incomplète</span><span><i style="box-shadow:inset 0 0 0 1.5px var(--crayon)"></i>vide</span><span>▪ pochette garnie</span>' + (infos.some(function(i) {
      return i.cards.some(function(c) {
        return c.qty && aTrouver(c);
      });
    }) ? '<span><i class="demi"></i>tirage à trouver</span>' : "") + "</div>" + (proch ? '<button class="btn btn--encre btn-manquante" type="button" data-action="prochaine">' + ico("manquante") + "<span>Aller à la prochaine manquante<small>page " + proch.page + " · n° " + proch.carte.index + " " + esc(proch.carte.name) + "</small></span></button>" : '<p class="main">Plus rien à trouver !</p>');
  }

  // themes/craft/adresse.js
  var ROUTES = ["accueil", "series", "classeurs", "classeur", "cartes", "carte", "ajout"];
  function lire() {
    const h = location.hash.replace(/^#\/?/, "");
    const i = h.indexOf("?");
    const chemin = i < 0 ? h : h.slice(0, i), qs = i < 0 ? "" : h.slice(i + 1);
    const parts = chemin.split("/");
    const nom = parts[0], arg = parts[1];
    if (ROUTES.indexOf(nom) < 0) return null;
    const r = { nom, q: new URLSearchParams(qs) };
    if (nom === "classeur") {
      const n = parseInt(arg, 10);
      r.page = clamp(isNaN(n) ? state.page : n, 1, nbPages());
    }
    if (nom === "carte") {
      const c = parseInt(arg, 10);
      if (!byIndex.has(c)) return null;
      r.carte = c;
    }
    return r;
  }
  function base() {
    return location.hash.split("?")[0];
  }
  function poserQuery(cle, on) {
    const h = location.hash, i = h.indexOf("?");
    const q = new URLSearchParams(i < 0 ? "" : h.slice(i + 1));
    if (on) q.set(cle, "1");
    else q.delete(cle);
    const s = q.toString();
    history.replaceState(null, "", base() + (s ? "?" + s : ""));
    const r = lire();
    if (r) routeur.synchroniser(r, true);
  }
  var vueCle = null;
  var vueNom = null;
  function poserVue(cle, nom) {
    vueCle = cle;
    vueNom = nom;
  }
  var routeur = null;
  function brancherRouteur(r) {
    routeur = r;
  }
  function rafraichir() {
    if (!vueNom) return;
    const y = window.scrollY;
    let r = lire() || { nom: vueNom, q: new URLSearchParams() };
    if (r.nom === "ajout") r = { nom: vueNom, q: new URLSearchParams(), page: state.page, carte: +(vueCle.split("/")[1] || 0) };
    routeur.afficherVue(r, false);
    window.scrollTo(0, y);
  }

  // themes/craft/vues/filtres.js
  function vuesFiltre() {
    return [
      ["toutes", "Toutes", "var(--ciel)"],
      ["possedees", "Possédées", "var(--sauge)"],
      ["manquantes", KB.objectifs.actif().cle ? "À trouver" : "Manquantes", "var(--lilas)"],
      ["double", "En double", "var(--moutarde)"]
    ];
  }
  var TRIS = [["numero", "numéro", "asc"], ["valeur", "valeur", "desc"], ["quantite", "quantité", "desc"], ["date", "date", "desc"]];
  function compteVue(v, t) {
    return v === "toutes" ? t.catalogue : v === "possedees" ? t.distinct : v === "manquantes" ? cards.filter(aTrouver).length : t.dupCards;
  }
  function filtresHTML() {
    const t = totaux(), n = listeCartes().length;
    return '<div class="fb-tete"><div><h2>Trier et filtrer</h2><span class="main">' + pluriel(n, "carte affichée", "cartes affichées") + ' · décollez, ça s’applique</span></div><button class="fermer" type="button" data-action="fermer-feuille" aria-label="Fermer les filtres">' + ico("fermer") + '</button></div><div class="planche-groupe"><h3>afficher</h3><div class="autocollants autocollants--2">' + vuesFiltre().map(function(v) {
      return '<button class="autoc" type="button" data-vue="' + v[0] + '" aria-pressed="' + (state.vue === v[0]) + '" style="--a:' + v[2] + '">' + v[1] + " <small>" + compteVue(v[0], t) + "</small></button>";
    }).join("") + '</div></div><div class="planche-groupe"><h3>trier par<button class="autoc autoc--etiq sens" type="button" data-action="sens" aria-label="Ordre ' + (state.sens === "asc" ? "croissant" : "décroissant") + ', toucher pour inverser">' + ico("trier") + (state.sens === "asc" ? "croissant ↑" : "décroissant ↓") + '</button></h3><div class="autocollants">' + TRIS.map(function(s) {
      return '<button class="autoc autoc--etiq" type="button" data-tri="' + s[0] + '" aria-pressed="' + (state.tri === s[0]) + '">' + s[1] + "</button>";
    }).join("") + '</div></div><div class="planche-groupe"><h3>listes de favoris</h3><div class="autocollants">' + K.favorites.map(function(f) {
      const c = cards.filter(function(x) {
        return x.favorites.indexOf(f.id) >= 0;
      }).length;
      return '<button class="autoc" type="button" data-fav="' + f.id + '" aria-pressed="' + (state.fav === f.id) + '" style="--a:' + pastel(f.color) + '">' + ico("coeur") + esc(f.name) + " <small>" + c + "</small></button>";
    }).join("") + '</div></div><div class="planche-pied"><span class="typo">tri ' + TRIS.filter(function(x) {
      return x[0] === state.tri;
    })[0][1] + " " + (state.sens === "asc" ? "↑" : "↓") + '</span><button class="btn" type="button" data-action="tout-decoller">Tout décoller</button></div>';
  }
  function listeCartes() {
    const q = norm(state.q.trim()), m = q.match(/^0*(\d{1,3})\s*(?:\/\s*[A-Za-z0-9]*)?$/);
    const l = cards.filter(function(c) {
      if (state.vue === "possedees" && !c.qty) return false;
      if (state.vue === "manquantes" && !aTrouver(c)) return false;
      if (state.vue === "double" && c.qty < 2) return false;
      if (state.fav && c.favorites.indexOf(state.fav) < 0) return false;
      if (q) return m ? String(c.index).indexOf(m[1]) === 0 : norm(c.name).indexOf(q) >= 0;
      return true;
    });
    const s = state.sens === "asc" ? 1 : -1;
    const cle = {
      numero: function(c) {
        return c.index;
      },
      valeur: function(c) {
        return c.price;
      },
      quantite: function(c) {
        return c.qty;
      },
      date: function(c) {
        return c.lastAt ? Date.parse(c.lastAt) + c.seq : -Infinity;
      }
    }[state.tri];
    return l.sort(function(a, b) {
      const x = cle(a), y = cle(b);
      return x === y ? a.index - b.index : x < y ? -s : s;
    });
  }

  // themes/craft/voile.js
  var demandes = /* @__PURE__ */ new Map();
  function poserVoile(qui, fermer, leger) {
    const v = $("#voile");
    demandes.set(qui, fermer);
    v.hidden = false;
    v.style.background = leger ? "rgba(34,26,20,.28)" : "";
  }
  function leverVoile(qui) {
    demandes.delete(qui);
    $("#voile").hidden = !demandes.size;
  }
  $("#voile").addEventListener("click", function() {
    const dernier = Array.from(demandes.values()).pop();
    if (dernier) dernier();
  });

  // themes/craft/vues/feuille.js
  function couper(pts, f, s) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const A = pts[i], B = pts[(i + 1) % pts.length], fa = s * f(A[0], A[1]), fb = s * f(B[0], B[1]);
      if (fa >= 0) out.push(A);
      if (fa >= 0 !== fb >= 0) {
        const u = fa / (fa - fb);
        out.push([A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u]);
      }
    }
    return out;
  }
  function poly(pts) {
    return "polygon(" + pts.map(function(p) {
      return p[0].toFixed(1) + "px " + p[1].toFixed(1) + "px";
    }).join(", ") + ")";
  }
  var Feuille = {
    actuelle: null,
    montrer: function(quoi, parApp) {
      const el = $("#feuilleBas");
      if (quoi === this.actuelle) {
        if (quoi) this.rendre();
        return;
      }
      this.actuelle = quoi;
      const bouton = $('[data-action="filtres"]');
      if (bouton) bouton.setAttribute("aria-expanded", String(quoi === "filtres"));
      if (!quoi) {
        if (el.hidden) return;
        leverVoile("reglages");
        if (reduit()) el.hidden = true;
        else {
          el.classList.add("part");
          setTimeout(function() {
            if (!Feuille.actuelle) {
              el.hidden = true;
              el.classList.remove("part");
            }
          }, 260);
        }
        return;
      }
      el.classList.remove("part", "fb--fiche", "fb--planche");
      el.classList.add(quoi === "reglages" ? "fb--fiche" : "fb--planche");
      el.setAttribute("aria-label", quoi === "reglages" ? "Réglages du classeur" : "Trier et filtrer");
      el.setAttribute("aria-modal", quoi === "reglages" ? "true" : "false");
      this.rendre();
      el.hidden = false;
      el.scrollTop = 0;
      if (quoi === "reglages") poserVoile("reglages", function() {
        poserQuery("reglages", false);
      }, true);
      if (quoi === "filtres") this.degager();
      if (parApp) {
        const b = el.querySelector(".fermer");
        if (b) b.focus({ preventScroll: true });
      }
    },
    rendre: function() {
      const el = $("#feuilleBas"), y = el.scrollTop;
      el.innerHTML = this.actuelle === "reglages" ? reglagesHTML() : filtresHTML();
      el.scrollTop = y;
    },
    /* La planche ne doit jamais cacher toute la grille : on remonte la grille au-dessus. */
    degager: function() {
      const g = $("#grille");
      if (!g) return;
      const haut = $(".barre-outils").getBoundingClientRect().top;
      if (haut > 60) window.scrollBy(0, haut - 10);
    }
  };

  // themes/craft/onglets.js
  (function() {
    const nav = $("#onglets");
    let x0 = null, y0 = 0, onglet = null, id = null, tire = false;
    nav.addEventListener("pointerdown", function(e) {
      const o = e.target.closest(".onglet");
      if (!o) return;
      x0 = e.clientX;
      y0 = e.clientY;
      onglet = o;
      id = e.pointerId;
      tire = false;
    });
    nav.addEventListener("pointermove", function(e) {
      if (x0 === null || e.pointerId !== id) return;
      const gauche = document.documentElement.dataset.main === "gauche";
      const dx = (e.clientX - x0) * (gauche ? -1 : 1), dy = e.clientY - y0;
      if (dx < -6 && Math.abs(dx) > Math.abs(dy)) {
        const d = Math.min(40, -dx);
        onglet.style.transform = "translateX(" + (gauche ? d : -d) + "px)";
        tire = d >= 28;
      }
    });
    function fin(e) {
      if (x0 === null || e.pointerId !== id) return;
      onglet.style.transform = "";
      if (tire) {
        onglet.addEventListener("click", function stop(ev) {
          ev.preventDefault();
          ev.stopPropagation();
          onglet.removeEventListener("click", stop, true);
        }, true);
        setTimeout(function() {
          poserQuery("menu", true);
        }, 10);
      }
      x0 = null;
      onglet = null;
      tire = false;
    }
    nav.addEventListener("pointerup", fin);
    nav.addEventListener("pointercancel", fin);
  })();
  function syncOnglets() {
    $$(".onglet[data-sec]").forEach(function(o) {
      const ici = vueNom === "classeur" ? "classeurs" : vueNom;
      if (o.dataset.sec === ici) o.setAttribute("aria-current", "page");
      else o.removeAttribute("aria-current");
    });
  }

  // themes/craft/vues/classeur.js
  var Classeur = {
    anim: null,
    t: 0,
    dim: { W: 1, H: 1 },
    stopClic: false,
    els: function() {
      const a = $("#album");
      return a ? { album: a, dessus: $("#fDessus"), sous: $("#fSous"), rabat: $("#rabat"), rabatOmbre: $("#rabatOmbre"), ombre: $("#ombrePli") } : null;
    },
    html: function() {
      return '<header class="tete tete--classeur"><div><h1 class="titre">' + esc(SERIE.name) + '</h1><p class="sous"><span class="etiq">' + esc(SERIE.code) + " · série " + esc(SERIE.setNumber || SERIE.code) + "</span>" + (rubanObjectif(true) || '<span class="main">classeur ' + ROWS + " × " + COLS + "</span>") + '</p></div><span class="tete-actions"><button class="btn btn-reglages carre" type="button" data-kb="livre" aria-label="Grand classeur : deux pages, téléphone couché">' + ico("couche") + '</button><button class="btn btn-reglages carre" type="button" data-kb="reglages-classeur" aria-haspopup="dialog" aria-label="Ce classeur : couverture, format, pochettes vides">' + ico("palette") + '</button><button class="btn btn-reglages carre" type="button" data-action="reglages" aria-label="Les pages du classeur">' + ico("reglages") + '</button></span></header><div class="album-cadre" data-kb-cadre style="--ratio:' + (COLS * 63 / (ROWS * 88)).toFixed(3) + '"><div class="album" id="album"><div class="feuille feuille--sous" id="fSous" aria-hidden="true"></div><div class="ombre-pli" id="ombrePli"></div><div class="feuille feuille--dessus" id="fDessus">' + this.page(state.page) + '</div><div class="rabat-ombre" id="rabatOmbre"><div class="rabat" id="rabat"></div></div></div></div><nav class="pager" data-kb-suite aria-label="Pages du classeur"><button class="btn" type="button" data-action="prec" aria-label="Page précédente">' + ico("prec") + '</button><button class="pager-txt" type="button" data-action="reglages" id="pagerTxt" aria-haspopup="dialog"></button><button class="btn" type="button" data-action="suiv" aria-label="Page suivante">' + ico("suiv") + '</button></nav><div class="points-pages" id="pointsPages" aria-hidden="true"></div><div class="classeur-pied"><p class="main">Tirez le coin du doigt : la page se courbe.</p><button class="btn" type="button" data-action="prochaine" id="btnProchaine">' + ico("manquante") + '<span>Prochaine manquante <small id="prochaineTxt"></small></span></button></div>';
    },
    apres: function() {
      this.majPager();
      KB.caler();
      this.brancher();
      this.frapper();
    },
    page: function(n) {
      const plage = KB.classeur.plage(n), cells = [];
      KB.classeur.pochettes(n).forEach(function(c, i) {
        if (!c) {
          cells.push('<span class="poch poch--hors" aria-hidden="true"' + KB.classeur.poche(n, i) + "></span>");
          return;
        }
        if (c.qty > 0) {
          cells.push('<a class="poch poch--pleine" href="#/carte/' + c.index + '" aria-label="' + esc(c.name) + ", n° " + c.index + (c.qty > 1 ? ", " + c.qty + " exemplaires" : "") + ditManque(c) + '" draggable="false"><span class="poch-img"><img src="' + src(c) + '" alt="" draggable="false"><i class="coins"></i></span>' + languette(c) + (c.qty > 1 ? '<span class="pastille">×' + c.qty + "</span>" : "") + KB.classeur.marque(c) + "</a>");
        } else {
          cells.push('<a class="poch poch--vide" href="#/carte/' + c.index + '"' + KB.classeur.poche(n, i) + ' aria-label="Pochette vide : n° ' + c.index + ", " + esc(c.name) + '" draggable="false"><span class="num">n° ' + c.index + "</span>" + (state.noms ? '<span class="nom">' + esc(c.name) + "</span>" : "") + KB.classeur.marque(c) + "</a>");
        }
      });
      return '<div class="feuille-tete"><span class="main">' + KB.classeur.etiquette(n).toLowerCase() + '</span><span class="typo">' + (plage ? "n° " + plage.de + " à " + plage.a : "page vide") + '</span></div><div class="pochettes" data-cols="' + KB.classeur.colonnes() + '" style="grid-template-columns:repeat(' + COLS + ',minmax(0,1fr))">' + cells.join("") + "</div>";
    },
    majPager: function() {
      const t = $("#pagerTxt"), n = nbPages();
      if (!t) return;
      t.innerHTML = KB.classeur.repere(state.page);
      let pts = "";
      for (let p = 1; p <= n; p++) pts += '<i class="' + (p === state.page ? "ici" : pageInfo(p).status === "complete" ? "c" : "") + '"></i>';
      $("#pointsPages").innerHTML = pts;
      $('[data-action="prec"]').disabled = state.page <= 1;
      $('[data-action="suiv"]').disabled = state.page >= n;
      const pr = prochaineManquante(), pt = $("#prochaineTxt");
      if (pt) {
        pt.textContent = pr ? "· p. " + pr.page : "";
        $("#btnProchaine").disabled = !pr;
      }
    },
    frapper: function() {
      const E = this.els();
      if (!E) return;
      const old = E.dessus.querySelector(".tampon");
      if (old) old.remove();
      if (state.marquer && pageInfo(state.page).status === "complete") {
        E.dessus.insertAdjacentHTML("beforeend", '<div class="tampon' + (reduit() ? "" : " frappe") + '" role="img" aria-label="Page complète">COMPLÈTE<small>' + TODAY.split("-").reverse().join(" · ") + "</small></div>");
      }
    },
    mesurer: function() {
      const a = $("#album");
      this.dim = { W: a.offsetWidth, H: a.offsetHeight };
    },
    validerPage: function(p) {
      state.page = p;
      const reg = Feuille.actuelle === "reglages";
      history.replaceState(null, "", "#/classeur/" + p + (reg ? "?reglages=1" : ""));
      this.majPager();
      syncOnglets();
      if (reg) Feuille.rendre();
    },
    tourner: function(cible) {
      cible = clamp(cible, 1, nbPages());
      this.finir();
      if (cible === state.page) return;
      const E = this.els(), avant = state.page, self = this;
      this.validerPage(cible);
      KB.effet("page");
      if (!E) return;
      if (reduit()) {
        E.dessus.innerHTML = this.page(cible);
        this.frapper();
        return;
      }
      this.mesurer();
      if (cible > avant) {
        E.sous.innerHTML = this.page(cible);
        this.appliquer(0);
        this.jouer(1, function() {
          E.dessus.innerHTML = self.page(cible);
          self.nettoyer();
          self.frapper();
        });
      } else {
        E.sous.innerHTML = E.dessus.innerHTML;
        E.dessus.innerHTML = this.page(cible);
        this.appliquer(1);
        this.jouer(0, function() {
          self.nettoyer();
          self.frapper();
        });
      }
    },
    nettoyer: function() {
      const E = this.els();
      if (!E) return;
      E.dessus.style.clipPath = "";
      E.rabatOmbre.style.display = "none";
      E.ombre.style.display = "none";
      E.sous.innerHTML = "";
      this.t = 0;
      E.album.classList.remove("tourne");
    },
    finir: function() {
      if (!this.anim) return;
      cancelAnimationFrame(this.anim.id);
      const fin = this.anim.fin;
      this.anim = null;
      fin();
    },
    jouer: function(vers, fin) {
      const E = this.els(), de = this.t, self = this;
      const duree = 700 * Math.max(0.4, Math.abs(vers - de)), t0 = performance.now();
      E.album.classList.add("tourne");
      function pas(now) {
        const k = Math.min(1, (now - t0) / duree);
        const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        self.appliquer(de + (vers - de) * e);
        if (k < 1) self.anim.id = requestAnimationFrame(pas);
        else {
          self.anim = null;
          fin();
        }
      }
      this.anim = { id: requestAnimationFrame(pas), fin: function() {
        self.appliquer(vers);
        fin();
      } };
    },
    /* La page qui se courbe : le coin bas-droit est tiré vers le point P ; la pliure est la
       médiatrice de [C, P] ; la partie arrachée se replie en miroir (le rabat, dos du papier). */
    appliquer: function(t) {
      const E = this.els();
      if (!E) return;
      this.t = t;
      const W = this.dim.W, H = this.dim.H;
      if (t <= 2e-3) {
        E.dessus.style.clipPath = "";
        E.rabatOmbre.style.display = "none";
        E.ombre.style.display = "none";
        return;
      }
      if (t >= 0.998) {
        E.dessus.style.clipPath = "polygon(0 0, 0 0, 0 0)";
        E.rabatOmbre.style.display = "none";
        E.ombre.style.display = "none";
        return;
      }
      const Cx = W, Cy = H;
      const Px = W - 2 * W * t, Py = H - 0.42 * H * Math.sin(Math.PI * t) - 0.04 * H * t;
      const dx = Px - Cx, dy = Py - Cy, k = Cx * Cx + Cy * Cy - Px * Px - Py * Py;
      const f = function(x, y) {
        return 2 * (x * dx + y * dy) + k;
      };
      const rect = [[0, 0], [W, 0], [W, H], [0, H]];
      const garde = couper(rect, f, 1), part = couper(rect, f, -1);
      E.dessus.style.clipPath = garde.length > 2 ? poly(garde) : "polygon(0 0, 0 0, 0 0)";
      if (part.length < 3) {
        E.rabatOmbre.style.display = "none";
        E.ombre.style.display = "none";
        return;
      }
      const len = Math.hypot(dx, dy), nx = -dx / len, ny = -dy / len;
      const ux = -ny, uy = nx, Mx = (Cx + Px) / 2, My = (Cy + Py) / 2;
      const a = 2 * ux * ux - 1, b = 2 * ux * uy, d = 2 * uy * uy - 1;
      const e = Mx - (a * Mx + b * My), g = My - (b * Mx + d * My);
      const ang = Math.atan2(nx, -ny), L = Math.abs(W * Math.sin(ang)) + Math.abs(H * Math.cos(ang));
      const Sx = W / 2 - nx * L / 2, Sy = H / 2 - ny * L / 2, df = (Mx - Sx) * nx + (My - Sy) * ny;
      const deg = (ang * 180 / Math.PI).toFixed(2);
      E.rabatOmbre.style.display = "block";
      E.ombre.style.display = "block";
      E.rabat.style.clipPath = poly(part);
      E.rabat.style.transform = "matrix(" + [a, b, b, d, e, g].map(function(v) {
        return v.toFixed(4);
      }).join(",") + ")";
      E.rabat.style.background = "linear-gradient(" + deg + "deg, #a8b3b9 " + df.toFixed(1) + "px, #cdd7dc " + (df + 9).toFixed(1) + "px, #eef3f5 " + (df + 46).toFixed(1) + "px, #dfe6ea " + L.toFixed(1) + "px)";
      E.ombre.style.clipPath = poly(part);
      const force = (0.42 * Math.sin(Math.PI * t) + 0.08).toFixed(3);
      E.ombre.style.background = "linear-gradient(" + deg + "deg, rgba(30,22,12," + force + ") " + df.toFixed(1) + "px, rgba(30,22,12,0) " + (df + 44).toFixed(1) + "px)";
    },
    preparer: function(sens) {
      const E = this.els();
      this.mesurer();
      E.album.classList.add("tourne");
      if (sens > 0) {
        E.sous.innerHTML = this.page(state.page + 1);
        this.appliquer(0);
      } else {
        E.sous.innerHTML = E.dessus.innerHTML;
        E.dessus.innerHTML = this.page(state.page - 1);
        this.appliquer(1);
      }
    },
    conclure: function(sens) {
      const self = this, E = this.els(), cible = state.page + sens;
      this.validerPage(cible);
      if (sens > 0) this.jouer(1, function() {
        E.dessus.innerHTML = self.page(cible);
        self.nettoyer();
        self.frapper();
      });
      else this.jouer(0, function() {
        self.nettoyer();
        self.frapper();
      });
    },
    annuler: function(sens) {
      const self = this, E = this.els();
      if (sens > 0) this.jouer(0, function() {
        self.nettoyer();
      });
      else this.jouer(1, function() {
        E.dessus.innerHTML = E.sous.innerHTML;
        self.nettoyer();
        self.frapper();
      });
    },
    brancher: function() {
      const album = $("#album"), self = this;
      let x0 = null, y0 = 0, actif = false, sens = 0, id = null, t0 = 0;
      album.addEventListener("pointerdown", function(e) {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        self.finir();
        x0 = e.clientX;
        y0 = e.clientY;
        actif = false;
        sens = 0;
        id = e.pointerId;
        t0 = performance.now();
      });
      album.addEventListener("pointermove", function(e) {
        if (e.pointerId !== id || x0 === null) return;
        const dx = e.clientX - x0, dy = e.clientY - y0;
        if (!actif) {
          if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
          sens = dx < 0 ? 1 : -1;
          if (sens > 0 && state.page >= nbPages() || sens < 0 && state.page <= 1 || reduit()) {
            x0 = null;
            return;
          }
          actif = true;
          self.preparer(sens);
          try {
            album.setPointerCapture(id);
          } catch (err) {
          }
        }
        const W = self.dim.W;
        self.appliquer(sens > 0 ? clamp(-dx / (W * 0.95), 0, 1) : 1 - clamp(dx / (W * 0.95), 0, 1));
        e.preventDefault();
      });
      function fin(e) {
        if (e.pointerId !== id) return;
        if (actif) {
          self.stopClic = true;
          setTimeout(function() {
            self.stopClic = false;
          }, 80);
          const vite = performance.now() - t0 < 280 && e.type !== "pointercancel";
          if (sens > 0) {
            if (e.type !== "pointercancel" && (self.t > 0.28 || vite)) self.conclure(1);
            else self.annuler(1);
          } else {
            if (e.type !== "pointercancel" && (self.t < 0.72 || vite)) self.conclure(-1);
            else self.annuler(-1);
          }
        }
        x0 = null;
        actif = false;
        id = null;
      }
      album.addEventListener("pointerup", fin);
      album.addEventListener("pointercancel", fin);
      album.addEventListener("click", function(e) {
        if (self.stopClic) {
          e.preventDefault();
          e.stopPropagation();
        }
      }, true);
      album.addEventListener("dragstart", function(e) {
        e.preventDefault();
      });
    }
  };
  VUES.classeur = Classeur;

  // themes/craft/sommaire.js
  var SECONDAIRES = [
    ["Outils et catalogue", [["verifier", "Vérifier une carte", "verifier"], ["carnet", "Carnet d’échange", "echanges"], ["catalogue", "Catalogue des séries", "catalogue"], ["reglages", "Réglages", "reglages"]]]
  ];
  var Sommaire = {
    ouvert: false,
    html: function() {
      const t = totaux(), gauche = document.documentElement.dataset.main === "gauche";
      const rot = [-0.8, 0.6, 0.4, -0.5, 0.7, -0.4, 0.5, -0.6];
      let ri = 0;
      const groupes = SECONDAIRES.map(function(g) {
        return '<section class="som-groupe"><h2>' + g[0] + '</h2><div class="som-liens">' + g[1].map(function(e) {
          return '<button class="som-lien" type="button" data-secondaire="' + e[0] + '" style="--r:' + rot[ri++ % 8] + 'deg">' + ico(e[2]) + "<span>" + e[1] + "</span></button>";
        }).join("") + "</div></section>";
      }).join("");
      const prim = [
        ["accueil", "Accueil", "#/accueil", "accueil", "var(--corail)", pct(KB.objectifs.actif().pct) + " faite", "100%"],
        ["series", "Mes séries", "#/series", "series", "var(--moutarde)", K.mesSeries.length + (K.mesSeries.length > 1 ? " séries" : " série"), "95%"],
        ["classeurs", "Mes classeurs", "#/classeurs", "classeur", "var(--sauge)", K.mesClasseurs.length + (K.mesClasseurs.length > 1 ? " carnets" : " carnet"), "90%"],
        ["cartes", "Mes cartes", "#/cartes", "cartes", "var(--ciel)", t.distinct + " / " + t.catalogue, "85%"]
      ];
      return '<button class="som-onglet" type="button" data-action="fermer-sommaire" aria-label="Refermer le sommaire">' + ico("fermer") + '<span>Refermer</span></button><div class="som-defile"><div class="som-tete"><div class="marque"><span class="marque-ruban">Kibôtos</span><span class="marque-grec">ΚΙΒΩΤΟΣ</span></div><button class="interrupteur" type="button" role="switch" aria-checked="' + gauche + '" data-action="main">' + ico("main") + '<span>Onglets<br>à gauche</span></button></div><div class="som-groupes">' + groupes + '</div><nav class="som-intercalaires" aria-label="Sections du carnet">' + prim.map(function(p, i) {
        return '<a class="intercalaire" href="' + p[2] + '" style="--tab:' + p[4] + ";--w:" + p[6] + ";--d:" + (0.05 + i * 0.05) + 's"' + (vueNom === p[0] || p[0] === "classeurs" && vueNom === "classeur" ? ' aria-current="page"' : "") + ">" + ico(p[3]) + "<b>" + p[1] + '</b><span class="main">' + p[5] + "</span></a>";
      }).join("") + '</nav><a class="btn btn--encre som-ajout" href="#/ajout">' + ico("ajout") + "Ajouter des cartes</a></div>";
    },
    ouvrir: function(parApp) {
      if (this.ouvert) return;
      this.ouvert = true;
      const el = $("#sommaire");
      el.innerHTML = this.html();
      el.classList.remove("part");
      el.hidden = false;
      $(".onglet--sommaire").setAttribute("aria-expanded", "true");
      poserVoile("menu", function() {
        poserQuery("menu", false);
      });
      verrou(true);
      if (parApp) {
        const a = el.querySelector(".intercalaire");
        if (a) a.focus({ preventScroll: true });
      }
    },
    fermer: function() {
      if (!this.ouvert) return;
      this.ouvert = false;
      const el = $("#sommaire");
      $(".onglet--sommaire").setAttribute("aria-expanded", "false");
      leverVoile("menu");
      verrou(false);
      if (reduit()) el.hidden = true;
      else {
        el.classList.add("part");
        setTimeout(function() {
          if (!Sommaire.ouvert) {
            el.hidden = true;
            el.classList.remove("part");
          }
        }, 280);
      }
    }
  };

  // themes/craft/vues/ajout.js
  var Ajout = {
    ouvert: false,
    ouvrir: function() {
      if (this.ouvert) return;
      this.ouvert = true;
      const el = $("#ajout");
      el.innerHTML = this.html();
      el.classList.remove("part");
      el.hidden = false;
      verrou(true);
      this.majLot();
      KB.lecteur.brancher({
        ajouter: function(c) {
          return Ajout.ajouter(c.index) ? void 0 : "plein";
        },
        retirer: function(c) {
          Ajout.regler(c.index, -1);
        },
        ligne: function(c) {
          return state.lot.find(function(x) {
            return x.index === c.index;
          });
        },
        valider: function() {
          Ajout.valider();
        }
      });
    },
    fermer: function() {
      if (!this.ouvert) return;
      this.ouvert = false;
      KB.lecteur.fermer();
      const el = $("#ajout");
      verrou(Sommaire.ouvert);
      if (reduit()) el.hidden = true;
      else {
        el.classList.add("part");
        setTimeout(function() {
          if (!Ajout.ouvert) {
            el.hidden = true;
            el.classList.remove("part");
          }
        }, 280);
      }
      rafraichir();
    },
    quitter: function() {
      if (state.ajoutDirect) {
        state.ajoutDirect = false;
        location.replace("#/" + (vueCle === "classeur" ? "classeur/" + state.page : vueCle.replace(/\/$/, "")));
      } else history.back();
    },
    html: function() {
      return '<div class="ajout-rabat"><div class="ajout-haut"><button class="fermer" type="button" data-action="fermer-ajout" aria-label="Fermer la pochette">' + ico("fermer") + '</button><div><h1>Ajouter des cartes</h1><span class="main">glissées dans la pochette, une par une</span></div></div></div><div class="ajout-corps"><div class="ajout-reglages"><span class="etiq">série : ' + esc(SERIE.name) + " (" + SERIE.code + ')</span><span class="etiq">date : ' + dateFr(TODAY, true) + '</span></div><label class="saisie-lab" for="champAjout">numéro ou nom de la carte</label><div class="saisie" data-kb-champ>' + ico("loupe") + '<input id="champAjout" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="' + esc(K.exemple + ", " + K.exempleIndex) + ' ou un nom" aria-describedby="aideAjout" aria-controls="suggestions"><button class="saisie-camera" type="button" data-kb="camera" aria-label="Lire une carte avec la caméra">' + ico("camera") + '</button></div><p class="saisie-aide" id="aideAjout" aria-live="polite">Entrée glisse la première suggestion dans le lot.</p><ul class="suggestions" id="suggestions" aria-label="Suggestions"></ul><div class="lot-tete"><h2 id="lotTitre">Le lot</h2><div class="crans" id="crans" aria-hidden="true"></div></div><ul class="lot" id="lot" aria-labelledby="lotTitre"></ul></div><div class="ajout-pied"><button class="btn btn--encre" type="button" data-action="valider" id="btnValider">' + ico("coche") + 'Valider le lot<small id="valTotal"></small></button></div>';
    },
    chercher: function(q) {
      q = q.trim();
      if (!q) return [];
      const m = q.match(/^0*(\d{1,3})\s*(?:\/\s*[A-Za-z0-9]*)?$/);
      if (m) {
        const n = +m[1], exact = byIndex.get(n);
        const autres = cards.filter(function(c) {
          return c.index !== n && String(c.index).indexOf(String(n)) === 0;
        });
        return [exact].concat(autres).filter(Boolean).slice(0, 5);
      }
      const nq = norm(q);
      return cards.filter(function(c) {
        return norm(c.name).indexOf(nq) >= 0;
      }).sort(function(a, b) {
        return (norm(b.name).indexOf(nq) === 0) - (norm(a.name).indexOf(nq) === 0) || a.index - b.index;
      }).slice(0, 5);
    },
    majSugg: function() {
      const champ = $("#champAjout"), l = this.chercher(champ.value);
      $("#suggestions").innerHTML = l.map(function(c, i) {
        const dans = state.lot.filter(function(x) {
          return x.index === c.index;
        })[0];
        return '<li><button class="sugg" type="button" data-ajoute="' + c.index + '" style="--r:' + (i % 2 ? 0.4 : -0.4) + 'deg"><img src="' + src(c) + '" alt=""><span><b>' + esc(c.name) + '</b><span class="typo">' + c.number + '</span></span><span class="sugg-etat">' + (dans ? "dans le lot ×" + dans.n : c.qty ? "déjà ×" + c.qty : "manquante !") + "</span></button></li>";
      }).join("");
      if (champ.value.trim() && !l.length) $("#aideAjout").textContent = "Aucune carte ne répond à « " + champ.value.trim() + " ».";
      else if (!KB.booster.plein(state.lot, "n")) $("#aideAjout").textContent = "Entrée glisse la première suggestion dans le lot.";
    },
    ajouter: function(index) {
      const l = state.lot;
      let i = -1;
      l.forEach(function(x, k) {
        if (x.index === index) i = k;
      });
      if (!KB.booster.accepte(l, "n", i < 0)) {
        $("#aideAjout").textContent = KB.booster.refus();
        return false;
      }
      if (i >= 0) {
        const x = l.splice(i, 1)[0];
        x.n = Math.min(99, x.n + 1);
        l.unshift(x);
      } else l.unshift({ index, n: 1 });
      state.derniere = index;
      state.anime = index;
      KB.effet("ajout");
      const champ = $("#champAjout");
      champ.value = "";
      this.majSugg();
      this.majLot();
      if (!KB.lecteur.actif()) champ.focus({ preventScroll: true });
      return true;
    },
    regler: function(index, delta) {
      const l = state.lot;
      let i = -1;
      l.forEach(function(x, k) {
        if (x.index === index) i = k;
      });
      if (i < 0) return;
      if (delta > 0 && !KB.booster.accepte(l, "n", false)) {
        $("#aideAjout").textContent = KB.booster.refus();
        return;
      }
      l[i].n += delta;
      if (l[i].n <= 0) l.splice(i, 1);
      else if (delta > 0) {
        const x = l.splice(i, 1)[0];
        l.unshift(x);
        state.derniere = index;
        state.anime = index;
      }
      this.majLot();
      this.majSugg();
    },
    majLot: function() {
      const l = state.lot;
      let total = 0;
      l.forEach(function(x) {
        total += x.n;
      });
      const charge = KB.booster.charge(l, "n"), max = KB.booster.max();
      $("#lotTitre").innerHTML = 'Le lot <span class="typo">' + charge + " / " + max + " " + KB.booster.unite(max) + "</span>";
      const nCrans = Math.min(10, max), pleins = charge ? Math.max(1, Math.round(charge / max * nCrans)) : 0;
      let crans = "";
      for (let k = 0; k < nCrans; k++) crans += '<i class="' + (k < pleins ? "p" : "") + '"></i>';
      $("#crans").innerHTML = crans;
      $("#lot").innerHTML = l.length ? l.map(function(x, k) {
        const c = byIndex.get(x.index);
        return '<li class="ligne' + (k === 0 ? " en-tete" : "") + (state.anime === x.index && k === 0 ? " neuve" : "") + '"><span class="ligne-img"><img src="' + src(c) + '" alt=""><i class="coins"></i></span><span class="ligne-txt"><b>' + esc(c.name) + '</b><span class="typo">' + c.number + '</span><span class="main">' + (c.qty ? "déjà ×" + c.qty + " → ×" + (c.qty + x.n) : "nouvelle au classeur !") + "</span>" + KB.lot.puce(x) + '</span><span class="compteur"><button class="bouton-couture" type="button" data-moins="' + c.index + '" aria-label="' + (x.n === 1 ? "Retirer " : "Un de moins : ") + esc(c.name) + '">' + ico("moins") + '</button><output aria-label="Quantité">' + x.n + '</output><button class="bouton-couture" type="button" data-plus="' + c.index + '" aria-label="Un de plus : ' + esc(c.name) + '">' + ico("plus") + "</button></span></li>";
      }).join("") : '<li class="lot-vide"><span class="lot-vide-cartes" aria-hidden="true"><i style="--r:-8deg"></i><i style="--r:3deg"></i><i style="--r:10deg"></i></span><span class="main">La pochette est vide. Tapez un numéro ou un nom : la carte glisse ici, la dernière toujours en haut.</span><span class="typo">' + KB.booster.max() + " " + KB.booster.unite(KB.booster.max()) + " au plus par lot</span></li>";
      state.anime = null;
      const b = $("#btnValider");
      b.disabled = !l.length;
      $("#valTotal").textContent = l.length ? " · +" + pluriel(total, "exemplaire", "exemplaires") : "";
    },
    valider: function() {
      const l = state.lot;
      if (!l.length) return;
      KB.ajouterLot(l.map(function(x) {
        return { index: x.index, qty: x.n, tirages: x.tirages };
      }));
      let total = 0, nouvelles = 0;
      l.slice().reverse().forEach(function(x) {
        const c = byIndex.get(x.index);
        if (!c.qty) {
          nouvelles++;
          c.firstAt = TODAY;
        }
        c.qty += x.n;
        c.lastAt = TODAY;
        c.seq = prochaineSeq();
        total += x.n;
      });
      state.lot = [];
      state.derniere = null;
      this.majLot();
      this.majSugg();
      billet("Lot validé : " + pluriel(total, "exemplaire ajouté", "exemplaires ajoutés") + (nouvelles ? ", dont " + pluriel(nouvelles, "nouvelle carte", "nouvelles cartes") : "") + ".");
    }
  };

  // themes/craft/routeur.js
  function routeur2() {
    const r = lire();
    if (!r) {
      location.replace("#/accueil");
      return;
    }
    if (r.nom === "ajout") {
      if (!vueCle) {
        state.ajoutDirect = true;
        afficherVue({ nom: "accueil", q: new URLSearchParams() }, false);
      }
      Ajout.ouvrir();
      synchroniser(r);
      return;
    }
    Ajout.fermer();
    const cle = r.nom === "classeur" ? "classeur" : r.nom + "/" + (r.carte || "");
    if (cle !== vueCle) afficherVue(r, vueCle !== null);
    else if (r.nom === "classeur" && r.page !== state.page) Classeur.tourner(r.page);
    synchroniser(r);
  }
  function afficherVue(r, anime) {
    poserVue(r.nom === "classeur" ? "classeur" : r.nom + "/" + (r.carte || ""), r.nom);
    if (r.nom === "classeur") state.page = r.page;
    const vue = $("#vue");
    vue.innerHTML = VUES[r.nom].html(r);
    if (VUES[r.nom].apres) VUES[r.nom].apres(r);
    window.scrollTo(0, 0);
    document.title = TITRES[r.nom] + " · Kibôtos — l’atelier papier";
    syncOnglets();
    if (anime && !reduit()) {
      feuilleter();
      vue.classList.remove("arrive");
      void vue.offsetWidth;
      vue.classList.add("arrive");
    }
  }
  function feuilleter() {
    const f = $("#feuilletage");
    f.classList.remove("joue");
    void f.offsetWidth;
    f.classList.add("joue");
    setTimeout(function() {
      f.classList.remove("joue");
    }, 720);
  }
  function synchroniser(r, parApp) {
    if (r.q.get("menu") === "1") Sommaire.ouvrir(parApp);
    else Sommaire.fermer();
    const feuille = r.nom === "classeur" && r.q.get("reglages") === "1" ? "reglages" : r.nom === "cartes" && r.q.get("filtres") === "1" ? "filtres" : null;
    Feuille.montrer(feuille, parApp);
  }
  brancherRouteur({ afficherVue, synchroniser });

  // themes/craft/vues/accueil.js
  function choixClasseur() {
    const ici = K.mesClasseurs.find(function(x) {
      return x.courant;
    }) || K.mesClasseurs[0];
    return '<button class="classeur-affiche carte-papier" type="button" data-kb="choisir-classeur" aria-haspopup="dialog"><span class="ca-dos" aria-hidden="true" style="background:' + ici.fond + ";color:" + ici.couverture.ink + '">' + esc(SERIE.code) + '</span><span class="ca-txt"><small class="main">classeur affiché' + (SERIE.accueil === K.niveau ? " · celui de l’accueil" : "") + "</small><b>" + esc(K.niveauTitre) + '</b></span><span class="ca-go">Changer' + ico("suiv") + "</span></button>";
  }
  VUES.accueil = {
    html: function() {
      const t = totaux(), but = KB.objectifs.actif(), ruban = rubanObjectif(false);
      const possedees = cards.filter(function(c) {
        return c.qty > 0;
      });
      const chere = possedees.slice().sort(function(a, b) {
        return b.price - a.price || a.index - b.index;
      })[0];
      const repetee = possedees.slice().sort(function(a, b) {
        return b.qty - a.qty || a.index - b.index;
      })[0];
      const derniere = possedees.slice().sort(function(a, b) {
        return (b.lastAt || "").localeCompare(a.lastAt || "") || b.seq - a.seq || b.index - a.index;
      })[0];
      const d = /* @__PURE__ */ new Date(TODAY + "T12:00:00");
      const tranches = KB.repartition(possedees);
      const hmax = Math.max.apply(null, [1].concat(tranches.map(function(x) {
        return x.n;
      })));
      let barres = "";
      tranches.forEach(function(x) {
        barres += '<li class="barre"><span class="barre-lab">' + x.court + ' ex.</span><span class="barre-piste"><span class="barre-tissu" style="--v:' + (x.n / hmax * 78).toFixed(1) + '%"></span><span class="barre-val">' + x.n + "</span></span></li>";
      });
      function polaroid(c, titre, val, r, wr, washi) {
        return '<a class="polaroid" href="#/carte/' + c.index + '" style="--r:' + r + "deg;--wr:" + wr + 'deg" aria-label="' + esc(titre + " : " + c.name + ", " + val) + '"><span class="washi washi--' + washi + '"></span><span class="polaroid-img"><img src="' + src(c) + '" alt="" loading="lazy"><i class="coins" style="--c:12px"></i></span><span class="main">' + titre + '</span><span class="polaroid-val">' + val + "</span></a>";
      }
      return '<header class="tete tete--accueil"><div class="marque"><span class="marque-ruban">Kibôtos</span><span class="marque-grec">ΚΙΒΩΤΟΣ</span></div><p class="date-tape">' + JOURS[d.getDay()] + " " + dateFr(TODAY) + "<br>" + d.getFullYear() + '</p></header><p class="main accroche">Mon carnet de collection — ' + esc(SERIE.name) + "</p>" + choixClasseur() + '<section class="bloc carte-papier canevas" aria-labelledby="tCanevas"><span class="washi washi--ciel"></span><span class="washi washi--corail"></span><div class="canevas-tete"><div>' + (ruban ? '<h2 class="vh" id="tCanevas">Avancement</h2>' + ruban : '<h2 class="etiq" id="tCanevas">cartes différentes</h2>') + '<p class="canevas-nombre"><b class="chiffre">' + but.owned + "</b><span>/ " + but.total + '</span></p></div><div class="pct-tampon" role="img" aria-label="Progression : ' + pct(but.pct) + '"><b>' + pct(but.pct) + "</b><small>FAITE</small></div></div>" + canevas() + '<div class="canevas-pied"><span class="main">' + (but.manque ? "encore " + but.manque + " à trouver" : "plus rien à trouver !") + '</span></div></section><section class="bloc tickets" aria-label="Compteurs"><a class="ticket" href="#/cartes" data-vue-lien="toutes" style="--t:var(--sauge);--r:-1deg"><b class="chiffre">' + int(t.qty) + '</b><span class="etiq">exemplaires</span><span class="main">doublons compris</span></a><a class="ticket" href="#/cartes" data-vue-lien="double" style="--t:var(--moutarde);--r:.8deg"><b class="chiffre">' + t.dupCards + '</b><span class="etiq">cartes en double</span><span class="main">détenues 2 fois et plus</span></a><a class="ticket" href="#/cartes" data-vue-lien="double" style="--t:var(--corail);--r:.6deg"><b class="chiffre">' + int(t.extra) + '</b><span class="etiq">exemplaires en trop</span><span class="main">au-delà du premier</span></a><a class="ticket" href="#/cartes" data-vue-lien="manquantes" style="--t:var(--lilas);--r:-.7deg"><b class="chiffre">' + but.manque + '</b><span class="etiq">' + (but.cle ? "à trouver" : "manquantes") + '</span><span class="main">à dénicher</span></a><div class="ticket ticket--large" style="--t:var(--bristol);--r:-.3deg"><div><b class="chiffre">' + eur(t.value) + '</b><span class="etiq">valeur</span></div><span class="main">la série complète vaudrait ' + eur(t.catValue) + '</span></div></section><p class="mots-fins">dont <b>' + t.singles + "</b> en un seul exemplaire et <b>" + t.dupCopies + "</b> exemplaires en double.</p>" + (chere ? '<section class="bloc" aria-labelledby="tPieces" style="margin-top:26px"><h2 class="titre-section" id="tPieces">Les pièces <span class="main">épinglées au carnet</span></h2><div class="pieces">' + polaroid(chere, "la plus chère", eur(chere.price), -2.2, -5, "corail") + polaroid(repetee, "la plus répétée", "×" + repetee.qty + " · " + esc(repetee.name), 1.6, 4, "sauge") + polaroid(derniere, "la dernière", dateFr(derniere.lastAt) + " · " + esc(derniere.name), -1, -3, "moutarde") + "</div></section>" : "") + '<section class="bloc carte-papier graph" aria-labelledby="tGraph" style="margin-top:28px"><span class="washi washi--lilas"></span><h2 class="titre-section" id="tGraph" style="font-size:19px">Combien d’exemplaires par carte</h2><ul class="barres">' + barres + '</ul><p class="graph-note">nombre de cartes détenues 1 fois, 2 fois…, groupées au-delà de 8 — total ' + t.distinct + " cartes différentes.</p></section>";
    }
  };
  function canevas() {
    const liste = KB.objectifs.cartes(), cols = 18, s = 16, n = liste.length, rows = Math.ceil(n / cols);
    const w = cols * s, h = rows * s, m = 3.4, fils = [], reflets = [];
    let croix = 0, demis = 0;
    liste.forEach(function(c, i) {
      if (!c.qty) return;
      const x = i % cols * s, y = Math.floor(i / cols) * s, j = (hasard(i) - 0.5) * 0.9, k = (hasard(i + 99) - 0.5) * 0.9;
      const demi = aTrouver(c);
      if (demi) demis++;
      else {
        croix++;
        fils.push("M" + (x + m + j) + " " + (y + m) + "L" + (x + s - m) + " " + (y + s - m + k));
      }
      fils.push("M" + (x + s - m + k) + " " + (y + m + j) + "L" + (x + m) + " " + (y + s - m));
      reflets.push("M" + (x + s - m + k - 0.6) + " " + (y + m + j + 0.9) + "L" + (x + m + 1.2) + " " + (y + s - m - 0.9));
    });
    return '<div class="canevas-toile"><svg viewBox="-2 -2 ' + (w + 4) + " " + (h + 4) + '" role="img" aria-label="Canevas brodé : ' + (croix + demis) + " cartes possédées sur " + n + (demis ? ", dont " + demis + " avec un tirage à trouver" : "") + ', une rangée par double page du classeur"><defs><pattern id="aida" width="' + s / 2 + '" height="' + s / 2 + '" patternUnits="userSpaceOnUse"><circle cx="' + s / 4 + '" cy="' + s / 4 + '" r=".95" fill="rgba(87,75,63,.38)"/></pattern></defs><rect x="0" y="0" width="' + w + '" height="' + h + '" fill="url(#aida)"/><path d="M' + w / 2 + " -2V" + (h + 2) + '" stroke="rgba(87,75,63,.45)" stroke-width="1" stroke-dasharray="3 3"/><path d="' + fils.join("") + '" fill="none" stroke="#b34a33" stroke-width="2.9" stroke-linecap="round"/><path d="' + reflets.join("") + '" fill="none" stroke="rgba(255,236,220,.55)" stroke-width=".8" stroke-linecap="round"/></svg></div><p class="legende-point"><span><i></i>une carte possédée</span>' + (demis ? '<span><i class="demi"></i>un tirage à trouver</span>' : "") + "</p>";
  }

  // themes/craft/vues/etagere.js
  var Etagere = {
    quoi: "classeurs",
    rayon: null,
    liste: [],
    carnets: {},
    html: function(quoi) {
      const B = KB.bibliotheque, series = quoi === "series", n = (series ? K.mesSeries : K.mesClasseurs).length, plusieurs = n > 1;
      if (!plusieurs) B.regler({ filtre: "tous", q: "" }, quoi);
      this.quoi = quoi;
      this.carnets = {};
      const q = B.etat().q;
      return '<header class="tete tete--etagere"><div id="etTitre"' + (q ? " hidden" : "") + '><h1 class="titre">' + TITRES[quoi] + '</h1><p class="main">' + esc(series ? pluriel(n, "série suivie", "séries suivies") : KB.texteClasseurs() || pluriel(n, "classeur", "classeurs")) + "</p></div>" + (plusieurs ? '<div class="recherche" id="etRecherche"' + (q ? "" : " hidden") + '><label class="vh" for="champEtagere">Chercher un classeur par titre, série ou code</label>' + ico("loupe") + '<input id="champEtagere" type="search" data-biblio-q inputmode="search" autocomplete="off" enterkeyhint="search" placeholder="un titre, un code…" value="' + esc(q) + '"></div><button class="btn btn-reglages carre" type="button" data-biblio-chercher aria-expanded="' + !!q + '" aria-label="' + (q ? "Fermer la recherche" : "Chercher un classeur") + '">' + ico(q ? "fermer" : "loupe") + "</button>" + KB.mur.bouton("btn btn-reglages carre", "ico-mur") : "") + "</header>" + (plusieurs ? '<div class="et-filtres" id="etFiltres" role="group" aria-label="Montrer">' + B.filtres(quoi).map(function(f) {
        return '<button class="et-filtre" type="button" data-biblio-filtre="' + f.cle + '" aria-pressed="' + f.actif + '">' + f.nom + " <small>" + f.n + "</small></button>";
      }).join("") + "</div>" : "") + '<section class="etagere" id="etagere" aria-label="' + TITRES[quoi] + '"><div class="rayon" id="rayon"></div><div class="et-vide"><span class="et-vide-carnets" aria-hidden="true"><i></i><i></i><i></i></span><p class="main" id="etVide" role="status"></p></div><div class="planche">' + (plusieurs ? '<button class="planche-tri" type="button" data-biblio-tri></button>' : "") + '</div></section><div class="et-gestes" id="etGestes"><button class="btn btn--encre" type="button">' + ico("classeur") + 'Ouvrir</button><button class="btn" type="button" aria-haspopup="dialog">' + ico("palette") + 'Couverture</button><button class="btn btn-coeur carre" type="button">' + ico("coeur") + "</button></div>";
    },
    apres: function() {
      const self = this;
      this.rayon = KB.rayon($("#rayon"), { memoire: this.quoi, centre: function(cle, livre) {
        self.presenter(cle, livre);
      } });
      this.ranger(false);
    },
    /** Le carnet du centre reçoit les trois gestes, et le seul arrêt du clavier dans le rayon. */
    presenter: function(cle, livre) {
      const c = this.liste.filter(function(x) {
        return x.cle === cle;
      })[0], n = c.id + ":" + (c.niveau || 1);
      const b = $("#etGestes").children, nom = c.titre + (c.sous ? ", " + c.sous : "");
      b[0].setAttribute("data-kb", livre.dataset.kb);
      b[0].setAttribute("aria-label", "Ouvrir " + nom);
      b[1].setAttribute("data-kb", "couverture:" + n);
      b[1].setAttribute("aria-label", "Couverture de " + nom);
      b[2].setAttribute("data-kb", "favori:" + cle);
      b[2].setAttribute("aria-label", "Favori : " + nom);
      b[2].setAttribute("aria-pressed", c.favori);
      const avant = $('.livre[tabindex="0"]'), auClavier = avant && avant === document.activeElement;
      if (avant) avant.tabIndex = -1;
      livre.tabIndex = 0;
      if (auClavier) livre.focus({ preventScroll: true });
    },
    /** Pose les carnets dans l'ordre : ceux qui restent glissent à leur place, les autres descendent sur la planche. */
    ranger: function(anime, versLeDebut) {
      const r = $("#rayon"), self = this, places = {};
      if (anime) $$(".livre", r).forEach(function(l) {
        places[l.dataset.kbLivre] = l.getBoundingClientRect().left;
      });
      this.liste = KB.bibliotheque.liste(this.quoi);
      r.textContent = "";
      this.liste.forEach(function(c) {
        r.appendChild(self.carnets[c.cle] || (self.carnets[c.cle] = carnet(c)));
      });
      this.rayon.maj();
      if (versLeDebut && this.liste.length) this.rayon.aller(this.liste[0].cle, "auto");
      $("#etagere").classList.toggle("est-vide", !this.liste.length);
      $("#etVide").textContent = this.liste.length ? "" : KB.bibliotheque.vide(this.quoi);
      const tri = $("[data-biblio-tri]");
      if (tri) tri.innerHTML = "<span>" + ico("trier") + "Tri : " + KB.bibliotheque.tris().filter(function(t) {
        return t.actif;
      })[0].nom + "</span>";
      if (!anime || reduit()) return;
      $$(".livre", r).forEach(function(l) {
        const x = l.getBoundingClientRect().left, d = places[l.dataset.kbLivre];
        if (x < -90 || x > window.innerWidth + 50) return;
        l.animate(
          d === void 0 ? { transform: ["translateY(-22px)", "none"], opacity: [0, 1] } : { transform: ["translateX(" + clamp(d - x, -260, 260) + "px)", "none"] },
          { duration: 360, easing: "cubic-bezier(.3,.7,.2,1)" }
        );
      });
    },
    regler: function(choix) {
      KB.bibliotheque.regler(choix, this.quoi);
      this.ranger(true);
      this.majFiltres();
    },
    trier: function() {
      const t = KB.bibliotheque.tris(), i = t.findIndex(function(x) {
        return x.actif;
      });
      KB.bibliotheque.regler({ tri: t[(i + 1) % t.length].cle }, this.quoi);
      this.ranger(true, true);
    },
    majFiltres: function() {
      KB.bibliotheque.filtres(this.quoi).forEach(function(f) {
        const b = $('[data-biblio-filtre="' + f.cle + '"]');
        if (b) {
          b.setAttribute("aria-pressed", f.actif);
          b.lastChild.textContent = f.n;
        }
      });
    },
    chercher: function(ouvert) {
      const b = $("[data-biblio-chercher]"), champ = $("#champEtagere");
      $("#etRecherche").hidden = !ouvert;
      $("#etTitre").hidden = ouvert;
      b.setAttribute("aria-expanded", ouvert);
      b.setAttribute("aria-label", ouvert ? "Fermer la recherche" : "Chercher un classeur");
      b.innerHTML = ico(ouvert ? "fermer" : "loupe");
      if (ouvert) {
        champ.focus();
        return;
      }
      b.focus({ preventScroll: true });
      if (champ.value) {
        champ.value = "";
        this.regler({ q: "" });
      }
    },
    /** Un cœur posé ou retiré : le carnet change, puis rejoint les favoris, en tête. */
    coeur: function(cle) {
      delete this.carnets[cle];
      this.ranger(true);
      this.majFiltres();
    }
  };
  function carnet(c) {
    const v = c.voir, g = c.cle.split("").reduce(function(h, x) {
      return (h * 31 + x.charCodeAt(0)) % 9973;
    }, 7);
    const fois = c.fois ? '<span class="fois">' + c.fois + "</span>" : "", signet = c.courant ? '<i class="signet"></i>' : "";
    const coeur = c.favori ? ico("coeur", "feutre") : "", p = '<b class="chiffre">' + pct(c.pct) + "</b>";
    const code = [v.code ? esc(c.code) : "", v.valeur ? KB.eur(c.valueEur || 0) : ""].filter(Boolean).join(" · ");
    const b = document.createElement("button");
    b.type = "button";
    b.tabIndex = -1;
    b.className = "livre" + (c.total && c.owned >= c.total ? " livre--fini" : "") + (c.objectif ? " livre--vise" : "");
    b.dataset.kbLivre = c.cle;
    b.dataset.kb = c.kb || "classeur:" + c.id + ":" + (c.niveau || 1);
    b.setAttribute("aria-label", KB.libelleClasseur(c));
    if (c.courant) b.setAttribute("aria-current", "true");
    b.style.cssText = "--fond:" + c.fond + ";--fil-c:" + c.couverture.accent + ";--p:" + c.pct + "%;--ep:" + (32 + Math.min(1, c.total / 200) * 7).toFixed(1) + "px;--format:" + (1 - g % 4 * 0.022).toFixed(3) + ";--biais:" + ((g % 7 - 3) * 0.28).toFixed(2) + "deg;--frise:var(--frise-" + (g % 3 + 1) + ")";
    b.innerHTML = '<span class="livre-pose"><span class="livre-tour"><span class="dos"><i class="couture"></i><span class="dos-titre"><b>' + esc(c.titre) + "</b>" + fois + "</span>" + (v.pourcentage ? '<span class="dos-pied">' + p + "</span>" : "") + coeur + signet + '</span><span class="couv"><i class="couv-frise"></i><span class="couv-titre"><b>' + esc(c.titre) + "</b>" + (c.sous ? '<span class="main">' + esc(c.sous) + "</span>" : "") + (code || fois ? '<span class="couv-code"><span class="typo">' + code + "</span>" + fois + "</span>" : "") + '</span><span class="couv-cote">' + (c.objectif ? '<span class="couv-objectif">' + esc(c.objectif.nom) + "</span>" : "") + (v.pourcentage ? p : "") + (v.cartes ? "<small>" + c.owned + " / " + c.total + "</small>" : "") + '<i class="metre"></i></span>' + coeur + signet + "</span></span></span>";
    return b;
  }
  VUES.series = { html: function() {
    return Etagere.html("series");
  }, apres: function() {
    Etagere.apres();
  } };
  VUES.classeurs = { html: function() {
    return Etagere.html("classeurs");
  }, apres: function() {
    Etagere.apres();
  } };

  // themes/craft/vues/cartes.js
  function tuile(c) {
    const leg = '<span class="tuile-leg"><span class="typo">' + pad3(c.index) + "</span><span>" + esc(c.name) + "</span></span>";
    if (c.qty > 0) {
      return '<a class="tuile" href="#/carte/' + c.index + '" aria-label="' + esc(c.name) + ", n° " + c.index + ", " + pluriel(c.qty, "exemplaire", "exemplaires") + ditManque(c) + '"><span class="tuile-img"><img src="' + src(c) + '" alt="" loading="lazy"><i class="coins" style="--c:12px"></i>' + languette(c) + "</span>" + (c.qty > 1 ? '<span class="pastille">×' + c.qty + "</span>" : "") + (c.favorites.length ? ico("coeur", "tuile-coeur") : "") + leg + "</a>";
    }
    return '<a class="tuile tuile--manquante" href="#/carte/' + c.index + '" aria-label="' + esc(c.name) + ", n° " + c.index + ', manquante"><span class="tuile-img"><img src="' + src(c) + '" alt="" loading="lazy"><span class="calque" style="--r:' + ((hasard(c.index) - 0.5) * 3).toFixed(1) + 'deg"><span class="main">à trouver</span></span></span>' + leg + "</a>";
  }
  function collesHTML() {
    const v = vuesFiltre().filter(function(x) {
      return x[0] === state.vue;
    })[0];
    const tri = TRIS.filter(function(x) {
      return x[0] === state.tri;
    })[0];
    const f = K.favorites.filter(function(x) {
      return x.id === state.fav;
    })[0];
    return '<span class="colle" style="--a:' + v[2] + ';--r:-2deg">' + v[1] + '</span><span class="colle colle--etiq" style="--r:1.5deg">' + tri[1] + " " + (state.sens === "asc" ? "↑" : "↓") + "</span>" + (f ? '<span class="colle" style="--a:' + pastel(f.color) + ';--r:-1deg">♥ ' + esc(f.name) + "</span>" : "");
  }
  function guirlandeHTML() {
    const t = totaux(), rot = [-3, 2.2, -1.8, 2.8];
    return vuesFiltre().map(function(v, i) {
      return '<button class="etiq-ficelle" type="button" data-vue="' + v[0] + '" aria-pressed="' + (state.vue === v[0]) + '" style="--r:' + rot[i] + 'deg"><span>' + v[1] + "</span><small>" + compteVue(v[0], t) + "</small></button>";
    }).join("");
  }
  VUES.cartes = {
    html: function() {
      const t = totaux();
      return '<header class="tete"><div><h1 class="titre">Mes cartes</h1><p class="main">' + t.distinct + " sur " + t.catalogue + " · " + int(t.qty) + ' exemplaires</p></div></header><div class="recherche"><label class="vh" for="champRecherche">Rechercher une carte par nom ou numéro</label>' + ico("loupe") + '<input id="champRecherche" type="search" inputmode="search" autocomplete="off" enterkeyhint="search" placeholder="un nom, ou ' + esc(K.exempleIndex + ", " + K.exemple) + '…" value="' + esc(state.q) + '"><button class="effacer" type="button" data-action="effacer" aria-label="Effacer la recherche"' + (state.q ? "" : " hidden") + ">" + ico("fermer") + '</button></div><div class="guirlande" id="guirlande" role="group" aria-label="Afficher">' + guirlandeHTML() + '</div><div class="barre-outils"><button class="btn btn-filtres" type="button" data-action="filtres" aria-expanded="false">' + ico("etiquette") + 'Trier · filtrer</button><div class="colles" id="colles" aria-label="Autocollants appliqués">' + collesHTML() + '</div></div><p class="compte" id="compte" aria-live="polite"></p><button class="btn lien-histo" type="button" data-kb="historique" aria-haspopup="dialog">' + ico("historique") + '<span>Historique <small>ajouts, échanges, ventes</small></span></button><div class="grille" id="grille"></div>';
    },
    apres: function() {
      majGrille();
    }
  };
  function majGrille() {
    const g = $("#grille");
    if (!g) return;
    const l = listeCartes();
    g.innerHTML = l.length ? l.map(tuile).join("") : '<div class="vide-etat" style="grid-column:1/-1"><p class="main">Rien dans ce tiroir.</p><p class="typo">Essayez une autre étiquette ou décollez les autocollants.</p></div>';
    $("#compte").textContent = pluriel(l.length, "carte", "cartes") + (state.q ? " pour « " + state.q + " »" : "");
    $("#colles").innerHTML = collesHTML();
    $("#guirlande").innerHTML = guirlandeHTML();
    const eff = $('[data-action="effacer"]');
    if (eff) eff.hidden = !state.q;
    if (Feuille.actuelle === "filtres") Feuille.rendre();
  }

  // themes/craft/vues/carte.js
  function batons(n) {
    let out = "";
    const g = Math.min(4, Math.ceil(n / 5));
    for (let i = 0; i < g; i++) {
      const k = Math.min(5, n - i * 5);
      let d = "";
      for (let j = 0; j < Math.min(k, 4); j++) d += "M" + (4 + j * 5) + " 3l" + ((hasard(i * 7 + j) - 0.5) * 1.4).toFixed(1) + " 13";
      if (k === 5) d += "M1 13 22 5";
      out += '<svg viewBox="0 0 26 18" aria-hidden="true"><path class="f" d="' + d + '"/></svg>';
    }
    return '<span class="batons">' + out + (n > 20 ? '<small class="batons-plus">…</small>' : "") + "</span>";
  }
  VUES.carte = {
    html: function(r) {
      const c = byIndex.get(r.carte), page = KB.objectifs.page(c.index);
      const coeur = !!FAV1 && c.favorites.indexOf(FAV1.id) >= 0;
      const arrivee = c.firstAt ? c.firstAt === c.lastAt ? dateFr(c.firstAt, true) : dateFr(c.firstAt) + " → " + dateFr(c.lastAt, true) : "—";
      return '<div class="fiche-barre"><a class="lien-retour" href="' + KB.retourFiche().hash + '" data-kb="retour">' + ico("retour") + esc(KB.retourFiche().libelle) + '</a><div class="fiche-nav">' + versVoisine(c, -1, "precedente", "Carte précédente", "prec") + versVoisine(c, 1, "suivante", "Carte suivante", "suiv") + '</div></div><div class="fiche-scene"><button class="fiche-carte' + (c.qty ? "" : " manquante") + '" type="button" data-action="loupe" aria-label="Voir ' + esc(c.name) + ' en grand"><span class="washi washi--sauge"></span><span class="washi washi--moutarde"></span><span class="tuile-img"><img src="' + src(c) + '" alt="' + esc(c.name) + ", carte n° " + c.number + '"></span>' + (c.qty > 1 ? '<span class="pastille">×' + c.qty + "</span>" : "") + (coeur ? ico("coeur", "coeur-colle") : "") + '</button></div><div class="fiche-actions"><button class="btn btn--encre" type="button" data-action="plus1">' + ico("plus") + 'Ajouter un exemplaire</button><button class="btn btn-coeur" type="button" data-action="favori" aria-pressed="' + coeur + '">' + ico("coeur") + "Favori</button></div>" + (c.qtyTotale || c.qty ? '<div class="fiche-actions"><button class="btn ceder" type="button" data-kb="ceder:' + c.index + '" aria-haspopup="dialog">' + ico("echanges") + "Échanger, donner, vendre…</button></div>" : "") + '<section class="herbier" aria-label="Fiche de la carte"><div class="herbier-tete"><h1>' + esc(c.name) + '</h1><p class="herbier-num">N° ' + c.number + '</p><span class="rarete">' + esc(c.rarity) + "</span></div><dl><dt>exemplaires</dt><dd>" + (c.qty ? '<span class="chiffre" style="font-size:20px">' + c.qty + "</span>" + batons(c.qty) : "aucun <small>— elle manque au classeur</small>") + "</dd>" + tiragesHTML(c) + "<dt>valeur</dt><dd>" + eur(c.price) + " <small>l’unité" + (c.qty > 1 ? " · " + eur(c.price * c.qty) + " les " + c.qty : "") + "</small></dd><dt>rareté</dt><dd>" + esc(c.rarity) + "</dd><dt>illustration</dt><dd>" + esc(c.illustrator) + "</dd><dt>arrivée</dt><dd>" + arrivee + '</dd><dt>favoris</dt><dd><div class="listes">' + K.favorites.map(function(f) {
        const on = c.favorites.indexOf(f.id) >= 0;
        return '<button class="liste" type="button" data-liste="' + f.id + '" aria-pressed="' + on + '" style="--l:' + pastel(f.color) + '">' + ico("coeur") + esc(f.name) + "</button>";
      }).join("") + "</div></dd></dl></section>" + (page ? '<p class="main note-fiche">Page ' + page + " du classeur, pochette " + KB.classeur.place(c).pochette + ".</p>" : "");
    }
  };
  function versVoisine(c, sens, cote, libelle, icone) {
    const v = KB.objectifs.voisine(c, sens);
    return v ? '<a class="btn" href="#/carte/' + v.index + '" data-kb-carte="' + cote + '" aria-label="' + libelle + ", n° " + v.index + '">' + ico(icone) + "</a>" : '<button class="btn" type="button" disabled aria-label="' + libelle + '">' + ico(icone) + "</button>";
  }
  function tiragesHTML(c) {
    const l = KB.objectifs.tirages(c);
    if (!l.length) return "";
    return '<dt>tirages</dt><dd><button class="tirages" type="button" data-kb="tirages:' + c.index + '" aria-haspopup="dialog">' + l.map(function(t) {
      return '<span class="tirage' + (t.manque ? " tirage--manque" : "") + '">' + esc(t.nom) + " <b>" + (t.n ? "×" + t.n : t.manque ? "à trouver" : "aucun") + "</b></span>";
    }).join("") + "</button></dd>";
  }

  // themes/craft/actions.js
  var GESTES = {
    sommaire: () => poserQuery("menu", !Sommaire.ouvert),
    "fermer-sommaire"() {
      poserQuery("menu", false);
      $(".onglet--sommaire").focus({ preventScroll: true });
    },
    reglages: () => poserQuery("reglages", true),
    filtres: () => poserQuery("filtres", Feuille.actuelle !== "filtres"),
    "fermer-feuille": () => poserQuery(Feuille.actuelle === "reglages" ? "reglages" : "filtres", false),
    prec: () => Classeur.tourner(state.page - 1),
    suiv: () => Classeur.tourner(state.page + 1),
    prochaine() {
      const pr = prochaineManquante();
      if (!pr) return;
      poserQuery("reglages", false);
      setTimeout(function() {
        Classeur.tourner(pr.page);
        billet("Page " + pr.page + " : il manque " + (pr.carte.qty ? "« " + KB.objectifs.manque(pr.carte).join(" », « ") + " » au" : "le") + " n° " + pr.carte.index + ", " + pr.carte.name + ".");
      }, reduit() ? 0 : 200);
    },
    sens() {
      state.sens = state.sens === "asc" ? "desc" : "asc";
      majGrille();
    },
    "tout-decoller"() {
      state.vue = "toutes";
      state.tri = "numero";
      state.sens = "asc";
      state.fav = null;
      majGrille();
    },
    effacer() {
      state.q = "";
      const ch = $("#champRecherche");
      ch.value = "";
      majGrille();
      ch.focus();
    },
    "plus1"() {
      const c = byIndex.get(+vueCle.split("/")[1]);
      KB.ajouterExemplaire(c);
      if (!c.qty) c.firstAt = TODAY;
      c.qty++;
      c.lastAt = TODAY;
      c.seq = prochaineSeq();
      rafraichir();
      billet("Un exemplaire de plus : " + c.name + " ×" + c.qty + ".");
    },
    favori() {
      if (FAV1) basculerListe(FAV1.id);
      else billet("Créez d’abord une liste de favoris dans la version complète.");
    },
    loupe() {
      const cc = byIndex.get(+vueCle.split("/")[1]), lv = $("#loupeVue");
      lv.innerHTML = '<img src="' + src(cc) + '" alt="' + esc(cc.name) + ', en grand"><button class="fermer" type="button" data-action="fermer-loupe" aria-label="Fermer la vue en grand">' + ico("fermer") + "</button>";
      lv.hidden = false;
      lv.querySelector(".fermer").focus();
    },
    "fermer-loupe": () => $("#loupeVue").hidden = true,
    "fermer-ajout": () => Ajout.quitter(),
    valider: () => Ajout.valider(),
    main(el) {
      const g = document.documentElement.dataset.main === "gauche" ? "droite" : "gauche";
      document.documentElement.dataset.main = g;
      try {
        localStorage.setItem("kibotos-craft-main", g);
      } catch (err) {
      }
      el.setAttribute("aria-checked", String(g === "gauche"));
      billet(g === "gauche" ? "Les onglets passent à gauche, sous le pouce gauche." : "Les onglets reviennent à droite.");
    }
  };
  document.addEventListener("click", function(e) {
    const el = e.target.closest("[data-action], [data-vue], [data-tri], [data-fav], [data-page], [data-ajoute], [data-plus], [data-moins], [data-liste], [data-secondaire], [data-vue-lien], [data-biblio-filtre], [data-biblio-tri], [data-biblio-chercher], .onglet[data-sec]");
    if (!el) return;
    if (el.matches(".onglet[data-sec]")) {
      el.classList.add("tire");
      setTimeout(function() {
        el.classList.remove("tire");
      }, 320);
      return;
    }
    if (el.dataset.vueLien) {
      state.vue = el.dataset.vueLien;
      state.fav = null;
      state.q = "";
      return;
    }
    if (el.dataset.vue) {
      state.vue = el.dataset.vue;
      majGrille();
      const tag = $('.etiq-ficelle[data-vue="' + state.vue + '"]');
      if (tag && !reduit()) tag.classList.add("balance");
      return;
    }
    if (el.dataset.tri) {
      if (state.tri !== el.dataset.tri) {
        state.tri = el.dataset.tri;
        state.sens = TRIS.filter(function(x) {
          return x[0] === state.tri;
        })[0][2];
      }
      majGrille();
      return;
    }
    if (el.dataset.fav) {
      state.fav = state.fav === el.dataset.fav ? null : el.dataset.fav;
      majGrille();
      return;
    }
    if (el.dataset.page) {
      const p = +el.dataset.page;
      poserQuery("reglages", false);
      setTimeout(function() {
        Classeur.tourner(p);
      }, reduit() ? 0 : 200);
      return;
    }
    if (el.dataset.ajoute) {
      Ajout.ajouter(+el.dataset.ajoute);
      return;
    }
    if (el.dataset.plus) {
      Ajout.regler(+el.dataset.plus, 1);
      return;
    }
    if (el.dataset.moins) {
      Ajout.regler(+el.dataset.moins, -1);
      return;
    }
    if (el.dataset.liste) {
      basculerListe(el.dataset.liste);
      return;
    }
    if (el.dataset.secondaire) {
      secondaire(el.dataset.secondaire);
      return;
    }
    if (el.dataset.biblioFiltre) {
      Etagere.regler({ filtre: el.dataset.biblioFiltre });
      return;
    }
    if (el.hasAttribute("data-biblio-tri")) {
      Etagere.trier();
      return;
    }
    if (el.hasAttribute("data-biblio-chercher")) {
      Etagere.chercher(el.getAttribute("aria-expanded") !== "true");
      return;
    }
    GESTES[el.dataset.action]?.(el, e);
  });
  function basculerListe(id) {
    const c = byIndex.get(+vueCle.split("/")[1]), i = c.favorites.indexOf(id);
    const f = K.favorites.filter(function(x) {
      return x.id === id;
    })[0];
    if (!KB.peutFavori(c)) return;
    KB.favori(c, id, i < 0);
    if (i >= 0) c.favorites.splice(i, 1);
    else c.favorites.push(id);
    rafraichir();
    billet((i >= 0 ? "Retirée de « " : "Épinglée dans « ") + f.name + " ».");
  }
  function secondaire(cle) {
    KB.aller(cle);
  }
  $("#loupeVue").addEventListener("click", function(e) {
    if (e.target === e.currentTarget) e.currentTarget.hidden = true;
  });
  document.addEventListener("input", function(e) {
    if (e.target.id === "champRecherche") {
      state.q = e.target.value;
      majGrille();
    }
    if (e.target.id === "champAjout") Ajout.majSugg();
    if (e.target.id === "champEtagere") Etagere.regler({ q: e.target.value });
  });
  document.addEventListener("change", function(e) {
    const r = e.target.dataset && e.target.dataset.reglage;
    if (!r) return;
    state[r] = e.target.checked;
    const E = Classeur.els();
    if (E) {
      E.dessus.innerHTML = Classeur.page(state.page);
      Classeur.frapper();
    }
  });
  document.addEventListener("keydown", function(e) {
    if (e.key === "Escape") {
      if (!$("#loupeVue").hidden) {
        $("#loupeVue").hidden = true;
        return;
      }
      if (Ajout.ouvert) {
        Ajout.quitter();
        return;
      }
      if (Sommaire.ouvert) {
        poserQuery("menu", false);
        return;
      }
      if (Feuille.actuelle) {
        poserQuery(Feuille.actuelle, false);
        return;
      }
    }
    if (e.target.id === "champEtagere" && e.key === "Escape") {
      Etagere.chercher(false);
      return;
    }
    if (e.target.id === "champAjout" && e.key === "Enter") {
      e.preventDefault();
      const b = $("#suggestions .sugg");
      if (b) Ajout.ajouter(+b.dataset.ajoute);
      return;
    }
    const champ = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    if (vueNom === "classeur" && !champ && !Sommaire.ouvert && !Ajout.ouvert && !e.altKey && !e.ctrlKey && !e.metaKey) {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        Classeur.tourner(state.page + 1);
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        Classeur.tourner(state.page - 1);
      }
    }
  });

  // themes/craft/index.js
  KB.bibliotheque.quandChange(function(cle) {
    if (vueNom === "classeurs" || vueNom === "series") Etagere.coeur(cle);
  });
  KB.objectifs.quandChange(function(x) {
    if (vueNom === "classeur") {
      Classeur.finir();
      Classeur.validerPage(x.page);
    }
    rafraichir();
  });
  window.addEventListener("hashchange", routeur2);
  window.addEventListener("resize", function() {
    if (Classeur.anim) Classeur.finir();
  });
  routeur2();
})();
