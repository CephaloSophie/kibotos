/* Assemblé depuis mobile/app/src/ par npm run mobile:assemble : ne pas modifier ici. */
(() => {
  // parties/livre/livre/pages.js
  var KB = window.KB;
  var C = KB.classeur;
  var esc = KB.esc;
  function retenue(c, filtre2) {
    if (filtre2 === "manquantes") return KB.objectifs.aTrouver(c);
    if (filtre2 === "doubles") return enTrop(c) > 0;
    return true;
  }
  function enTrop(c) {
    return KB.objectifs.enTrop(c);
  }
  function htmlPoche(poche, vue) {
    const c = C.carteEn(poche), filtre2 = vue.filtre;
    let cls = "po" + (vue.tenue(poche) ? " po--tenue" : "");
    const attr = ' data-poche="' + poche + '"';
    if (!c) return '<button type="button" class="' + cls + ' po--rien"' + attr + ' aria-label="Pochette vide">' + C.htmlAuTravers(poche) + "</button>";
    const n = c.qty, trop = enTrop(c), m = KB.objectifs.manque(c), tirage = c.tirage ? '<i class="po__tirage">' + esc(c.tirage.split(" (")[0]) + "</i>" : "";
    cls += n > 0 ? " po--la" : " po--manque";
    if (!retenue(c, filtre2)) cls += " po--efface";
    const dit = esc(c.name) + ", n° " + esc(c.number || c.index) + (c.tirage ? ", " + esc(c.tirage) : "") + (n > 0 ? ", " + n + (n > 1 ? " exemplaires" : " exemplaire") : ", manquante") + (m.length ? ", il manque : " + esc(m.join(", ")) : "");
    const badge = filtre2 === "doubles" && trop ? '<b class="po__n po__n--trop">+' + trop + "</b>" : n > 1 ? '<b class="po__n">×' + n + "</b>" : "";
    return '<button type="button" class="' + cls + '"' + attr + ' data-carte="' + c.index + '" aria-label="' + dit + '">' + (n > 0 ? '<img src="' + esc(c.image) + '" alt="" draggable="false" decoding="async">' : C.htmlAuTravers(poche) + '<span class="po__num">' + esc(String(c.number || c.index).split("/")[0]) + '</span><span class="po__nom">' + esc(c.name) + "</span>") + tirage + (m.length ? '<i class="po__reste" aria-hidden="true">+<span> ' + esc(m.length > 1 ? m.length : m[0].split(" (")[0]) + "</span></i>" : "") + badge + "</button>";
  }
  function elPage(p, cote, vue) {
    const b = C.reglages(), taille = b.rows * b.cols, e = C.etat(p);
    let h = "";
    for (let i = 0; i < taille; i += 1) h += htmlPoche((p - 1) * taille + i, vue);
    return KB.el('<section class="page page--' + cote + (e.statut === "complete" ? " page--complete" : "") + '" data-page="' + p + '" aria-label="' + esc(C.etiquette(p)) + " : " + e.garnies + " cartes sur " + e.cartes.length + '"><div class="page__poches">' + h + '</div><span class="page__pied"><i>' + C.tome(p).page + "</i></span></section>");
  }
  function elCarton(v, cote) {
    const s = window.KIBOTOS.series[0], t = v.tome, e = KB.objectifs.actif(), place = C.reglages().place;
    return KB.el('<section class="page page--carton page--' + cote + '" aria-hidden="true">' + (cote === "g" ? '<p class="carton__code">' + esc(s.code || "") + "</p><h2>" + esc(titre()) + "</h2><p>" + (C.tomes() > 1 ? "Tome " + t.tome + " sur " + C.tomes() + "<br>" : "") + e.owned + " sur " + e.total + (e.cle ? "<br>" + esc(e.nom) : "") + "</p>" + (place ? '<p class="carton__lieu">' + esc(place) + "</p>" : "") : "") + "</section>");
  }
  function titre() {
    const K = window.KIBOTOS, m = K.mesClasseurs.find(function(c) {
      return c.id === K.series[0].id && c.niveau === (K.niveau || 1);
    });
    return m ? m.titre : K.series[0].name;
  }
  function elEnvers() {
    return KB.el('<section class="page page--envers" aria-hidden="true"></section>');
  }

  // parties/livre/livre/bandes.js
  var KB2 = window.KB;
  var C2 = KB2.classeur;
  var esc2 = KB2.esc;
  var AIR_MIN = 66;
  function htmlBandes() {
    return '<div class="bande bande--titre" aria-hidden="true"><h2>' + esc2(titre()) + '</h2><p></p></div><div class="bande bande--fil" aria-hidden="true"><div class="fil"></div><p></p></div>';
  }
  function mesurerBandes(racine2, air) {
    racine2.toggleAttribute("data-air", air >= AIR_MIN);
    racine2.style.setProperty("--air", Math.floor(air) + "px");
  }
  function direBandes(racine2, ici2) {
    if (!racine2.hasAttribute("data-air")) return;
    const o = KB2.objectifs.actif(), t = C2.tome(ici2[0]), combien = { complete: 0, partielle: 0, vide: 0 }, fil = [];
    for (let p = t.premiere; p <= t.derniere; p += 1) {
      const s = C2.etat(p).statut;
      combien[s] += 1;
      fil.push('<i class="' + s + (ici2.indexOf(p) < 0 ? "" : " ici") + '"></i>');
    }
    const dit = function(n, un, plusieurs) {
      return n ? "<span>" + n + " " + (n > 1 ? plusieurs : un) + "</span>" : "";
    };
    racine2.querySelector(".bande--titre p").innerHTML = (o.cle ? esc2(o.nom) + " · " : "") + "<b>" + o.owned + "</b> sur " + o.total + " · <b>" + Math.floor(o.pct) + " %</b>";
    racine2.querySelector(".fil").innerHTML = fil.join("");
    racine2.querySelector(".fil").dataset.long = fil.length > 40 ? "" : "non";
    racine2.querySelector(".bande--fil p").innerHTML = dit(combien.complete, "page complète", "pages complètes") + dit(combien.partielle, "en cours", "en cours") + dit(combien.vide, "vide", "vides");
  }

  // parties/livre/livre/icones.js
  var ICONES = {
    fermer: '<path d="M6 6l12 12M18 6L6 18"/>',
    prec: '<path d="M15 5l-7 7 7 7"/>',
    suiv: '<path d="M9 5l7 7-7 7"/>',
    // Le téléphone tel qu'il sera : couché, ses deux pages ; debout, une seule.
    coucher: '<rect x="2.5" y="10" width="19" height="10.5" rx="2"/><path d="M12 10v10.5M5 6.6C8.6 2.7 15.4 2.7 19 6.6M19 6.6V3.2M19 6.6h-3.5"/>',
    redresser: '<rect x="4" y="3" width="10.5" height="18" rx="2"/><path d="M8 18h2.5M18 5c3.4 3.6 3.4 10.4 0 14M18 19h3.2M18 19v-3.4"/>',
    loupe: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/>',
    plan: '<rect x="4" y="4" width="6.5" height="7"/><rect x="13.5" y="4" width="6.5" height="7"/><rect x="4" y="13.5" width="6.5" height="7"/><rect x="13.5" y="13.5" width="6.5" height="7"/>',
    tout: '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>',
    manquantes: '<rect x="5" y="3.5" width="14" height="17" rx="2" stroke-dasharray="3 2.6"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.9.4-1.2.9-1.2 1.8M12 16.3v.1"/>',
    doubles: '<rect x="7.5" y="3.5" width="12" height="14.5" rx="2"/><path d="M16 21H6.5a2 2 0 0 1-2-2V7"/>',
    allerManque: '<path d="M4 12h10M10.5 7.5L15 12l-4.5 4.5"/><path d="M19.5 5v14" stroke-dasharray="2.6 2.4"/>',
    reglages: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    ranger: '<path d="M8 11V5.8a1.6 1.6 0 0 1 3.2 0V10m0-5.6a1.6 1.6 0 0 1 3.2 0V10m0-3.8a1.6 1.6 0 0 1 3.2 0V14c0 4-2.4 6.6-6 6.6-3 0-4.6-1.4-6-4l-2-3.8c-.8-1.6 1-2.8 2.2-1.6z"/>'
  };
  function ico(n) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONES[n] + "</svg>";
  }

  // parties/livre/livre/index.js
  var KB3 = window.KB;
  var C3 = KB3.classeur;
  var R = window.KBRegles;
  var esc3 = KB3.esc;
  var FILTRES = [{ cle: "tout", nom: "Tout" }, { cle: "manquantes", nom: "Manque" }, { cle: "doubles", nom: "En trop" }];
  var hote = null;
  var ombre = null;
  var racine = null;
  var moteur = null;
  var ici = null;
  var seul = false;
  var filtre = "tout";
  var $ = function(q) {
    return racine.querySelector(q);
  };
  function deux() {
    return racine.dataset.pages === "2";
  }
  function vueDe(p) {
    if (!deux()) return { d: p };
    const t = C3.tome(p), gauche = t.page % 2 ? p - 1 : p;
    return { g: gauche < t.premiere ? null : gauche, d: gauche + 1 > t.derniere ? null : gauche + 1, tome: t };
  }
  function pagesDe(v) {
    return [v.g, v.d].filter(Boolean);
  }
  function voisine(v, sens) {
    const ps = pagesDe(v), p = sens > 0 ? ps[ps.length - 1] + 1 : ps[0] - 1;
    return p < 1 || p > C3.pages() ? null : vueDe(p);
  }
  function enMain(poche) {
    return racine.dataset.ranger !== void 0 && window.KBLivreRanger.tient(poche);
  }
  function elCote(v, cote) {
    const p = v[cote];
    return p ? elPage(p, deux() ? cote : "seule", { filtre, tenue: enMain }) : deux() ? elCarton(v, cote) : KB3.el("<span></span>");
  }
  function remplir(cote, el) {
    const z = $(".cote--" + cote);
    z.replaceChildren(el);
  }
  function dessiner() {
    if (deux()) remplir("g", elCote(ici, "g"));
    else $(".cote--g").replaceChildren();
    remplir("d", elCote(ici, "d"));
    dire();
    precharger();
  }
  function precharger() {
    [1, -1].forEach(function(sens) {
      const v = voisine(ici, sens);
      if (v) pagesDe(v).forEach(function(p) {
        C3.cartes(p).forEach(function(c) {
          if (c.qty > 0) new Image().src = c.image;
        });
      });
    });
  }
  function dire() {
    const ps = pagesDe(ici), t = C3.tome(ps[0]), dernier = C3.tome(ps[ps.length - 1]).page, n = t.derniere - t.premiere + 1;
    $(".rep__pages").textContent = ps.length > 1 ? t.page + " – " + dernier : t.page;
    $(".rep__sur").textContent = "sur " + n;
    direBandes(racine, ps);
    $(".rep__tome").textContent = C3.tomes() > 1 ? "Tome " + t.tome : "";
    const reste = ps.reduce(function(x, p) {
      return x + C3.cartes(p).filter(filtre === "doubles" ? enTrop : KB3.objectifs.aTrouver).length;
    }, 0);
    $(".rep__reste").textContent = filtre === "doubles" ? reste + " en trop" : reste ? reste + " à trouver" : "complète";
    $('[data-act="prec"]').disabled = !voisine(ici, -1);
    $('[data-act="suiv"]').disabled = !voisine(ici, 1);
    const f = FILTRES.find(function(x) {
      return x.cle === filtre;
    }), bf = $('[data-act="filtre"]');
    bf.innerHTML = ico(f.cle) + "<span>" + f.nom + "</span>";
    bf.setAttribute("aria-label", "Cartes montrées : " + { tout: "toutes", manquantes: "celles qui manquent", doubles: "celles en trop" }[filtre] + ". Changer");
    bf.classList.toggle("bt--actif", filtre !== "tout");
    const saut = $('[data-act="saut"]');
    saut.setAttribute("aria-label", filtre === "doubles" ? "Aller à la prochaine page qui a des cartes en trop" : "Aller à la prochaine page qui a une carte à trouver");
    saut.lastChild.textContent = filtre === "doubles" ? "En trop" : "À trouver";
    saut.disabled = !prochaine();
    const tourne = $('[data-act="pose"]');
    tourne.setAttribute("aria-label", KB3.pose.couche() ? "Une page, téléphone debout" : "Deux pages, téléphone couché");
    tourne.innerHTML = ico(KB3.pose.couche() ? "redresser" : "coucher");
    tourne.classList.toggle("bt--invite", KB3.pose.invite());
    const hash = "#/classeur/" + ps[0];
    if (/^#\/classeur(\/|$|\?)/.test(location.hash) && location.hash !== hash) history.replaceState(history.state, "", hash);
  }
  function prochaine() {
    const ps = pagesDe(ici), n = C3.pages(), dernier = ps[ps.length - 1];
    for (let k = 1; k <= n; k += 1) {
      const p = (dernier - 1 + k) % n + 1;
      if (ps.indexOf(p) < 0 && C3.cartes(p).some(filtre === "doubles" ? enTrop : KB3.objectifs.aTrouver)) return p;
    }
    return null;
  }
  function avance(sens) {
    const v = voisine(ici, sens);
    if (!v) return null;
    const avant = ici;
    let faces;
    if (!deux()) faces = { recto: elCote(sens > 0 ? avant : v, "d"), verso: elEnvers() };
    else faces = sens > 0 ? { recto: elCote(avant, "d"), verso: elCote(v, "g") } : { recto: elCote(v, "d"), verso: elCote(avant, "g") };
    if (!deux()) remplir("d", elCote(sens > 0 ? v : avant, "d"));
    else if (sens > 0) remplir("d", elCote(v, "d"));
    else remplir("g", elCote(v, "g"));
    KB3.effet("page");
    prochaineVue = v;
    return faces;
  }
  var prochaineVue = null;
  var apres = null;
  function fini(sens) {
    if (sens) ici = prochaineVue;
    prochaineVue = null;
    dessiner();
    if (apres) {
      const f = apres;
      apres = null;
      f();
    }
  }
  function allerA(p, puis) {
    const cible = vueDe(Math.max(1, Math.min(C3.pages(), p)));
    moteur.vueEntiere();
    if (cible.g === ici.g && cible.d === ici.d) {
      if (puis) puis();
      return;
    }
    const sens = pagesDe(cible)[0] > pagesDe(ici)[0] ? 1 : -1;
    let v = ici, pas = 0;
    while (v && !(v.g === cible.g && v.d === cible.d) && pas < 60) {
      v = voisine(v, sens);
      pas += 1;
    }
    const montrees = Math.min(pas, 4);
    (function suite(reste) {
      if (reste === 1) {
        ici = voisine(cible, -sens) || ici;
        apres = puis;
        moteur.tourner(sens);
        return;
      }
      apres = function() {
        suite(reste - 1);
      };
      moteur.tourner(sens, 150);
    })(Math.max(1, montrees));
  }
  function montrer(poche) {
    const b = C3.reglages();
    if (filtre !== "tout") {
      filtre = "tout";
      dessiner();
    }
    allerA(Math.floor(poche / (b.rows * b.cols)) + 1, function() {
      const el = $('[data-poche="' + poche + '"]');
      if (el) {
        el.classList.add("po--trouvee");
        setTimeout(function() {
          el.classList.remove("po--trouvee");
        }, 2400);
      }
      KB3.vibrer(18);
    });
  }
  function nombre(v) {
    return parseFloat(getComputedStyle(racine).getPropertyValue(v)) || 0;
  }
  function mesurer() {
    if (!racine) return;
    const tourne = KB3.pose.aTourner(), L = tourne ? window.innerHeight : window.innerWidth, H = tourne ? window.innerWidth : window.innerHeight;
    const pages = KB3.pose.couche() ? 2 : 1;
    KB3.tourner(tourne, L, H);
    ["width", "height", "transform"].forEach(function(k) {
      racine.style.removeProperty(k);
    });
    if (tourne) {
      racine.style.width = L + "px";
      racine.style.height = H + "px";
      racine.style.transform = KB3.pose.tourne(L, H);
    }
    racine.dataset.pose = L > H ? "couche" : "debout";
    KB3.barres(L <= H);
    if (racine.dataset.pages !== String(pages)) {
      racine.dataset.pages = pages;
      if (ici) ici = vueDe(pagesDe(ici)[0]);
    }
    const scene = $(".scene"), b = C3.reglages();
    const marge = nombre("--marge"), jeu = nombre("--jeu"), bord = nombre("--bord-couv"), reliure = pages === 2 ? nombre("--reliure") : 0;
    const l = (scene.clientWidth - 12 - 2 * bord - reliure) / pages - 2 * marge - (b.cols - 1) * jeu;
    const pied = pages === 2 ? marge : nombre("--pied"), bords = 2 * bord + marge + pied + (b.rows - 1) * jeu;
    const h = scene.clientHeight - 12 - bords;
    const cw = Math.max(16, Math.min(l / b.cols, h / b.rows * 63 / 88));
    racine.style.setProperty("--cw", cw.toFixed(2) + "px");
    racine.toggleAttribute("data-serre", cw < 74);
    racine.toggleAttribute("data-petit", cw < 100);
    racine.style.setProperty("--cols", b.cols);
    mesurerBandes(racine, pages === 2 ? 0 : (scene.clientHeight - bords - cw * 88 / 63 * b.rows) / 2);
  }
  function remesurer() {
    if (!racine) return;
    if (seul && !KB3.pose.couche()) {
      fermer();
      return;
    }
    moteur.conclure();
    mesurer();
    moteur.vueEntiere();
    dessiner();
  }
  function monter() {
    hote = document.createElement("div");
    hote.id = "kb-livre";
    hote.style.cssText = "position:fixed;inset:0;z-index:2147482000";
    ombre = hote.attachShadow({ mode: "open" });
    ombre.innerHTML = '<link rel="stylesheet" href="' + KB3.racine + 'kb/livre/livre.css"><link rel="stylesheet" href="' + KB3.racine + "themes/" + KB3.themeCourant() + '/livre.css"><style>' + C3.style + "</style>";
    const b = C3.reglages(), K = window.KIBOTOS, m = K.mesClasseurs.find(function(c) {
      return c.id === K.series[0].id && c.niveau === (K.niveau || 1);
    });
    const bt = function(act, icone, nom, aide) {
      return '<button type="button" class="bt bt--' + act + '" data-act="' + act + '"' + (aide ? ' aria-label="' + aide + '"' : "") + ">" + ico(icone) + (nom ? "<span>" + nom + "</span>" : "") + "</button>";
    };
    racine = KB3.el('<div class="livre livre--' + KB3.themeCourant() + '" lang="fr" role="dialog" aria-modal="true" aria-label="Le classeur ' + esc3(titre()) + '"><div class="decor" aria-hidden="true"></div>' + htmlBandes() + '<div class="scene"><div class="album" data-reliure="' + (b.binding || "auto") + '"><div class="cote cote--g"></div><div class="reliure" aria-hidden="true">' + "<i></i>".repeat(b.rows > 3 ? 4 : 3) + '</div><div class="cote cote--d"></div></div></div><div class="rail rail--a">' + bt("fermer", "fermer", "", "Fermer le grand classeur") + bt("filtre", "tout", "Tout") + bt("prec", "prec", "", "Page précédente") + bt("trouver", "loupe", "Trouver") + bt("plan", "plan", "Pages") + '</div><div class="rail rail--b">' + bt("pose", "coucher", "", "Deux pages, téléphone couché") + '<p class="rep" aria-live="polite"><span class="rep__tome"></span><b class="rep__pages"></b><span class="rep__sur"></span><span class="rep__reste"></span></p>' + bt("suiv", "suiv", "", "Page suivante") + bt("saut", "allerManque", "Suivante") + bt("plus", "reglages", "Régler") + '</div><div class="avant" hidden></div></div>');
    if (m) racine.style.setProperty("--couverture", m.fond);
    if (m) racine.style.setProperty("--couverture-encre", m.couverture.ink);
    if (b.pageColor) {
      racine.style.setProperty("--page", b.pageColor);
      racine.style.setProperty("--page-encre", R.inkOn(b.pageColor));
      racine.dataset.teinte = R.inkOn(b.pageColor) === "#ffffff" ? "sombre" : "claire";
    }
    ombre.appendChild(racine);
    moteur = window.KBLivreTourner($(".scene"), $(".album"), {
      avance,
      fini,
      deux,
      point: KB3.pose.point,
      duree: function() {
        return nombre("--duree") || 520;
      },
      pas: function() {
        return nombre("--pas");
      },
      presse: function() {
        return racine.dataset.ranger !== void 0;
      },
      toucher,
      appui: function(el, p) {
        window.KBLivreRanger.prendre(Number(el.dataset.poche), p);
      },
      porter: function(p, e) {
        window.KBLivreRanger.porter(p, e);
      },
      deposer: function(e, bouge) {
        window.KBLivreRanger.deposer(e, bouge);
      },
      vide: function() {
        racine.toggleAttribute("data-nu");
      }
    });
    racine.addEventListener("click", function(e) {
      const b2 = e.target.closest("[data-act]");
      if (b2) agir(b2.dataset.act, b2);
    });
    $(".scene").addEventListener("click", function(e) {
      if (e.detail === 0) {
        const po = e.target.closest("[data-poche]");
        if (po) toucher(po);
      }
    });
  }
  function toucher(el) {
    const poche = Number(el.dataset.poche);
    if (racine.dataset.ranger !== void 0) window.KBLivreRanger.toucher(poche);
    else if (el.dataset.carte) window.KBLivreCarte.ouvrir(poche, el);
  }
  function agir(act, el) {
    if (act === "fermer") fermer();
    else if (act === "prec") moteur.tourner(-1);
    else if (act === "suiv") moteur.tourner(1);
    else if (act === "pose") {
      seul = false;
      KB3.pose.basculer();
      retenir();
    } else if (act === "saut") {
      const p = prochaine();
      if (p) allerA(p);
    } else if (act === "filtre") filtrer(FILTRES[(FILTRES.findIndex(function(f) {
      return f.cle === filtre;
    }) + 1) % FILTRES.length].cle);
    else if (act === "trouver") window.KBLivreVolets.trouver();
    else if (act === "plan") window.KBLivreVolets.plan();
    else if (act === "plus") window.KBLivreVolets.plus();
    else if (act.indexOf("ranger-") === 0) window.KBLivreRanger.agir(act.slice(7), el);
    else if (act.indexOf("carte-") === 0) window.KBLivreCarte.agir(act.slice(6), el);
    else if (act.indexOf("volet-") === 0) window.KBLivreVolets.agir(act.slice(6), el);
  }
  function filtrer(f) {
    filtre = f;
    KB3.vibrer(8);
    dessiner();
  }
  function clavier(e) {
    if (!racine || e.target.closest && e.target.closest("input")) return;
    if (document.querySelector("#kb-systeme") && KB3.feuilleOuverte()) return;
    const carte = window.KBLivreCarte.ouverte();
    if (e.key === "Escape") {
      e.preventDefault();
      retour();
    } else if (e.key === "ArrowRight") {
      if (carte) window.KBLivreCarte.voisine(1);
      else moteur.tourner(1);
    } else if (e.key === "ArrowLeft") {
      if (carte) window.KBLivreCarte.voisine(-1);
      else moteur.tourner(-1);
    } else return;
    e.stopPropagation();
  }
  function ouvrir(options) {
    if (racine) return;
    options = options || {};
    seul = !!options.seul;
    filtre = "tout";
    monter();
    document.documentElement.appendChild(hote);
    KB3.pose.suivre(true);
    KB3.pose.commencer(options.pose);
    retenir();
    mesurer();
    const m = location.hash.match(/^#\/classeur\/(\d+)/);
    ici = vueDe(Math.max(1, Math.min(C3.pages(), options.page || (m ? Number(m[1]) : 1))));
    dessiner();
    const liens = [].slice.call(ombre.querySelectorAll("link"));
    let restent = liens.length;
    liens.forEach(function(l) {
      l.onload = l.onerror = function() {
        restent -= 1;
        if (!restent && racine) {
          remesurerApresStyle();
          racine.classList.add("livre--pret");
          if (options.ranger) window.KBLivreRanger.commencer();
        }
      };
    });
    document.addEventListener("keydown", clavier, true);
    hote.tabIndex = -1;
    hote.focus({ preventScroll: true });
  }
  function remesurerApresStyle() {
    mesurer();
    dessiner();
  }
  function retenir() {
    try {
      sessionStorage.setItem("kb.livre", JSON.stringify({ seul, pose: KB3.pose.couche() ? "couche" : "debout" }));
    } catch (e) {
    }
  }
  function fermer() {
    if (!racine) return false;
    try {
      sessionStorage.removeItem("kb.livre");
    } catch (e) {
    }
    KB3.pose.ferme();
    const p = pagesDe(ici)[0];
    document.removeEventListener("keydown", clavier, true);
    moteur.conclure();
    KB3.pose.suivre(false);
    KB3.tourner(0);
    KB3.barres(true);
    hote.remove();
    hote = ombre = racine = moteur = null;
    if (/^#\/classeur(\/|$|\?)/.test(location.hash)) history.replaceState(history.state, "", "#/classeur/" + p);
    KB3.redessinerTheme("livre", p);
    return true;
  }
  function retour() {
    if (!racine) return false;
    if (window.KBLivreCarte.fermer() || window.KBLivreVolets.fermer() || window.KBLivreRanger.finir()) return true;
    if (moteur.agrandie()) {
      moteur.vueEntiere();
      return true;
    }
    return fermer();
  }
  KB3.pose.quandChange(function() {
    if (racine) remesurer();
  });
  window.KBLivre = {
    ouvrir,
    fermer,
    retour,
    ouvert: function() {
      return !!racine;
    },
    // Pour ses autres pièces.
    racine: function() {
      return racine;
    },
    avant: function() {
      return $(".avant");
    },
    icone: ico,
    dessiner,
    allerA,
    montrer,
    pages: function() {
      return pagesDe(ici);
    },
    enTrop,
    filtrer,
    filtre: function() {
      return filtre;
    },
    sous: function(e) {
      const n = ombre.elementFromPoint(e.clientX, e.clientY);
      return n && n.closest ? n.closest("[data-poche]") : null;
    },
    tourner: function(sens) {
      return moteur.tourner(sens);
    },
    /** Suivre une carte en main : le classeur, derrière, est déjà à sa page. */
    suivre: function(p) {
      if (pagesDe(ici).indexOf(p) < 0) {
        ici = vueDe(p);
        dessiner();
      }
    }
  };
})();
