/* Assemblé depuis mobile/app/src/ par npm run mobile:assemble : ne pas modifier ici. */
(() => {
  // parties/livre/pose.js
  var KB = window.KB;
  var CLE = "kb.livre.pose";
  var Poseur = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.KbPose;
  var forcee = null;
  var enMain = null;
  var ecouteurs = [];
  var suit = false;
  var sansVerrou = false;
  var tactile = window.matchMedia("(pointer: coarse)").matches;
  function lire() {
    try {
      return localStorage.getItem(CLE) || "auto";
    } catch (e) {
      return "auto";
    }
  }
  function ecranCouche() {
    if (tactile && screen.orientation && screen.orientation.type) return screen.orientation.type.indexOf("landscape") === 0;
    return window.innerWidth > window.innerHeight;
  }
  function voulue() {
    return forcee || (lire() === "auto" ? null : lire());
  }
  function couche() {
    return voulue() ? voulue() === "couche" : ecranCouche();
  }
  function aTourner() {
    if (!sansVerrou || !voulue() || voulue() === "couche" === ecranCouche()) return 0;
    return voulue() === "couche" ? 90 : -90;
  }
  function point(x, y) {
    const a = aTourner();
    return a === 90 ? { x: y, y: window.innerWidth - x } : a === -90 ? { x: window.innerHeight - y, y: x } : { x, y };
  }
  function tourne(L, H) {
    return aTourner() === 90 ? "translateX(" + H + "px) rotate(90deg)" : "translateY(" + L + "px) rotate(-90deg)";
  }
  function dire() {
    ecouteurs.forEach(function(fn) {
      fn();
    });
  }
  function appliquer() {
    const v = voulue();
    if (Poseur) {
      Poseur.fixer({ pose: v || "auto" }).catch(function() {
      }).then(dire);
      return;
    }
    const o = screen.orientation;
    if (!v) {
      sansVerrou = false;
      liberer();
      dire();
      return;
    }
    const racine = document.documentElement;
    const plein = document.fullscreenElement || !racine.requestFullscreen ? Promise.resolve() : racine.requestFullscreen();
    Promise.resolve(plein).then(function() {
      if (!o || !o.lock) throw new Error("sans verrou");
      return o.lock(v === "couche" ? "landscape" : "portrait");
    }).then(function() {
      sansVerrou = false;
    }, function() {
      sansVerrou = tactile;
    }).then(dire);
  }
  function liberer() {
    const o = screen.orientation;
    if (o && o.unlock) try {
      o.unlock();
    } catch (e) {
    }
  }
  function basculer() {
    const vers = couche() ? "debout" : "couche";
    forcee = lire() === "auto" && (enMain || (ecranCouche() ? "couche" : "debout")) === vers ? null : vers;
    appliquer();
  }
  var vue = null;
  var depuis = 0;
  function peser(e) {
    const g = e.accelerationIncludingGravity;
    if (!g || g.x === null) return;
    const x = Math.abs(g.x), y = Math.abs(g.y), pose = x > 6.5 && y < 5 ? "couche" : y > 6.5 && x < 5 ? "debout" : null;
    if (pose !== vue) {
      vue = pose;
      depuis = e.timeStamp;
      return;
    }
    if (!pose || pose === enMain || e.timeStamp - depuis < 500) return;
    enMain = pose;
    if (forcee === pose) {
      forcee = null;
      appliquer();
      return;
    }
    dire();
  }
  function suivre(oui) {
    if (oui === suit) return;
    suit = oui;
    window[oui ? "addEventListener" : "removeEventListener"]("devicemotion", peser);
    if (oui) return;
    enMain = null;
    vue = null;
    if (forcee || lire() !== "auto") {
      forcee = null;
      sansVerrou = false;
      if (Poseur) Poseur.fixer({ pose: "auto" }).catch(function() {
      });
      else liberer();
    }
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function() {
    });
  }
  window.addEventListener("resize", dire);
  if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener("change", dire);
  KB.pose = {
    couche,
    ecranCouche,
    aTourner,
    point,
    /** La transformation qui met debout, ou couche, un cadre de L × H posé dans le coin. */
    tourne,
    basculer,
    /** À l'ouverture : la pose des Réglages, ou celle que l'icône demande. */
    commencer: function(pose) {
      if (pose && pose !== (couche() ? "couche" : "debout")) forcee = pose;
      if (voulue()) appliquer();
    },
    suivre,
    /** Le téléphone est tenu dans l'autre sens que l'affichage : l'icône le propose. */
    invite: function() {
      return !!enMain && enMain !== (couche() ? "couche" : "debout");
    },
    preference: lire,
    preferer: function(v) {
      try {
        localStorage.setItem(CLE, v);
      } catch (e) {
      }
      forcee = null;
    },
    quandChange: function(fn) {
      ecouteurs.push(fn);
    }
  };
  var refuse = false;
  function veiller() {
    if (!/^#\/classeur(\/|$|\?)/.test(location.hash)) {
      refuse = false;
      return;
    }
    if (lire() === "auto" && !ecranCouche()) refuse = false;
    if (tactile && !refuse && window.KIBOTOS && KB.livre && !KB.livre.ouvert() && couche()) KB.livre.ouvrir({ seul: true });
  }
  KB.pose.ferme = function() {
    refuse = lire() !== "auto" || ecranCouche();
  };
  ecouteurs.push(veiller);
  window.addEventListener("hashchange", veiller);
  window.addEventListener("kb-theme-pret", function() {
    let avant = null;
    try {
      avant = JSON.parse(sessionStorage.getItem("kb.livre"));
    } catch (e) {
    }
    if (avant && /^#\/classeur(\/|$|\?)/.test(location.hash)) KB.livre.ouvrir(avant);
    else veiller();
  });
})();
