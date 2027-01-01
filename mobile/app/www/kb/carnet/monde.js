/* Assemblé depuis mobile/app/src/ par npm run mobile:assemble : ne pas modifier ici. */
(() => {
  // parties/carnet/monde.js
  var KB = window.KB;
  var BASE = "kibotos-carnet";
  var MARQUE = "kb.carnet";
  var PAR_LOT = 40;
  var FRAIS_MS = 15e3;
  var COLONNES = ["index", "number", "name", "image", "priceEur", "pocket", "quantity", "held", "wanted", "printings", "spare", "spares"];
  function Carte(serie, rangee) {
    this.serie = serie;
    this.r = rangee;
  }
  [["index", 0], ["number", ""], ["name", ""], ["_image", ""], ["price", 0], ["pocket", 0], ["qty", 0], ["held", null], ["wanted", 0], ["printings", null], ["spare", 0], ["spares", null]].forEach(function(x, i) {
    Object.defineProperty(Carte.prototype, x[0], { get: function() {
      return this.r[i] || x[1];
    } });
  });
  Object.defineProperty(Carte.prototype, "id", { get: function() {
    return this.serie.id + ":" + this.r[0];
  } });
  Object.defineProperty(Carte.prototype, "image", { get: function() {
    return KB.urlImage(this._image);
  } });
  function lieu(c) {
    const s = c.serie;
    if (!c.pocket || !s.pockets) return null;
    const page = Math.floor((c.pocket - 1) / s.pockets) + 1, t = window.KBRegles.volumeOf(page, s.volumePages || page);
    return { page: t.page, absolue: page, pochette: (c.pocket - 1) % s.pockets + 1, tome: s.volumes > 1 ? t.volume : null };
  }
  function texteLieu(c) {
    const l = lieu(c);
    if (!l) return c.serie.place || "";
    return (l.tome ? "Tome " + l.tome + " · " : "") + "page " + l.page + ", pochette " + l.pochette + (c.serie.place ? " · " + c.serie.place : "");
  }
  function promettre(requete) {
    return new Promise(function(ok, ko) {
      requete.onsuccess = function() {
        ok(requete.result);
      };
      requete.onerror = function() {
        ko(requete.error);
      };
    });
  }
  var ouverture = null;
  function ouvrirBase() {
    if (!ouverture) {
      ouverture = new Promise(function(ok) {
        let r;
        try {
          r = indexedDB.open(BASE, 1);
        } catch (e) {
          ok(null);
          return;
        }
        r.onupgradeneeded = function() {
          r.result.createObjectStore("meta");
          r.result.createObjectStore("series");
        };
        r.onsuccess = function() {
          ok(r.result);
        };
        r.onerror = r.onblocked = function() {
          ok(null);
        };
      });
    }
    return ouverture;
  }
  function lireGarde() {
    const vide = { compte: null, date: null, sommaire: null, cartes: /* @__PURE__ */ new Map() };
    return ouvrirBase().then(function(db) {
      if (!db) return vide;
      const tx = db.transaction(["meta", "series"]), meta = tx.objectStore("meta"), series = tx.objectStore("series");
      return Promise.all([promettre(meta.get("compte")), promettre(meta.get("date")), promettre(meta.get("sommaire")), promettre(series.getAllKeys()), promettre(series.getAll())]).then(function(r) {
        return { compte: r[0] || null, date: r[1] || null, sommaire: r[2] || null, cartes: new Map(r[3].map(function(id, i) {
          return [id, r[4][i]];
        })) };
      });
    }).catch(function() {
      return vide;
    });
  }
  function garder(g, recues, parties, tout) {
    return ouvrirBase().then(function(db) {
      if (!db) return;
      const tx = db.transaction(["meta", "series"], "readwrite"), meta = tx.objectStore("meta"), series = tx.objectStore("series");
      if (tout) series.clear();
      parties.forEach(function(id) {
        series.delete(id);
      });
      recues.forEach(function(id) {
        series.put(g.cartes.get(id), id);
      });
      meta.put(g.compte, "compte");
      meta.put(g.date, "date");
      meta.put(g.sommaire, "sommaire");
      return new Promise(function(ok) {
        tx.oncomplete = function() {
          try {
            localStorage.setItem(MARQUE, "1");
          } catch (e) {
          }
          ok();
        };
        tx.onerror = tx.onabort = ok;
      });
    }).catch(function() {
    });
  }
  var memoire = null;
  function composer(g, etat) {
    const series = (g.sommaire || []).map(function(s) {
      const d = g.cartes.get(s.id) || {};
      const serie = Object.assign({}, s, { titre: s.alias || s.name, pockets: d.pockets || 0, volumePages: d.volumePages || 0, volumes: d.volumes || 1 });
      serie.cartes = (d.cards || []).map(function(r) {
        return new Carte(serie, r);
      });
      return serie;
    });
    let toutes = null;
    return {
      series,
      date: g.date,
      horsLigne: !!etat.horsLigne,
      complet: !!etat.complet,
      cartes: function() {
        return toutes || (toutes = [].concat.apply([], series.map(function(s) {
          return s.cartes;
        })));
      },
      carte: function(serieId, index) {
        const s = series.find(function(x) {
          return x.id === String(serieId);
        });
        return s && s.cartes.find(function(c) {
          return c.index === Number(index);
        }) || null;
      }
    };
  }
  function ranger(donnees, columns) {
    const places = COLONNES.map(function(nom) {
      return columns.indexOf(nom);
    });
    const pareil = places.every(function(p, i) {
      return p === i;
    });
    return donnees.map(function(d) {
      return {
        id: String(d.id),
        stamp: d.stamp,
        pockets: d.pockets,
        volumePages: d.volumePages,
        volumes: d.volumes,
        cards: pareil ? d.cards : d.cards.map(function(r) {
          return places.map(function(p) {
            return r[p] || 0;
          });
        })
      };
    });
  }
  function synchroniser(g, avance) {
    return KB.requete("/tradebook", { toutes: true }).then(function(r) {
      const compte = KB.compte(), autre = g.compte !== compte;
      if (autre) {
        g.cartes = /* @__PURE__ */ new Map();
        g.compte = compte;
      }
      g.sommaire = r.data.map(function(s) {
        return Object.assign(s, { id: String(s.id) });
      });
      const ids = new Set(g.sommaire.map(function(s) {
        return s.id;
      }));
      const parties = Array.from(g.cartes.keys()).filter(function(id) {
        return !ids.has(id);
      });
      parties.forEach(function(id) {
        g.cartes.delete(id);
      });
      const a = g.sommaire.filter(function(s) {
        const d = g.cartes.get(s.id);
        return !d || d.stamp !== s.stamp;
      }).map(function(s) {
        return s.id;
      });
      const recues = [], total = a.length;
      function suite() {
        if (!a.length) return Promise.resolve();
        return KB.requete("/tradebook/cards?series=" + a.splice(0, PAR_LOT).join(","), { toutes: true }).then(function(x) {
          ranger(x.data, x.columns).forEach(function(d) {
            g.cartes.set(d.id, d);
            recues.push(d.id);
          });
          if (avance) avance((total - a.length) / total);
          return suite();
        });
      }
      return suite().then(function() {
        g.date = Date.now();
        garder(g, recues, parties, autre);
        return g;
      });
    });
  }
  var enCours = null;
  function charger(options) {
    options = options || {};
    if (memoire && !options.neuf && Date.now() - memoire.lu < FRAIS_MS) return Promise.resolve(memoire.monde);
    const lue = memoire ? Promise.resolve(memoire.g) : lireGarde();
    return lue.then(function(g) {
      const aMoi = g.sommaire && (!KB.compte() || g.compte === KB.compte());
      if (aMoi && options.provisoire) options.provisoire(memoire ? memoire.monde : composer(g, {}));
      if (!enCours) {
        enCours = synchroniser(g, function(part) {
          if (options.avance) options.avance(part);
        }).then(function() {
          memoire = { g, lu: Date.now(), monde: composer(g, { complet: true }) };
          return memoire.monde;
        });
        enCours.catch(function() {
        }).then(function() {
          enCours = null;
        });
      }
      return enCours.catch(function(e) {
        if (!aMoi || e.statut === 401) throw e;
        return composer(g, { horsLigne: true });
      });
    });
  }
  function oublier() {
    memoire = null;
    try {
      localStorage.removeItem(MARQUE);
    } catch (e) {
    }
    return (ouverture || Promise.resolve(null)).then(function(db) {
      if (db) db.close();
      ouverture = null;
      return new Promise(function(ok) {
        setTimeout(ok, 1500);
        try {
          const r = indexedDB.deleteDatabase(BASE);
          r.onsuccess = r.onerror = r.onblocked = ok;
        } catch (e) {
          ok();
        }
      });
    });
  }
  window.KBMonde = { charger, oublier, lieu, texteLieu, perime: function() {
    if (memoire) memoire.lu = 0;
  } };
})();
