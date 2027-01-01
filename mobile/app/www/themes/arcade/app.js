/* Assemblé depuis mobile/app/src/ par npm run mobile:assemble : ne pas modifier ici. */
(() => {
  // themes/arcade/outils.js
  var K = window.KIBOTOS;
  var RM = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reduced = function() {
    return RM.matches;
  };
  var $ = function(s, r) {
    return (r || document).querySelector(s);
  };
  var $$ = function(s, r) {
    return Array.prototype.slice.call((r || document).querySelectorAll(s));
  };
  var NF2 = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var NF0 = new Intl.NumberFormat("fr-FR");
  var eur = function(v) {
    return NF2.format(v) + " €";
  };
  var pad = function(n, w) {
    return String(n).padStart(w || 3, "0");
  };
  var esc = function(s) {
    return String(s).replace(/[&<>"']/g, function(ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  };
  var nums = function(s) {
    return String(s).replace(/&#\d+;|\d+(?:[ \u00a0\u202f,]\d+)*/g, function(m) {
      return m[0] === "&" ? m : '<span class="n">' + m + "</span>";
    });
  };
  var fold = function(s) {
    return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’']/g, "'").toLowerCase();
  };
  var src = function(c) {
    return K.imageBase + c.image;
  };
  var dateFr = function(d) {
    return d ? d.split("-").reverse().join("/") : "—";
  };
  var plural = function(n, one, many) {
    return NF0.format(n) + " " + (n > 1 ? many : one);
  };
  function cogner(el, delta) {
    if (!el || reduced()) return;
    el.classList.remove("bump-l", "bump-r");
    void el.offsetWidth;
    el.classList.add(delta > 0 ? "bump-r" : "bump-l");
  }

  // themes/arcade/donnees.js
  var SERIE = K.series.find(function(s) {
    return s.id === K.currentSeriesId;
  }) || K.series[0];
  var CARDS = K.cards;
  var BY = new Map(CARDS.map(function(c) {
    return [c.index, c];
  }));
  var FAVS = K.favorites;
  var ROWS = SERIE.binder.rows;
  var COLS = SERIE.binder.cols;
  var TODAY = K.today;
  var OBJ = KB.objectifs;
  var RAYONS = { series: "Mes séries", classeurs: "Mes classeurs" };
  var state = {
    credits: 0,
    mark: true,
    // « Marquer les pages complètes »
    filters: { vue: "toutes", tri: "numero", dir: "asc", fav: "", q: "" },
    lot: [],
    // [{ index, n }] — la dernière saisie en tête
    menuSel: null,
    cherche: false
    // la recherche du rayon est dépliée
  };
  function totals() {
    const t = { distinct: 0, qty: 0, singles: 0, dupCards: 0, dupCopies: 0, value: 0 };
    CARDS.forEach(function(c) {
      if (c.qty <= 0) return;
      t.distinct++;
      t.qty += c.qty;
      t.value += c.price * c.qty;
      if (c.qty > 1) {
        t.dupCards++;
        t.dupCopies += c.qty;
      } else t.singles++;
    });
    t.extra = t.qty - t.distinct;
    return t;
  }
  function pages() {
    return KB.classeur.pages();
  }
  function pageCards(n) {
    return KB.classeur.cartes(n);
  }
  function pageInfo(n) {
    const e = KB.classeur.etat(n);
    return { page: n, owned: e.garnies, slots: e.cartes.length, reste: e.reste, status: { complete: "complete", partielle: "partial", vide: "empty" }[e.statut] };
  }
  function pageStats() {
    const s = { complete: 0, partial: 0, empty: 0 };
    for (let p = 1; p <= pages(); p++) s[pageInfo(p).status]++;
    return s;
  }
  function nextMissing(from, dir) {
    dir = dir || 1;
    const total = pages();
    for (let i = 1; i <= total; i++) {
      const p = ((from - 1 + dir * i) % total + total) % total + 1;
      if (pageInfo(p).status !== "complete") return p;
    }
    return null;
  }

  // themes/arcade/pixels.js
  var PIX = {
    couche: [
      "................",
      ".....#####..#...",
      "...##.....#.#...",
      "..#........##...",
      "..........###...",
      "................",
      "################",
      "#++++++##******#",
      "#+.##.+##*.##.*#",
      "#+.##.+##*.##.*#",
      "#++++++##******#",
      "#+.##.+##*.##.*#",
      "#+.##.+##*.##.*#",
      "#++++++##******#",
      "################",
      "................"
    ],
    palette: [
      "................",
      ".....######.....",
      "...##......##...",
      "..#..**..++..#..",
      ".#...**..++...#.",
      ".#.............#",
      "#..++..........#",
      "#..++.....###..#",
      "#.........#.#..#",
      "#.........###..#",
      "#..**..........#",
      ".#.**.........#.",
      "..#.........##..",
      "...##....###....",
      ".....####.......",
      "................"
    ],
    camera: [
      "................",
      ".....#####......",
      "....#+++++#.....",
      ".##############.",
      ".#............#.",
      ".#....####..*.#.",
      ".#...#****#...#.",
      ".#..#**++**#..#.",
      ".#..#*+..+*#..#.",
      ".#..#**++**#..#.",
      ".#...#****#...#.",
      ".#....####....#.",
      ".#............#.",
      ".##############.",
      "................",
      "................"
    ],
    borne: [
      "................",
      "..############..",
      "..#**********#..",
      "..############..",
      "..#..........#..",
      "..#.########.#..",
      "..#.#++++++#.#..",
      "..#.#++++++#.#..",
      "..#.#++++++#.#..",
      "..#.########.#..",
      ".##############.",
      ".#..#....*.*..#.",
      ".##############.",
      "..#...####...#..",
      "..#...#..#...#..",
      "..############.."
    ],
    etagere: [
      "................",
      "................",
      ".####.###.......",
      ".#++#.#+#..####.",
      ".#**#.#*#..#++#.",
      ".#++#.#+#..#**#.",
      ".#++#.#+#..#++#.",
      ".#++#.#+#..#++#.",
      ".#++#.#+#..#++#.",
      ".#++#.#+#..#++#.",
      ".#++#.#+#..#++#.",
      ".####.###..####.",
      "################",
      ".##..........##.",
      ".##..........##.",
      "................"
    ],
    classeur: [
      "................",
      "..############..",
      ".*#..........#..",
      "..#.##.##.##.#..",
      "..#.##.##.##.#..",
      ".*#.##.##.##.#..",
      "..#..........#..",
      "..#.##.##.##.#..",
      ".*#.##.##.##.#..",
      "..#.##.##.##.#..",
      "..#..........#..",
      ".*#.##.##.##.#..",
      "..#.##.##.##.#..",
      "..#.##.##.##.#..",
      "..############..",
      "................"
    ],
    cartes: [
      "................",
      ".....#########..",
      ".....#+++++++#..",
      "...#########+#..",
      "...#.......#+#..",
      "...#.#####.#+#..",
      "...#.#+++#.#+#..",
      "...#.#+++#.#+#..",
      "...#.#####.#+#..",
      "...#.......#+#..",
      "...#.#####.#+#..",
      "...#.......###..",
      "...#.###...#....",
      "...#.......#....",
      "...#########....",
      "................"
    ],
    piece: [
      "................",
      ".....######.....",
      "...##******##...",
      "..#****##****#..",
      "..#****##****#..",
      ".#*****##*****#.",
      ".#**########**#.",
      ".#**########**#.",
      ".#*****##*****#.",
      ".#*****##*****#.",
      "..#****##****#..",
      "..#**********#..",
      "...##******##...",
      ".....######.....",
      "................",
      "................"
    ],
    doublons: [
      "................",
      "..########......",
      "..#++++++#......",
      "..#++++++#......",
      "..#++++########.",
      "..#++++#******#.",
      "..#++++#******#.",
      "..#++++#******#.",
      "..#++++#******#.",
      "..#++++#******#.",
      "..######******#.",
      ".......#******#.",
      ".......#******#.",
      ".......########.",
      "................",
      "................"
    ],
    coeur: [
      "................",
      "................",
      "..###.....###...",
      ".#***#...#***#..",
      "#*****#.#*****#.",
      "#******#******#.",
      "#*************#.",
      "#*************#.",
      ".#***********#..",
      "..#*********#...",
      "...#*******#....",
      "....#*****#.....",
      ".....#***#......",
      "......#*#.......",
      ".......#........",
      "................"
    ],
    presse: [
      "................",
      "......####......",
      "..####+##+####..",
      "..#..######..#..",
      "..#..........#..",
      "..#..........#..",
      "..#.......**.#..",
      "..#......**..#..",
      "..#.**..**...#..",
      "..#..****....#..",
      "..#...**.....#..",
      "..#..........#..",
      "..#.####.###.#..",
      "..#..........#..",
      "..############..",
      "................"
    ],
    sablier: [
      "................",
      "..############..",
      "...#........#...",
      "...#********#...",
      "....#******#....",
      ".....#****#.....",
      "......#**#......",
      ".......##.......",
      "......#..#......",
      ".....#....#.....",
      "....#..**..#....",
      "...#..****..#...",
      "...#********#...",
      "..############..",
      "................",
      "................"
    ],
    livre: [
      "................",
      "...##########...",
      "...#+#......#...",
      "...#+#.####.#...",
      "...#+#......#...",
      "...#+#.####.#...",
      "...#+#......#...",
      "...#+#......#...",
      "...#+#......#...",
      "...#+#......#...",
      "...#+#......#...",
      "...#+#......#...",
      "...##########...",
      "...#+*******#...",
      "...##########...",
      "................"
    ],
    disquette: [
      "................",
      ".############...",
      ".#+#......#+##..",
      ".#+#...##.#++##.",
      ".#+#...##.#+++#.",
      ".#+#......#+++#.",
      ".#++######++++#.",
      ".#++++++++++++#.",
      ".#+##########+#.",
      ".#+#********#+#.",
      ".#+#........#+#.",
      ".#+#********#+#.",
      ".#+#........#+#.",
      ".#+#********#+#.",
      ".##############.",
      "................"
    ],
    etoile: [
      "................",
      "................",
      ".......#........",
      "......#*#.......",
      "......#*#.......",
      ".....#***#......",
      "######***######.",
      ".#***********#..",
      "..#*********#...",
      "...#*******#....",
      "...#*******#....",
      "..#***#.#***#...",
      "..#**#...#**#...",
      ".#**#.....#**#..",
      ".###.......###..",
      "................"
    ],
    loupe: [
      "................",
      "...######.......",
      "..#++++++#......",
      ".#++....++#.....",
      ".#+......+#.....",
      ".#+......+#.....",
      ".#+......+#.....",
      ".#++....++#.....",
      "..#++++++#......",
      "...######.......",
      "........###.....",
      ".........###....",
      "..........###...",
      "...........###..",
      "............##..",
      "................"
    ],
    manette: [
      "................",
      "......####......",
      ".....#****#.....",
      ".....#*+**#.....",
      ".....#****#.....",
      "......####......",
      ".......##.......",
      ".......##.......",
      ".......##.......",
      "..############..",
      ".#++++++++++++#.",
      ".#+**+++++++++#.",
      ".#++++++++++++#.",
      "..############..",
      "................",
      "................"
    ],
    viseur: [
      "................",
      ".####......####.",
      ".#............#.",
      ".#............#.",
      ".#..........+.#.",
      "...........++...",
      "..........++....",
      "..++.....++.....",
      "...++...++......",
      "....++.++.......",
      ".....+++........",
      ".#....+.......#.",
      ".#............#.",
      ".#............#.",
      ".####......####.",
      "................"
    ],
    echange: [
      "................",
      "................",
      "...........#....",
      "...........##...",
      ".############+..",
      ".############++.",
      "...........##...",
      "...........#....",
      "....#...........",
      "...##...........",
      ".++############.",
      "..+############.",
      "...##...........",
      "....#...........",
      "................",
      "................"
    ],
    dip: [
      "................",
      "................",
      "................",
      "................",
      "################",
      "#++++++++++++++#",
      "#++**++##++**++#",
      "#++**++##++**++#",
      "#++##++**++##++#",
      "#++##++**++##++#",
      "#++++++++++++++#",
      "################",
      "..#..#....#..#..",
      "..#..#....#..#..",
      "................",
      "................"
    ],
    grille: [
      "................",
      "***.***.***.###.",
      "***.***.***.###.",
      "***.***.***.###.",
      "................",
      "***.***.###.###.",
      "***.***.###.###.",
      "***.***.###.###.",
      "................",
      "***.###.***.###.",
      "***.###.***.###.",
      "***.###.***.###.",
      "................",
      "###.###.###.+++.",
      "###.###.###.+++.",
      "###.###.###.+++."
    ],
    question: [
      "................",
      "................",
      ".....######.....",
      "....########....",
      "...###....###...",
      "...###....###...",
      "..........###...",
      ".........###....",
      "........###.....",
      ".......###......",
      ".......###......",
      "................",
      ".......###......",
      ".......###......",
      "................",
      "................"
    ],
    tri: [
      "................",
      "................",
      ".##########..#..",
      ".##########..#..",
      ".............#..",
      ".########....#..",
      ".########....#..",
      ".............#..",
      ".######......#..",
      ".######....#####",
      "............###.",
      ".####........#..",
      ".####...........",
      "................",
      "................",
      "................"
    ],
    droite: [
      "................",
      "................",
      ".....#..........",
      ".....##.........",
      ".....###........",
      ".....####.......",
      ".....#####......",
      ".....######.....",
      ".....######.....",
      ".....#####......",
      ".....####.......",
      ".....###........",
      ".....##.........",
      ".....#..........",
      "................",
      "................"
    ],
    plus: [
      "................",
      "................",
      "................",
      ".......##.......",
      ".......##.......",
      ".......##.......",
      ".......##.......",
      "...##########...",
      "...##########...",
      ".......##.......",
      ".......##.......",
      ".......##.......",
      ".......##.......",
      "................",
      "................",
      "................"
    ],
    moins: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "...##########...",
      "...##########...",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................"
    ],
    croix: [
      "................",
      "................",
      "................",
      "...##......##...",
      "...###....###...",
      "....###..###....",
      ".....######.....",
      "......####......",
      "......####......",
      ".....######.....",
      "....###..###....",
      "...###....###...",
      "...##......##...",
      "................",
      "................",
      "................"
    ],
    coche: [
      "................",
      "................",
      "................",
      "............##..",
      "...........###..",
      "..........###...",
      ".........###....",
      "..##....###.....",
      "..###..###......",
      "...######.......",
      "....####........",
      ".....##.........",
      "................",
      "................",
      "................",
      "................"
    ],
    gemme: [
      "................",
      "................",
      "...##########...",
      "..#**+****+**#..",
      ".#**+******+**#.",
      "################",
      ".#*+********+*#.",
      "..#*+******+*#..",
      "...#*+****+*#...",
      "....#*+**+*#....",
      ".....#*++*#.....",
      "......#**#......",
      ".......##.......",
      "................",
      "................",
      "................"
    ],
    drapeau: [
      "................",
      "...##...........",
      "...##******.....",
      "...##********...",
      "...##**********.",
      "...##**********.",
      "...##********...",
      "...##******.....",
      "...##...........",
      "...##...........",
      "...##...........",
      "...##...........",
      "...##...........",
      "..++++..........",
      ".++++++.........",
      "................"
    ],
    tirage: [
      "................",
      "..########......",
      "..#++++**#......",
      "..#+++**+#......",
      "..#++**++#......",
      "..#+**+++#......",
      "..#**++++#......",
      "..#*+++++#.**...",
      "..#++++++#.**...",
      "..#++++++******.",
      "..#++++++******.",
      "..########.**...",
      "...........**...",
      "................",
      "................",
      "................"
    ],
    cartouche: [
      ".......**.......",
      ".......**.......",
      "....********....",
      ".....******.....",
      "......****......",
      ".......**.......",
      "................",
      "..############..",
      "..#++++++++++#..",
      "..#+########+#..",
      "..#+#......#+#..",
      "..#+#......#+#..",
      "..#+########+#..",
      "..#++++++++++#..",
      "...#.#.##.#.#...",
      "...#.#.##.#.#..."
    ],
    pile: [
      "................",
      "................",
      "...##########...",
      "...#********#...",
      "..############..",
      "..#**********#..",
      ".##############.",
      ".#************#.",
      ".##############.",
      ".#++++++++++++#.",
      ".##############.",
      ".#++++++++++++#.",
      ".##############.",
      "................",
      "................",
      "................"
    ]
  };
  (function() {
    const r = PIX.droite;
    PIX.gauche = r.map(function(row) {
      return row.split("").reverse().join("");
    });
    PIX.bas = r.map(function(_, y) {
      return r.map(function(row) {
        return row[y];
      }).join("");
    });
    PIX.haut = PIX.bas.slice().reverse();
  })();
  function runs(rows, ch, dx, dy) {
    let d = "";
    rows.forEach(function(row, y) {
      for (let x = 0; x < row.length; x++) {
        if (row[x] !== ch) continue;
        const s = x;
        while (x < row.length && row[x] === ch) x++;
        d += "M" + (s + (dx || 0)) + " " + (y + (dy || 0)) + "h" + (x - s) + "v1h" + (s - x) + "z";
        x--;
      }
    });
    return d;
  }

  // themes/arcade/sprites.js
  function buildSprite() {
    let out = "";
    Object.keys(PIX).forEach(function(name) {
      const rows = PIX[name];
      out += '<symbol id="i-' + name + '" viewBox="0 0 16 16"><path d="' + runs(rows, "+") + '" fill="currentColor" opacity=".42"/><path d="' + runs(rows, "*") + '" style="fill:var(--ic2,currentColor)"/><path d="' + runs(rows, "#") + '" fill="currentColor"/></symbol>';
    });
    $("#sprite").innerHTML = out;
  }
  var ic = function(name, cls) {
    return '<svg class="ic ' + (cls || "") + '" aria-hidden="true" focusable="false"><use href="#i-' + name + '"/></svg>';
  };
  var GLYPHS = {
    K: ["XX..XX", "XX.XX.", "XXXX..", "XXX...", "XXXX..", "XX.XX.", "XX..XX"],
    I: ["XX", "XX", "XX", "XX", "XX", "XX", "XX"],
    B: ["XXXXX.", "XX..XX", "XX..XX", "XXXXX.", "XX..XX", "XX..XX", "XXXXX."],
    O: [".XXXX.", "XX..XX", "XX..XX", "XX..XX", "XX..XX", "XX..XX", ".XXXX."],
    T: ["XXXXXX", "..XX..", "..XX..", "..XX..", "..XX..", "..XX..", "..XX.."],
    S: [".XXXXX", "XX....", "XX....", ".XXXX.", "....XX", "....XX", "XXXXX."]
  };
  function logoSVG() {
    const word = ["K", "I", "B", "Ô", "T", "O", "S"];
    const H = 10;
    let x = 0;
    const cells = [], hat = [];
    word.forEach(function(ch, i) {
      const g = GLYPHS[ch === "Ô" ? "O" : ch];
      const w = g[0].length;
      g.forEach(function(row, y) {
        for (let c = 0; c < w; c++) if (row[c] === "X") cells.push([x + c, y + 3]);
      });
      if (ch === "Ô") {
        hat.push([x + 2, 0], [x + 3, 0], [x + 1, 1], [x + 4, 1]);
      }
      x += w + (i < word.length - 1 ? 1 : 0);
    });
    const W = x;
    const bands = ["#fff6c8", "#ffe27a", "#ffd23f", "#ffb347", "#ff8a5c", "#ff6aa0", "#ff5ccf"];
    const shadow = cells.concat(hat).map(function(p) {
      return "M" + (p[0] + 1) + " " + (p[1] + 1) + "h1v1h-1z";
    }).join("");
    const body = bands.map(function(col, b) {
      const d = cells.filter(function(p) {
        return p[1] === b + 3;
      }).map(function(p) {
        return "M" + p[0] + " " + p[1] + "h1v1h-1z";
      }).join("");
      return '<path d="' + d + '" fill="' + col + '"/>';
    }).join("");
    const hats = hat.map(function(p) {
      return "M" + p[0] + " " + p[1] + "h1v1h-1z";
    }).join("");
    return '<svg class="logo-svg" viewBox="0 0 ' + (W + 1) + " " + (H + 1) + '" shape-rendering="crispEdges" aria-hidden="true"><path d="' + shadow + '" fill="#3b1163"/>' + body + '<path d="' + hats + '" fill="#52e5ff"/></svg>';
  }

  // themes/arcade/objectif.js
  function marqueTirage(c) {
    const m = OBJ.manque(c);
    if (!m.length) return "";
    const quoi = esc(m.join(", "));
    return '<span class="manque" data-kb-manque="' + c.index + '" title="Il manque : ' + quoi + '">' + ic("tirage") + '<span class="mq-t">+ ' + quoi + "</span></span>";
  }
  function legendeTirage(cartes) {
    const noms = /* @__PURE__ */ new Set();
    cartes.forEach(function(c) {
      OBJ.manque(c).forEach(function(m) {
        noms.add(m);
      });
    });
    return noms.size ? ic("tirage") + esc(noms.size > 1 ? "Tirage" : Array.from(noms)[0]) + " à trouver" : "";
  }
  function direManque(c) {
    const m = OBJ.manque(c);
    return m.length ? ", il manque : " + m.join(", ") : "";
  }

  // themes/arcade/registre.js
  var VIEWS = {};
  var MOUNT = {};

  // themes/arcade/adresse.js
  function parse() {
    const h = location.hash.replace(/^#\/?/, "");
    const i = h.indexOf("?");
    const path = i < 0 ? h : h.slice(0, i);
    const qs = i < 0 ? "" : h.slice(i + 1);
    const parts = path.split("/").filter(Boolean);
    const q = {};
    new URLSearchParams(qs).forEach(function(v, k) {
      q[k] = v;
    });
    const r = { name: parts[0] || "", parts, q };
    if (["accueil", "series", "classeurs", "cartes", "ajout"].indexOf(r.name) >= 0) return r;
    if (r.name === "classeur") {
      const n = parseInt(parts[1] || "1", 10);
      r.page = isNaN(n) ? 1 : Math.min(pages(), Math.max(1, n));
      return r;
    }
    if (r.name === "carte") {
      const c = parseInt(parts[1], 10);
      if (BY.has(c)) {
        r.card = c;
        return r;
      }
    }
    return null;
  }
  function hashOf(r, q) {
    const path = "#/" + r.name + (r.name === "classeur" ? "/" + r.page : r.name === "carte" ? "/" + r.card : "");
    const qs = Object.keys(q || {}).filter(function(k) {
      return q[k] !== void 0 && q[k] !== null && q[k] !== "";
    }).map(function(k) {
      return k + "=" + encodeURIComponent(q[k]);
    }).join("&");
    return path + (qs ? "?" + qs : "");
  }
  var depth = function() {
    return history.state && history.state.d || 0;
  };
  function go(hash, extra) {
    history.pushState(Object.assign({ d: depth() + 1 }, extra || {}), "", hash);
    suivreAdresse();
  }
  function replace(hash) {
    history.replaceState(history.state, "", hash);
    suivreAdresse();
  }
  var cur = null;
  function poserEcran(r) {
    cur = r;
  }
  var routeur = null;
  function brancherRouteur(route2) {
    routeur = route2;
  }
  function suivreAdresse() {
    routeur();
  }
  function setFlag(flag, on) {
    const q = Object.assign({}, cur.q);
    if (on) {
      q[flag] = "1";
      go(hashOf(cur, q), { overlay: flag });
      return;
    }
    delete q[flag];
    if (history.state && history.state.overlay === flag) history.back();
    else replace(hashOf(cur, q));
  }
  function fermerPuis(flag, suite) {
    const recule = history.state && history.state.overlay === flag;
    if (recule) window.addEventListener("popstate", suite, { once: true });
    setFlag(flag, false);
    if (!recule) suite();
  }

  // themes/arcade/pieces.js
  var screen;
  var layer;
  var toastEl;
  function trouverPieces() {
    screen = $("#screen");
    layer = $("#layer");
    toastEl = $("#toast");
  }

  // themes/arcade/toast.js
  var toastTimer = null;
  function toast(msg) {
    toastEl.innerHTML = nums(esc(msg));
    toastEl.classList.remove("show");
    void toastEl.offsetWidth;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function() {
      toastEl.classList.remove("show");
    }, 2200);
  }

  // themes/arcade/vues/carteDesPages.js
  function paintMap() {
    const s = pageStats();
    const plur = function(n, one, many) {
      return "<b>" + n + "</b> " + (n > 1 ? many : one);
    };
    $("#mapSum").innerHTML = plur(s.complete, "complète", "complètes") + " · " + plur(s.partial, "incomplète", "incomplètes") + " · " + plur(s.empty, "vide", "vides");
    let html = "";
    for (let p = 1; p <= pages(); p++) {
      const info = pageInfo(p);
      const gauge = KB.classeur.pochettes(p).map(function(c) {
        return !c ? '<i style="visibility:hidden"></i>' : '<i class="' + (!OBJ.aTrouver(c) ? "on" : c.qty > 0 ? "mi" : "") + '"></i>';
      }).join("");
      const st = info.status === "complete" ? ic("etoile", "mp-star") : '<span class="mp-f">' + info.owned + "/" + info.slots + "</span>";
      const lbl = { complete: "complète", partial: "incomplète", empty: "vide" }[info.status];
      html += '<button type="button" class="mp ' + info.status + (p === cur.page ? " here" : "") + '" data-page="' + p + '" aria-label="Page ' + p + " : " + info.owned + " sur " + info.slots + ", " + lbl + '"' + (p === cur.page ? ' aria-current="page"' : "") + '><span class="mp-top"><span class="mp-n">' + pad(p, 2) + "</span>" + st + '</span><span class="mp-g">' + gauge + "</span></button>";
    }
    $("#map").innerHTML = html;
    const nm = nextMissing(cur.page, 1);
    const b = $("#nextMiss");
    b.innerHTML = ic("question") + "<span>Aller à la prochaine manquante</span>" + (nm ? "<small>Page " + nm + "</small>" : "");
    b.disabled = !nm;
  }

  // themes/arcade/vues/pochettes.js
  function pocketsHTML(n) {
    const cs = KB.classeur.pochettes(n);
    let out = "";
    for (let i = 0; i < cs.length; i++) {
      const c = cs[i];
      if (!c) {
        out += '<span class="pk void" aria-hidden="true"' + KB.classeur.poche(n, i) + "></span>";
        continue;
      }
      if (c.qty > 0) {
        out += '<a class="pk own" href="#/carte/' + c.index + '" aria-label="' + esc(c.name) + ", n° " + c.index + (c.qty > 1 ? ", " + c.qty + " exemplaires" : "") + esc(direManque(c)) + '"><img src="' + src(c) + '" alt="" width="63" height="88">' + marqueTirage(c) + (c.qty > 1 ? '<span class="qty">×' + c.qty + "</span>" : "") + KB.classeur.marque(c) + "</a>";
      } else {
        out += '<a class="pk miss" href="#/carte/' + c.index + '"' + KB.classeur.poche(n, i) + ' aria-label="Pochette vide : n° ' + c.index + ", " + esc(c.name) + ' (manquante)">' + ic("question", "pk-q") + '<span class="pk-no">' + pad(c.index) + "</span>" + KB.classeur.marque(c) + "</a>";
      }
    }
    return out;
  }
  function paintBinder(n, celebrate2) {
    const info = pageInfo(n), total = pages();
    const clear = state.mark && info.status === "complete";
    const pk = $("#pockets");
    pk.innerHTML = pocketsHTML(n);
    pk.classList.toggle("clear", clear);
    const old = $(".plaque", $("#bStage"));
    if (old) old.remove();
    if (clear) {
      pk.insertAdjacentHTML("beforeend", '<p class="plaque' + (celebrate2 ? " play" : "") + '">' + ic("etoile", "pl-st") + "<span>Page complète</span>" + ic("etoile", "pl-st") + "</p>");
    }
    $("#stageNo").innerHTML = "Page " + pad(n, 2);
    $("#pgLbl").innerHTML = nums(KB.classeur.etiquette(n) + " sur " + KB.classeur.tome(total).page) + '<span class="pg-st">' + (info.owned + "/" + info.slots) + "</span>";
    let dots = "";
    for (let p = 1; p <= total; p++) {
      dots += '<i class="' + pageInfo(p).status + (p === n ? " now" : "") + '"></i>';
    }
    $("#pgDots").innerHTML = dots;
    const legende = legendeTirage(pageCards(n)), leg = $("#pgLegende");
    leg.innerHTML = legende || legendeTirage(OBJ.cartes());
    leg.classList.toggle("muette", !legende);
    if (layer.querySelector(".sheet")) paintMap();
  }
  function bump(delta) {
    cogner($("#pockets"), delta);
    toast(delta > 0 ? "Dernière page du classeur" : "Première page du classeur");
  }

  // themes/arcade/vues/tourner.js
  var finir = null;
  function turn(delta, target) {
    if (cur.name !== "classeur") return;
    if (finir) finir();
    const n = target || cur.page + delta;
    if (n < 1 || n > pages()) {
      bump(delta);
      return;
    }
    if (n === cur.page) return;
    const dir = n > cur.page ? 1 : -1;
    cur.page = n;
    cur.key = "classeur/" + n;
    history.replaceState(history.state, "", hashOf(cur, cur.q));
    KB.effet("page");
    const celebrate2 = state.mark && pageInfo(n).status === "complete";
    const pk = $("#pockets");
    if (reduced() || !pk) {
      paintBinder(n, false);
      return;
    }
    finir = pixelWipe(pk, dir, function() {
      paintBinder(n, celebrate2);
    }, function() {
      finir = null;
    });
  }
  function pixelWipe(el, dir, swap, done) {
    const rect = el.getBoundingClientRect();
    const cv = document.createElement("canvas");
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(rect.width * dpr);
    cv.height = Math.round(rect.height * dpr);
    cv.className = "px-wipe";
    cv.setAttribute("aria-hidden", "true");
    el.appendChild(cv);
    const ctx = cv.getContext("2d");
    const cell = 12, cols = Math.ceil(rect.width / cell), rows = Math.ceil(rect.height / cell);
    const order = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const fx = x / Math.max(1, cols - 1);
      order.push({ x, y, t: (dir > 0 ? 1 - fx : fx) * 0.72 + Math.random() * 0.28 });
    }
    const TRAIL = 0.1, D1 = 190, D2 = 230;
    function paint(p, covering) {
      ctx.clearRect(0, 0, cv.width, cv.height);
      order.forEach(function(o) {
        const inside = o.t < p;
        const edge = o.t >= p - TRAIL && o.t < p;
        let fill = null;
        if (covering) {
          if (edge) fill = o.y % 2 ? "#52e5ff" : "#ff5ccf";
          else if (inside) fill = o.y % 2 ? "#0b0e1d" : "#0e1226";
        } else {
          if (edge) fill = o.y % 2 ? "#ff5ccf" : "#52e5ff";
          else if (!inside) fill = o.y % 2 ? "#0b0e1d" : "#0e1226";
        }
        if (!fill) return;
        ctx.fillStyle = fill;
        ctx.fillRect(Math.floor(o.x * cell * dpr), Math.floor(o.y * cell * dpr), Math.ceil(cell * dpr), Math.ceil(cell * dpr));
      });
    }
    let t0 = performance.now(), phase = 1;
    function fin() {
      if (!phase) return;
      if (phase === 1) swap();
      phase = 0;
      cv.remove();
      done();
    }
    function frame(now) {
      if (!phase) return;
      if (phase === 1) {
        const p = Math.min(1 + TRAIL, (now - t0) / D1 * (1 + TRAIL));
        paint(p, true);
        if (p >= 1 + TRAIL) {
          swap();
          el.appendChild(cv);
          phase = 2;
          t0 = now;
        }
        requestAnimationFrame(frame);
      } else {
        const q = Math.min(1 + TRAIL, (now - t0) / D2 * (1 + TRAIL));
        paint(q, false);
        if (q >= 1 + TRAIL) {
          fin();
          return;
        }
        requestAnimationFrame(frame);
      }
    }
    requestAnimationFrame(frame);
    return fin;
  }

  // themes/arcade/vues/classeur.js
  VIEWS.classeur = function() {
    return '<div class="binder"><header class="b-head">' + titreClasseur() + '<span class="b-actions"><button class="svc carre" type="button" data-kb="livre" aria-label="Grand classeur : deux pages, téléphone couché">' + ic("couche") + '</button><button class="svc carre" type="button" data-kb="reglages-classeur" aria-haspopup="dialog" aria-label="Ce classeur : couverture, format, pochettes vides">' + ic("palette") + '</button><button class="svc" type="button" data-act="reglages" aria-label="Les pages du classeur (mode service)">' + ic("dip") + '<span>Pages</span></button></span></header><div class="b-stage" id="bStage"><div class="pockets" id="pockets" style="--rows:' + ROWS + ";--cols:" + COLS + '"></div></div><footer class="b-foot"><button class="pg" type="button" data-act="prev" aria-label="Page précédente">' + ic("gauche") + '</button><div class="pg-mid"><p class="pg-lbl" id="pgLbl" aria-live="polite"></p><div class="pg-dots" id="pgDots" aria-hidden="true"></div><p class="legende" id="pgLegende"></p></div><button class="pg" type="button" data-act="next" aria-label="Page suivante">' + ic("droite") + "</button></footer></div>";
  };
  function sheetHTML() {
    return '<div class="sheet-back" data-act="close-sheet"></div><section class="sheet" role="dialog" aria-modal="true" aria-labelledby="svc-t" tabindex="-1"><header class="sh-head"><div><p class="sh-k">Test · réglages</p><h2 class="sh-t" id="svc-t">Service mode</h2></div><button class="x" type="button" data-act="close-sheet" aria-label="Fermer les réglages">' + ic("croix") + '</button></header><div class="sh-body"><div class="dip-row"><div class="dip-txt"><p class="dip-lbl" id="dip-l">Marquer les pages complètes</p><p class="dip-sub">Liseré doré et plaque « Page complète ».</p></div><button class="dip" type="button" role="switch" aria-labelledby="dip-l" aria-checked="' + state.mark + '" data-act="toggle-mark"><span class="dip-slot"><span class="dip-knob"></span></span><span class="dip-state"></span></button></div><div class="map-head"><h3 class="sh-sub">Carte des pages</h3><p class="map-sum" id="mapSum"></p></div><div class="map" id="map"></div></div><footer class="sh-foot"><button class="btn btn-cyan wide" type="button" data-act="next-missing" id="nextMiss"></button></footer></section>';
  }
  MOUNT.classeur = function(r) {
    paintBinder(r.page, false);
    const stage = $("#bStage");
    let x0 = null, y0 = 0, moved = false;
    stage.addEventListener("pointerdown", function(e) {
      x0 = e.clientX;
      y0 = e.clientY;
      moved = false;
    });
    stage.addEventListener("pointermove", function(e) {
      if (x0 !== null && Math.abs(e.clientX - x0) > 10) moved = true;
    });
    stage.addEventListener("pointerup", function(e) {
      if (x0 === null) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) turn(dx < 0 ? 1 : -1);
    });
    stage.addEventListener("pointercancel", function() {
      x0 = null;
    });
    stage.addEventListener("click", function(e) {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
      }
    }, true);
  };
  function titreClasseur() {
    const page = '<span class="stage" id="stageNo"></span>';
    if (!OBJ.liste().length) return '<p class="b-title">' + page + '<span class="b-serie">' + esc(SERIE.code + " · " + SERIE.name) + "</span></p>";
    const a = OBJ.actif();
    return '<button type="button" class="b-title" data-kb="objectifs" aria-haspopup="dialog" aria-label="Objectif : ' + esc(a.nom) + ", " + Math.floor(a.pct) + ' %. Changer d’objectif">' + page + '<span class="b-but">' + ic("drapeau") + '<span class="b-but-n long">' + esc(a.nom) + '</span><span class="b-but-n court">' + esc(a.court) + "</span><b>" + Math.floor(a.pct) + " %</b></span></button>";
  }

  // themes/arcade/vues/cartes.js
  var VUES = [
    { id: "toutes", label: "Toutes", icon: "cartes", test: function() {
      return true;
    } },
    { id: "possedees", label: "Possédées", icon: "coche", test: function(c) {
      return c.qty > 0;
    } },
    // Un objectif poursuivi demande aussi des tirages : une carte qu'on a peut rester à trouver.
    { id: "manquantes", get label() {
      return OBJ.actif().cle ? "À trouver" : "Manquantes";
    }, icon: "question", test: OBJ.aTrouver },
    { id: "double", label: "En double", icon: "doublons", test: function(c) {
      return c.qty > 1;
    } }
  ];
  var TRIS = [
    { id: "numero", label: "Numéro", dir: "asc" },
    { id: "valeur", label: "Valeur", dir: "desc" },
    { id: "quantite", label: "Quantité", dir: "desc" },
    { id: "date", label: "Date", dir: "desc" }
  ];
  var FAVOPTS = [{ id: "", name: "Toutes les cartes" }].concat(FAVS.map(function(f) {
    return { id: f.id, name: f.name };
  }));
  function filtered() {
    const f = state.filters;
    const vue = VUES.find(function(v) {
      return v.id === f.vue;
    }) || VUES[0];
    const q = fold(f.q.trim());
    const qn = q.match(/^0*(\d+)(?:\s*\/\s*[A-Za-z0-9]*)?$/);
    const list = CARDS.filter(function(c) {
      if (!vue.test(c)) return false;
      if (f.fav && c.favorites.indexOf(f.fav) < 0) return false;
      if (!q) return true;
      if (qn) return String(c.index) === qn[1] || c.number.indexOf(q) === 0;
      return fold(c.name).indexOf(q) >= 0;
    });
    const key = {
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
        return c.lastAt ? Date.parse(c.lastAt) : -Infinity;
      }
    }[f.tri];
    const s = f.dir === "asc" ? 1 : -1;
    list.sort(function(a, b) {
      const ka = key(a), kb = key(b);
      if (ka === kb) return a.index - b.index;
      if (f.tri === "date" && (ka === -Infinity || kb === -Infinity)) return ka === -Infinity ? 1 : -1;
      return ka < kb ? -s : s;
    });
    return list;
  }
  function activeCheats() {
    const f = state.filters;
    let n = 0;
    if (f.vue !== "toutes") n++;
    if (f.tri !== "numero" || f.dir !== "asc") n++;
    if (f.fav) n++;
    return n;
  }
  VIEWS.cartes = function() {
    return '<header class="scr-head row"><h1 class="ttl-xl">Mes cartes</h1><p class="count" aria-live="polite"><b id="nRes">0</b> <span id="nResL">cartes</span></p></header><label class="search">' + ic("loupe", "se-ic") + '<input id="q" type="search" autocomplete="off" spellcheck="false" enterkeyhint="search" placeholder="Nom ou numéro (' + esc(K.exemple) + ')" aria-label="Rechercher une carte par nom ou numéro" value="' + esc(state.filters.q) + '"><span class="caret" aria-hidden="true"></span></label><div class="cheatbar"><button class="cheat-btn" type="button" data-act="cheats" aria-controls="cheats" aria-expanded="false">' + ic("manette") + '<span>Filtres et tri</span><b class="cheat-n" id="cheatN">0</b></button><p class="cheat-sum" id="cheatSum"></p></div><section class="cheats" id="cheats" aria-label="Codes de triche : filtres et tri" hidden></section><button class="lien-histo" type="button" data-kb="historique" aria-haspopup="dialog">' + ic("sablier") + '<span>Historique : ajouts, échanges, ventes</span></button><p class="legende" id="legende"></p><ul class="grid" id="grid"></ul>';
  };
  function cheatsHTML() {
    const f = state.filters;
    const tri = TRIS.find(function(x) {
      return x.id === f.tri;
    });
    const fav = FAVOPTS.find(function(x) {
      return x.id === f.fav;
    }) || FAVOPTS[0];
    const favCount = f.fav ? CARDS.filter(function(c) {
      return c.favorites.indexOf(f.fav) >= 0;
    }).length : null;
    return '<p class="ch-k">Vue · choisissez votre joueur</p><div class="roster" role="radiogroup" aria-label="Vue">' + VUES.map(function(v) {
      const on = v.id === f.vue;
      return '<button type="button" role="radio" aria-checked="' + on + '" class="fighter' + (on ? " sel" : "") + '" data-vue="' + v.id + '">' + ic(v.icon, "fg-ic") + '<span class="fg-t"><span class="fg-l">' + v.label + '</span><b class="fg-n">' + CARDS.filter(v.test).length + "</b></span></button>";
    }).join("") + '</div><div class="opt"><button type="button" class="opt-a" data-act="tri" data-step="-1" aria-label="Tri précédent">' + ic("gauche") + '</button><button type="button" class="opt-v" data-act="tri" data-step="1" aria-label="Tri : ' + tri.label + ' (changer)"><span class="opt-k">Tri</span><span class="ov"><span>' + tri.label + '</span></span></button><button type="button" class="opt-a" data-act="tri" data-step="1" aria-label="Tri suivant">' + ic("droite") + '</button><button type="button" class="opt-d" data-act="dir" aria-label="' + (f.dir === "asc" ? "Ordre croissant (inverser)" : "Ordre décroissant (inverser)") + '">' + ic(f.dir === "asc" ? "haut" : "bas") + '</button></div><div class="opt opt-fav"><button type="button" class="opt-a" data-act="fav" data-step="-1" aria-label="Liste précédente">' + ic("gauche") + '</button><button type="button" class="opt-v" data-act="fav" data-step="1" aria-label="Liste de favoris : ' + esc(fav.name) + ' (changer)"><span class="opt-k">Liste de favoris</span><span class="ov">' + (f.fav ? ic("coeur") : "") + "<span>" + esc(fav.name) + (favCount !== null ? " · " + nums(favCount) : "") + '</span></span></button><button type="button" class="opt-a" data-act="fav" data-step="1" aria-label="Liste suivante">' + ic("droite") + '</button></div><div class="ch-foot"><button type="button" class="btn btn-ghost" data-act="reset-cheats"' + (activeCheats() ? "" : " disabled") + ">" + ic("croix") + 'Désactiver</button><button type="button" class="btn btn-mag" data-act="cheats">' + ic("coche") + "Fermer</button></div>";
  }
  function paintGrid() {
    const list = filtered();
    const f = state.filters;
    $("#nRes").textContent = NF0.format(list.length);
    $("#nResL").textContent = list.length > 1 ? "cartes" : "carte";
    const vue = VUES.find(function(v) {
      return v.id === f.vue;
    });
    const tri = TRIS.find(function(x) {
      return x.id === f.tri;
    });
    const fav = FAVOPTS.find(function(x) {
      return x.id === f.fav;
    });
    $("#cheatSum").innerHTML = esc(vue.label) + " · " + esc(tri.label.toLowerCase()) + (f.dir === "asc" ? " croissant" : " décroissant") + (f.fav ? " · " + esc(fav.name) : "");
    const n = activeCheats();
    $("#cheatN").textContent = n;
    $("#cheatN").classList.toggle("on", n > 0);
    $("#legende").innerHTML = legendeTirage(list);
    const g = $("#grid");
    if (!list.length) {
      g.innerHTML = '<li class="empty-res">' + ic("question") + "<p><b>Game over.</b> Aucune carte ne répond à ces codes.</p></li>";
      return;
    }
    g.innerHTML = list.map(function(c) {
      const own = c.qty > 0;
      const stat = f.tri === "valeur" ? eur(c.price) : f.tri === "date" ? c.lastAt ? dateFr(c.lastAt).slice(0, 5) : "—" : "";
      return '<li><a class="tc' + (own ? " own" : " miss") + '" href="#/carte/' + c.index + '" aria-label="' + esc(c.name) + ", n° " + c.index + (own ? ", " + c.qty + (c.qty > 1 ? " exemplaires" : " exemplaire") + esc(direManque(c)) : ", manquante") + '"><span class="tc-art">' + (own ? '<img src="' + src(c) + '" alt="" width="63" height="88" loading="lazy" decoding="async">' + marqueTirage(c) + (c.qty > 1 ? '<span class="qty">×' + c.qty + "</span>" : "") : ic("question", "pk-q") + '<span class="pk-no">' + pad(c.index) + "</span>") + (c.favorites.length ? '<span class="tc-fav">' + ic("coeur") + "</span>" : "") + '</span><span class="tc-cap"><b>' + pad(c.index) + "</b><span>" + esc(c.name) + "</span></span>" + (stat ? '<span class="tc-stat">' + stat + "</span>" : "") + "</a></li>";
    }).join("");
  }
  MOUNT.cartes = function() {
    paintGrid();
    const q = $("#q");
    q.addEventListener("input", function() {
      state.filters.q = q.value;
      paintGrid();
    });
  };
  function refreshCheats() {
    const box = $("#cheats");
    if (box && !box.hidden) {
      const focusKey = document.activeElement && document.activeElement.dataset.act + ":" + (document.activeElement.dataset.step || document.activeElement.dataset.vue || "");
      box.innerHTML = cheatsHTML();
      if (focusKey) {
        const again = $$("#cheats button").find(function(b) {
          return b.dataset.act + ":" + (b.dataset.step || b.dataset.vue || "") === focusKey;
        });
        if (again) again.focus({ preventScroll: true });
      }
    }
    paintGrid();
  }

  // themes/arcade/menu.js
  var MENU_MAIN = [
    { id: "accueil", icon: "borne", label: "Accueil", meta: function() {
      const a = OBJ.actif();
      return a.owned + "/" + a.total;
    }, go: function() {
      return "#/accueil";
    } },
    { id: "series", icon: "etagere", label: "Mes séries", meta: function() {
      return K.series.length + (K.series.length > 1 ? " séries" : " série");
    }, go: function() {
      return "#/series";
    } },
    { id: "classeurs", icon: "classeur", label: "Mes classeurs", meta: function() {
      return K.mesClasseurs.length + (K.mesClasseurs.length > 1 ? " classeurs" : " classeur");
    }, go: function() {
      return "#/classeurs";
    } },
    { id: "cartes", icon: "cartes", label: "Mes cartes", meta: function() {
      return CARDS.length + " cartes";
    }, go: function() {
      return "#/cartes";
    } }
  ];
  var MENU_BONUS = [
    { id: "verifier", icon: "viseur", label: "Vérifier une carte", kb: "verifier" },
    { id: "carnet", icon: "echange", label: "Carnet d’échange", kb: "carnet" },
    { id: "catalogue", icon: "livre", label: "Catalogue des séries", kb: "catalogue" },
    { id: "reglages", icon: "dip", label: "Réglages", kb: "reglages" }
  ];
  function openMenu() {
    const here = cur.name === "carte" ? "cartes" : cur.name === "classeur" ? "classeurs" : cur.name;
    const html = '<section class="menu" role="dialog" aria-modal="true" aria-labelledby="menu-t"><header class="m-head"><h2 class="m-title" id="menu-t">Choisir un écran</h2><p class="m-help">Touchez un écran — ou la croix pour choisir, puis <b class="kA">A</b></p></header><div class="m-sec"><h3 class="m-k">Outils et catalogue</h3><div class="m-bonus">' + MENU_BONUS.map(function(b) {
      return '<button type="button" class="tile sm" data-tile="' + b.id + '"' + (b.go ? ' data-go="' + b.go + '"' : ' data-k="' + esc(b.kb) + '"') + ">" + ic(b.icon, "t-ic") + '<span class="t-l">' + b.label + "</span></button>";
    }).join("") + '</div></div><div class="m-sec"><h3 class="m-k">Vos écrans</h3><div class="m-main">' + MENU_MAIN.map(function(m) {
      return '<button type="button" class="tile lg' + (m.id === here ? " here" : "") + '" data-tile="' + m.id + '" data-go="' + m.go() + '">' + ic(m.icon, "t-ic") + '<span class="t-tx"><span class="t-l">' + m.label + '</span><span class="t-m">' + m.meta() + "</span></span>" + (m.id === here ? '<span class="t-here">Ici</span>' : "") + "</button>";
    }).join("") + '</div><button type="button" class="tile coin-tile' + (here === "ajout" ? " here" : "") + '" data-tile="ajout" data-go="#/ajout">' + ic("piece", "t-ic") + '<span class="t-tx"><span class="t-l">Insert coin</span><span class="t-m">Ajouter des cartes</span></span></button></div></section>';
    layer.insertAdjacentHTML("beforeend", html);
    const sel = here === "ajout" ? "ajout" : here;
    selectTile(sel);
  }
  function selectTile(id) {
    const tiles = $$(".menu [data-tile]");
    tiles.forEach(function(t) {
      t.classList.toggle("sel", t.dataset.tile === id);
    });
    state.menuSel = id;
    const el = $('.menu [data-tile="' + id + '"]');
    if (el) el.focus({ preventScroll: false });
  }
  function moveCursor(dir) {
    const tiles = $$(".menu [data-tile]");
    const from = $(".menu .sel") || tiles[0];
    const a = from.getBoundingClientRect();
    const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, bestD = Infinity;
    tiles.forEach(function(t) {
      if (t === from) return;
      const b = t.getBoundingClientRect();
      const bx = b.left + b.width / 2, by = b.top + b.height / 2;
      const dx = bx - ax, dy = by - ay;
      const ok = dir === "left" ? dx < -4 : dir === "right" ? dx > 4 : dir === "up" ? dy < -4 : dy > 4;
      if (!ok) return;
      const main = dir === "left" || dir === "right" ? Math.abs(dx) : Math.abs(dy);
      const cross = dir === "left" || dir === "right" ? Math.abs(dy) : Math.abs(dx);
      const d = main + cross * 2.2;
      if (d < bestD) {
        bestD = d;
        best = t;
      }
    });
    if (best) selectTile(best.dataset.tile);
  }
  function activateTile(el) {
    if (!el) return;
    if (el.dataset.k) {
      const k = el.dataset.k;
      fermerPuis("menu", function() {
        KB.aller(k);
      });
      return;
    }
    const target = el.dataset.go;
    const d = depth();
    history.replaceState({ d }, "", target);
    suivreAdresse();
  }

  // themes/arcade/calques.js
  function syncOverlays(r) {
    const wantMenu = r.q.menu === "1";
    const wantSheet = r.name === "classeur" && r.q.reglages === "1";
    const hasMenu = !!layer.querySelector(".menu");
    const hasSheet = !!layer.querySelector(".sheet");
    if (!wantMenu && hasMenu) closeLayer(".menu");
    if (!wantSheet && hasSheet) closeLayer(".sheet, .sheet-back");
    if (wantSheet && !hasSheet) {
      layer.insertAdjacentHTML("beforeend", sheetHTML());
      paintMap();
      setTimeout(function() {
        const sh = $(".sheet");
        if (sh) sh.focus({ preventScroll: true });
      }, 30);
    }
    if (wantMenu && !hasMenu) openMenu();
    if (r.name === "cartes") {
      const open = r.q.filtres === "1";
      const box = $("#cheats");
      const btn = $(".cheat-btn");
      if (box) {
        if (open && box.hidden) {
          box.innerHTML = cheatsHTML();
          box.hidden = false;
          box.classList.add("enter");
        }
        if (!open) box.hidden = true;
        btn.setAttribute("aria-expanded", String(open));
        btn.classList.toggle("on", open);
      }
    }
    screen.inert = wantMenu;
  }
  function closeLayer(sel) {
    $$(sel, layer).forEach(function(el) {
      if (reduced()) {
        el.remove();
        return;
      }
      el.classList.add("leaving");
      setTimeout(function() {
        el.remove();
      }, 200);
    });
  }

  // themes/arcade/panneau.js
  var DPAD_LABEL = { accueil: "Écrans", series: "Séries", classeurs: "Classeurs", classeur: "Pages", cartes: "Vues", carte: "Cartes", ajout: "Écrans" };
  function syncPanel() {
    const menu = cur.q.menu === "1";
    $("#lblDpad").textContent = menu ? "Curseur" : DPAD_LABEL[cur.name];
    $("#lblA").textContent = menu ? "OK" : "Menu";
    $("#lblB").textContent = menu || cur.q.reglages || cur.q.filtres ? "Fermer" : "Retour";
    $("#btnA").setAttribute("aria-label", menu ? "A — entrer dans l’écran choisi" : "A — ouvrir le menu");
    $("#btnB").setAttribute("aria-label", menu ? "B — fermer le menu" : "B — retour");
    $("#btnA").setAttribute("aria-expanded", String(menu));
    document.body.classList.toggle("menu-open", menu);
    document.body.classList.toggle("on-ajout", cur.name === "ajout");
    $("#credit").textContent = pad(Math.min(99, state.credits), 2);
  }

  // themes/arcade/routeur.js
  function route() {
    let r = parse();
    if (!r) {
      history.replaceState(history.state, "", "#/accueil");
      r = parse();
    }
    const key = r.name + "/" + (r.page || r.card || "");
    const changed = !cur || cur.key !== key;
    r.key = key;
    const prev = cur;
    poserEcran(r);
    if (r.name === "cartes" && changed) {
      if (r.q.vue || r.q.fav !== void 0) state.filters.q = "";
      if (r.q.vue) state.filters.vue = r.q.vue;
      if (r.q.fav !== void 0) state.filters.fav = r.q.fav;
    }
    if (changed) renderScreen(r, prev);
    syncOverlays(r);
    syncPanel();
  }
  function renderScreen(r, prev) {
    screen.className = "screen is-" + r.name;
    screen.innerHTML = '<div class="view">' + VIEWS[r.name](r) + "</div>";
    screen.scrollTop = 0;
    if (MOUNT[r.name]) MOUNT[r.name](r);
    if (prev) wipe();
    document.title = TITLES[r.name] + " · Kibôtos Arcade";
  }
  var TITLES = { accueil: "Accueil", series: "Mes séries", classeurs: "Mes classeurs", classeur: "Classeur", cartes: "Mes cartes", carte: "Fiche", ajout: "Ajouter des cartes" };
  function wipe() {
    if (reduced()) return;
    const w = document.createElement("div");
    w.className = "wipe";
    w.setAttribute("aria-hidden", "true");
    $("#crt").appendChild(w);
    w.addEventListener("animationend", function(e) {
      if (e.target === w) w.remove();
    });
    setTimeout(function() {
      w.remove();
    }, 900);
  }
  brancherRouteur(route);

  // themes/arcade/vues/accueil.js
  VIEWS.accueil = function() {
    const t = totals(), a = OBJ.actif(), buts = OBJ.liste().length > 0, pct = Math.floor(a.pct);
    const owned = CARDS.filter(function(c) {
      return c.qty > 0;
    });
    const priciest = owned.slice().sort(function(a2, b) {
      return b.price - a2.price || a2.index - b.index;
    })[0];
    const most = owned.slice().sort(function(a2, b) {
      return b.qty - a2.qty || b.price - a2.price || a2.index - b.index;
    })[0];
    const last = owned.slice().sort(function(a2, b) {
      return (b.lastAt || "").localeCompare(a2.lastAt || "") || (b.firstAt || "").localeCompare(a2.firstAt || "") || b.index - a2.index;
    })[0];
    const tranches = KB.repartition(owned);
    const maxN = Math.max.apply(null, [1].concat(tranches.map(function(x) {
      return x.n;
    })));
    const segs = 28, lit = Math.round(a.owned / (a.total || 1) * segs);
    const nextP = nextMissing(0, 1) || 1;
    const nextInfo = pageInfo(nextP);
    const scoreRow = function(icon, label, val, fmt, extra) {
      return '<li class="score">' + ic(icon, "s-ic") + '<span class="s-lbl">' + label + '</span><span class="s-dots" aria-hidden="true"></span><b class="s-val" data-count="' + val + '" data-fmt="' + (fmt || "int") + '">' + (fmt === "eur" ? eur(val) : NF0.format(val)) + "</b>" + (extra || "") + "</li>";
    };
    const piece = function(tag, c, stat) {
      return '<a class="piece" href="#/carte/' + c.index + '"><span class="p-tag">' + tag + '</span><span class="p-art"><img src="' + src(c) + '" alt="" width="63" height="88"></span><span class="p-name">' + esc(c.name) + '</span><b class="p-stat">' + stat + "</b></a>";
    };
    const unite = Math.max(1, Math.ceil(maxN / 24));
    let bars = "";
    tranches.forEach(function(x) {
      const cases = Math.ceil(x.n / unite);
      bars += '<li class="bar"><span class="b-k">×' + x.court + '</span><span class="b-track"><span class="b-fill" style="--n:' + Math.max(1, cases) + ";width:" + Math.min(100, cases * unite / maxN * 100) + '%"></span></span><b class="b-v">' + x.n + "</b></li>";
    });
    const ici = K.mesClasseurs.find(function(x) {
      return x.courant;
    }) || K.mesClasseurs[0];
    return '<button class="classeur-affiche" type="button" data-kb="choisir-classeur" aria-haspopup="dialog"><span class="ca-dos" aria-hidden="true" style="background:' + ici.fond + ";color:" + ici.couverture.ink + '">' + esc(SERIE.code) + '</span><span class="ca-txt"><small>Classeur affiché' + (SERIE.accueil === K.niveau ? " · celui de l’accueil" : "") + "</small><b>" + esc(K.niveauTitre) + '</b></span><span class="ca-go">Changer' + ic("droite") + '</span></button><section class="hero" aria-labelledby="hero-t"><p class="hud"><span class="chip-1p">1P</span><span class="hud-s">' + esc(SERIE.name) + '</span><span class="hud-c">' + esc(SERIE.code) + " · " + esc(SERIE.setNumber || SERIE.code) + '</span></p><h1 id="hero-t" class="hi-lbl">' + (buts ? '<button type="button" class="hi-but" data-kb="objectifs" aria-haspopup="dialog" aria-label="Objectif : ' + esc(a.nom) + ", " + pct + ' %. Changer d’objectif">' + ic("drapeau") + "<span>" + esc(a.nom) + "</span>" + ic("droite", "hb-go") + "</button>" : "Cartes différentes") + '</h1><p class="hi-num"><b data-count="' + a.owned + '">' + a.owned + '</b><span class="hi-of">/' + a.total + '</span><span class="hi-pct"><b data-count="' + pct + '">' + pct + '</b> %</span></p><div class="meter" role="img" aria-label="Progression : ' + pct + ' %">' + Array.from({ length: segs }, function(_, i) {
      return '<i class="' + (i < lit ? "on" : "") + '" style="--i:' + i + '"></i>';
    }).join("") + '</div><p class="hero-foot">' + nums(a.cle ? NF0.format(a.manque) + " à trouver pour finir l’objectif" : plural(a.manque, "manquante", "manquantes") + " pour finir la série") + '</p></section><section class="block" aria-labelledby="sc-t"><h2 class="ttl" id="sc-t"><span>Meilleurs scores</span></h2><ul class="scores">' + scoreRow("pile", "Exemplaires", t.qty) + scoreRow("doublons", "Cartes en double", t.dupCards) + scoreRow("echange", "Exemplaires en trop", t.extra) + scoreRow("question", a.cle ? "À trouver" : "Manquantes", a.manque) + scoreRow("gemme", "Valeur", t.value, "eur") + '</ul><p class="note">' + nums("Une carte détenue 3 fois compte 2 exemplaires en trop.") + "</p></section>" + (priciest ? `<section class="block" aria-labelledby="pc-t"><h2 class="ttl" id="pc-t"><span>Tableau d'honneur</span></h2><div class="trio">` + piece("La plus chère", priciest, eur(priciest.price)) + piece("La plus répétée", most, "×" + most.qty) + piece("Dernière arrivée", last, dateFr(last.lastAt).slice(0, 5)) + "</div></section>" : "") + `<section class="block" aria-labelledby="ch-t"><h2 class="ttl" id="ch-t"><span>Par nombre d'exemplaires</span></h2><p class="note">` + nums((unite > 1 ? "Une case = " + unite + " cartes" : "Une case = une carte") + " : combien de cartes vous détenez 1 fois, 2 fois…") + '</p><ul class="bars">' + bars + '</ul></section><a class="continue" href="#/classeur/' + nextP + '"><span class="ct-tx"><span class="ct-k">Continue ?</span><span class="ct-t">' + nums("Page " + nextP + " sur " + pages() + " · " + plural(nextInfo.reste, "carte", "cartes") + " à trouver") + "</span></span>" + ic("droite", "ct-ic") + "</a>";
  };
  function countUp(root) {
    const els = $$("[data-count]", root);
    if (reduced()) return;
    const t0 = performance.now(), dur = 900;
    els.forEach(function(el) {
      el.dataset.final = el.textContent;
    });
    function tick(now) {
      const p = Math.min(1, (now - t0) / dur);
      const e = Math.floor((1 - Math.pow(1 - p, 3)) * 24) / 24;
      els.forEach(function(el) {
        const v = Number(el.dataset.count) * e;
        el.textContent = p >= 1 ? el.dataset.final : el.dataset.fmt === "eur" ? eur(v) : NF0.format(Math.round(v));
      });
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  MOUNT.accueil = function() {
    countUp(screen);
  };

  // themes/arcade/vues/rayon.js
  var VIE = 12;
  var rayon = null;
  var auRayon = null;
  function lum(hex) {
    const h = hex.replace("#", "");
    return [0, 2, 4].map(function(i) {
      const c = parseInt(h.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    }).reduce(function(s, c, i) {
      return s + c * [0.2126, 0.7152, 0.0722][i];
    }, 0);
  }
  function glowOf(t) {
    return lum(t.from) > lum(t.accent) ? t.from : t.accent;
  }
  function mesLivres() {
    return cur.name === "series" ? K.mesSeries : K.mesClasseurs;
  }
  function codeOuvrir(c) {
    return c.kb || "classeur:" + c.id + ":" + (c.niveau || 1);
  }
  function blason(id) {
    let h = 2166136261;
    for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0;
    const tire = function(motifs) {
      h = Math.imul(h ^ h >>> 15, 2246822507) >>> 0;
      return motifs[h % motifs.length];
    };
    const rangees = [
      tire(["...#..", "..#...", ".....#", ".#....", "....#."]),
      tire(["....##", "...###", "..#.##", ".#..##"]),
      tire(["..####", "...###", ".#####"]),
      tire([".##.##", ".#..##", ".##..#"]),
      tire(["######", ".#####", "#.####"]),
      tire(["#.####", "#..###", "######", "..####"]),
      tire(["#..#..", "..##..", "#.#..#", "...#.#"]),
      tire(["..#...", ".#....", "...##.", ".##..#"])
    ].map(function(r) {
      return r + r.split("").reverse().join("").slice(1);
    });
    return '<svg class="fa-blason" viewBox="0 0 11 8"><path d="' + runs(rangees, "#") + '" fill="currentColor"/></svg>';
  }
  function cartouche(c) {
    const t = c.couverture, v = c.voir, pleine = c.pct >= 100;
    const but = c.objectif ? c.objectif.nom : pleine ? "Complet" : "";
    const vie = pleine ? VIE : c.owned ? Math.max(1, Math.min(VIE - 1, Math.round(c.pct * VIE / 100))) : 0;
    const score = (v.cartes ? '<span class="lcd-n"><b>' + c.owned + "</b>/" + c.total + "</span>" : "") + (v.pourcentage ? '<span class="lcd-p">' + c.pct + " %</span>" : "");
    return '<li class="livre' + (c.favori ? " favori" : "") + '" data-kb-livre="' + esc(c.cle) + '"><button type="button" class="cart" data-kb="' + esc(codeOuvrir(c)) + '" aria-label="' + esc(KB.libelleClasseur(c)) + '" style="--from:' + t.from + ";--to:" + t.to + ";--cink:" + t.ink + ";--glow:" + glowOf(t) + ";--matiere:" + c.matiere + ";--vie:" + vie + '"><span class="tranche"><span class="tr-titre">' + nums(esc(c.titre)) + "</span>" + (c.fois ? '<span class="tr-fois">' + esc(c.fois) + "</span>" : "") + '</span><span class="face"><span class="fa-code">' + (v.code ? esc(c.code) : "") + '</span><span class="fa-txt">' + blason(c.id) + '<span class="fa-mots"><span class="fa-titre">' + nums(esc(c.titre)) + "</span>" + (c.sous ? '<span class="fa-sous">' + nums(esc(c.sous)) + "</span>" : "") + '</span></span><span class="lcd">' + (but ? '<span class="lcd-but">' + ic(pleine ? "etoile" : "drapeau") + "<span>" + esc(but) + "</span></span>" : "") + (score ? '<span class="lcd-score">' + score + "</span>" : "") + '<span class="lcd-vie"></span>' + (v.valeur ? '<span class="lcd-val">' + KB.eur(c.valueEur || 0) + "</span>" : "") + "</span></span>" + (c.fois ? '<span class="cart-fois">' + esc(c.fois) + "</span>" : "") + '<span class="cart-coeur">' + ic("coeur") + "</span></button></li>";
  }
  function ecranRayon(r) {
    const n = mesLivres().length;
    const compte = r.name === "classeurs" && KB.texteClasseurs() || plural(n, "série suivie", "séries suivies");
    return '<div class="biblio"><header class="bi-tete"><h1 class="ttl-xl">' + RAYONS[r.name] + '</h1><p class="bi-compte">' + nums(esc(compte)) + "</p></header>" + (n > 1 ? barreRayon(r.name) : "") + '<div class="vitrine"><ul class="rayon" id="rayon"></ul><p class="bi-vide" id="biVide" role="status"></p></div><div class="console" id="console"><span class="co-fente" aria-hidden="true"></span><span class="co-led" aria-hidden="true"></span><button type="button" class="co-b" id="coCoeur">' + ic("coeur") + '<span>Favori</span></button><button type="button" class="btn btn-yel" id="coOuvrir">' + ic("cartouche") + '<span>Ouvrir</span></button><button type="button" class="co-b" id="coCouv" aria-haspopup="dialog">' + ic("palette") + "<span>Couverture</span></button></div></div>";
  }
  VIEWS.series = VIEWS.classeurs = ecranRayon;
  function barreRayon(quoi) {
    const q = KB.bibliotheque.etat().q;
    state.cherche = state.cherche || !!q;
    return '<div class="bi-barre' + (state.cherche ? " cherche" : "") + '" id="biBarre"><button type="button" class="bi-loupe" data-act="chercher" data-biblio-chercher aria-expanded="' + state.cherche + '" aria-label="Chercher un classeur">' + ic("loupe", "lo-ouvrir") + ic("croix", "lo-fermer") + "</button>" + KB.mur.bouton("bi-loupe bi-mur", "ic") + '<input class="bi-q" id="biQ" type="search" data-biblio-q autocomplete="off" spellcheck="false" enterkeyhint="search" placeholder="Nom ou code" aria-label="Chercher un classeur par nom ou code" value="' + esc(q) + '"><div class="bi-filtres" role="group" aria-label="Filtrer les classeurs">' + KB.bibliotheque.filtres(quoi).map(function(f) {
      return '<button type="button" class="bi-f" data-act="filtrer" data-biblio-filtre="' + f.cle + '" aria-pressed="' + f.actif + '"><span>' + f.nom + "</span><b>" + f.n + "</b></button>";
    }).join("") + '</div><button type="button" class="bi-tri" data-act="trier" data-biblio-tri><span class="opt-k">Tri</span><span class="bi-tri-v" id="biTri"></span></button></div>';
  }
  function peindreBarre() {
    if (!$("#biBarre")) return;
    KB.bibliotheque.filtres(cur.name).forEach(function(f) {
      const b = $('[data-biblio-filtre="' + f.cle + '"]');
      if (!b) return;
      b.setAttribute("aria-pressed", String(f.actif));
      $("b", b).textContent = f.n;
      if (f.actif) b.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
    const tri = KB.bibliotheque.tris().find(function(t) {
      return t.actif;
    });
    $("#biTri").textContent = tri.nom;
    $(".bi-tri").setAttribute("aria-label", "Tri : " + tri.nom + " (changer)");
  }
  function peindreRayon() {
    const liste = KB.bibliotheque.liste(cur.name), cles = liste.map(function(c) {
      return c.cle;
    }).join();
    if (cles === auRayon && liste.length) return;
    const premier = auRayon === null, ul = $("#rayon");
    auRayon = cles;
    ul.innerHTML = liste.map(cartouche).join("");
    $("#biVide").innerHTML = liste.length ? "" : ic("question") + "<span>" + nums(esc(KB.bibliotheque.vide(cur.name))) + "</span>";
    if (!liste.length) brancherConsole(null);
    rayon.maj();
    if (premier || reduced()) return;
    ul.classList.remove("range");
    void ul.offsetWidth;
    ul.classList.add("range");
    clearTimeout(ul.kbFin);
    ul.kbFin = setTimeout(function() {
      ul.classList.remove("range");
    }, 520);
  }
  function brancherConsole(c) {
    const ouvrir = $("#coOuvrir"), couv = $("#coCouv"), coeur = $("#coCoeur");
    [ouvrir, couv, coeur].forEach(function(b) {
      b.disabled = !c;
    });
    if (!c) return;
    ouvrir.dataset.kb = codeOuvrir(c);
    ouvrir.setAttribute("aria-label", "Ouvrir " + c.titre);
    couv.dataset.kb = "couverture:" + c.id + ":" + (c.niveau || 1);
    couv.setAttribute("aria-label", "Couverture de " + c.titre);
    coeur.dataset.kb = "favori:" + c.cle;
    coeur.setAttribute("aria-label", "Favori : " + c.titre);
    coeur.setAttribute("aria-pressed", String(c.favori));
  }
  function livre(cle) {
    return mesLivres().find(function(c) {
      return c.cle === cle;
    });
  }
  function inserer(c) {
    const el = $(".livre.est-centre"), suite = function() {
      if (c.courant) go("#/classeur/1");
      else KB.aller(c.kb);
    };
    if (reduced()) {
      suite();
      return;
    }
    if (el.classList.contains("inseree")) return;
    el.classList.add("inseree");
    $("#console").classList.add("chargee");
    setTimeout(function() {
      KB.vibrer(12);
    }, 240);
    setTimeout(suite, 420);
  }
  function pousserRayon(pas) {
    const el = $(".livre.est-centre");
    if (el && (pas > 0 ? el.nextElementSibling : el.previousElementSibling)) rayon.aller(pas);
    else cogner($(".vitrine"), pas);
  }
  function reglerRayon(choix) {
    KB.bibliotheque.regler(choix, cur.name);
    peindreBarre();
    peindreRayon();
  }
  function filtreVoisin(pas) {
    if (!$("#biBarre") || state.cherche) return;
    const f = KB.bibliotheque.filtres(cur.name), i = f.findIndex(function(x) {
      return x.actif;
    });
    reglerRayon({ filtre: f[(i + pas + f.length) % f.length].cle });
  }
  MOUNT.series = MOUNT.classeurs = function(r) {
    auRayon = null;
    rayon = KB.rayon($("#rayon"), { memoire: r.name, centre: function(cle) {
      brancherConsole(livre(cle));
    } });
    peindreBarre();
    peindreRayon();
    const q = $("#biQ");
    if (!q) return;
    q.addEventListener("input", function() {
      reglerRayon({ q: q.value });
    });
    q.addEventListener("keydown", function(e) {
      if (e.key === "Enter") q.blur();
      if (e.key === "Escape") {
        e.stopPropagation();
        $("[data-biblio-chercher]").click();
      }
    });
  };

  // themes/arcade/vues/carte.js
  VIEWS.carte = function(r) {
    const c = BY.get(r.card);
    const prev = OBJ.voisine(c, -1), next = OBJ.voisine(c, 1);
    const suite = OBJ.cartes().indexOf(c) < 0 ? CARDS : OBJ.cartes(), rang = suite.indexOf(c);
    const page = OBJ.page(c.index);
    const tirages = OBJ.tirages(c);
    const own = c.qty > 0;
    let pips = "";
    for (let i = 0; i < Math.min(c.qty, 10); i++) pips += "<i></i>";
    const favNames = FAVS.filter(function(f) {
      return c.favorites.indexOf(f.id) >= 0;
    });
    const isFav = favNames.length > 0;
    return '<nav class="f-nav" aria-label="Cartes voisines">' + (prev ? '<a class="f-step" data-replace data-kb-carte="precedente" href="#/carte/' + prev.index + '" aria-label="Carte précédente : n° ' + prev.index + '">' + ic("gauche") + "<span>" + pad(prev.index) + "</span></a>" : '<span class="f-step off"></span>') + '<p class="f-pos"><span class="f-k">Profil</span><span>' + nums("Carte " + (rang + 1) + " sur " + suite.length) + "</span></p>" + (next ? '<a class="f-step" data-replace data-kb-carte="suivante" href="#/carte/' + next.index + '" aria-label="Carte suivante : n° ' + next.index + '"><span>' + pad(next.index) + "</span>" + ic("droite") + "</a>" : '<span class="f-step off"></span>') + '</nav><h1 class="f-name">' + esc(c.name) + '</h1><div class="f-top"><figure class="f-art' + (own ? "" : " locked") + '"><img src="' + src(c) + '" alt="' + esc(c.name) + ", carte n° " + c.number + '" width="63" height="88">' + (own ? "" : '<figcaption class="lock">' + ic("question") + "<span>Manquante</span></figcaption>") + '</figure><dl class="f-stats"><div class="st"><dt>Numéro</dt><dd class="num">' + c.number + '</dd></div><div class="st"><dt>Valeur</dt><dd class="num yel">' + eur(c.price) + '</dd></div><div class="st"><dt>Exemplaires</dt><dd class="num" id="fQty">' + (own ? "×" + c.qty : "0") + "</dd>" + (OBJ.manque(c).length ? "<dd>" + marqueTirage(c) + "</dd>" : own ? '<dd class="pips" aria-hidden="true">' + pips + "</dd>" : "") + '</div><div class="st"><dt>Rareté</dt><dd class="rar">' + esc(c.rarity) + '</dd></div></dl></div><div class="f-actions"><button type="button" class="btn btn-yel" data-act="add-copy">' + ic("plus") + '<span>Ajouter un exemplaire</span></button><button type="button" class="btn btn-fav' + (isFav ? " on" : "") + '" data-act="fav-toggle" aria-pressed="' + isFav + '">' + ic("coeur") + "<span>Favori</span></button></div>" + (tirages.length ? '<button type="button" class="tirages" data-kb="tirages:' + c.index + '" aria-haspopup="dialog"><span class="ti-k">Tirages</span><span class="ti-l">' + tirages.map(function(x) {
      return '<span class="ti' + (x.manque ? " manque-ici" : x.n ? " la" : "") + '">' + (x.manque ? ic("tirage") : "") + "<span>" + esc(x.nom) + "</span><b>" + (x.manque ? "à trouver" : x.n ? "×" + x.n : "aucun") + "</b></span>";
    }).join("") + "</span>" + ic("droite", "ti-go") + "</button>" : "") + (c.qtyTotale || c.qty ? '<div class="f-actions f-actions--seul"><button type="button" class="btn ceder" data-kb="ceder:' + c.index + '" aria-haspopup="dialog">' + ic("echange") + "<span>Échanger, donner, vendre…</span></button></div>" : "") + '<dl class="f-more"><div><dt>Illustration</dt><dd>' + esc(c.illustrator) + "</dd></div><div><dt>Première arrivée</dt><dd>" + nums(dateFr(c.firstAt)) + "</dd></div><div><dt>Dernière arrivée</dt><dd>" + nums(dateFr(c.lastAt)) + "</dd></div><div><dt>Favoris</dt><dd>" + (favNames.length ? favNames.map(function(f) {
      return '<span class="chip">' + ic("coeur") + esc(f.name) + "</span>";
    }).join(" ") : "Dans aucune liste") + "</dd></div>" + (page ? '<div><dt>Classeur</dt><dd><a class="lnk" href="#/classeur/' + page + '">' + nums("Page " + page + " sur " + pages() + ", pochette " + KB.classeur.place(c).pochette) + "</a></dd></div>" : "") + "</dl>";
  };

  // themes/arcade/vues/ajout.js
  VIEWS.ajout = function() {
    return '<header class="a-head"><h1 class="coin-t">Insert coin</h1><p class="sub">Ajouter des cartes · ' + esc(SERIE.name) + " (" + SERIE.code + ')</p></header><div class="entry"><label class="a-lbl" for="addq">Numéro ou nom de la carte</label><div class="a-field" data-kb-champ>' + ic("piece", "af-ic") + '<input id="addq" type="text" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="' + esc(K.exemple + ", " + K.exempleIndex + " ou " + K.exempleNom) + '" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="sugg"><button type="button" class="a-ok" data-act="add-first" aria-label="Ajouter la première suggestion au lot">' + ic("plus") + '</button><button type="button" class="a-cam" data-kb="camera" aria-label="Lire une carte avec la caméra">' + ic("camera") + '</button></div><ul class="sugg" id="sugg" role="listbox" aria-label="Suggestions" hidden></ul></div><div class="lot-head"><h2 class="ttl"><span>Le lot</span></h2><p class="lot-c" id="lotC"></p></div><ol class="lot" id="lot"></ol><div class="a-foot"><button type="button" class="btn btn-yel wide" data-act="validate" id="validate">' + ic("coche") + "<span>Valider le lot</span></button></div>";
  };
  function paintLot(flash) {
    const lot = state.lot;
    const total = lot.reduce(function(s, l) {
      return s + l.n;
    }, 0);
    const charge = KB.booster.charge(lot, "n"), max = KB.booster.max();
    $("#lotC").innerHTML = KB.booster.repetitions() ? "<b>" + charge + "</b>/" + max + " " + KB.booster.unite(max) + " · <b>" + lot.length + "</b> " + (lot.length > 1 ? "cartes" : "carte") : "<b>" + charge + "</b>/" + max + " " + KB.booster.unite(max) + " · <b>" + total + "</b> " + (total > 1 ? "exemplaires" : "exemplaire");
    const fentes = Math.min(max, Math.max(10, lot.length + (KB.booster.plein(lot, "n") ? 0 : 1)));
    let html = "";
    for (let i = 0; i < Math.max(fentes, lot.length); i++) {
      const l = lot[i];
      if (!l) {
        html += '<li class="slot empty"><span class="sl-rk">' + pad(i + 1, 2) + '</span><span class="sl-dash">' + (i === lot.length ? "Prochaine carte ici" : "— — —") + "</span></li>";
        continue;
      }
      const c = BY.get(l.index);
      html += '<li class="slot fill' + (i === 0 && flash ? " flash" : "") + '"><span class="sl-rk">' + pad(i + 1, 2) + '</span><img class="sl-img" src="' + src(c) + '" alt="" width="63" height="88"><span class="sl-info"><b>' + esc(c.name) + "</b><span>" + c.number + " · " + (c.qty ? "déjà ×" + c.qty : "nouvelle") + "</span>" + KB.lot.puce(l) + '</span><span class="sl-q"><button type="button" class="q-b" data-act="lot-minus" data-i="' + c.index + '" aria-label="' + (l.n > 1 ? "Un de moins" : "Retirer du lot") + " : " + esc(c.name) + '">' + ic(l.n > 1 ? "moins" : "croix") + '</button><b class="q-n" aria-label="' + l.n + ' exemplaires">' + l.n + '</b><button type="button" class="q-b" data-act="lot-plus" data-i="' + c.index + '" aria-label="Un de plus : ' + esc(c.name) + '">' + ic("plus") + "</button></span></li>";
    }
    $("#lot").innerHTML = html;
    $("#validate").disabled = !lot.length;
  }
  function addToLot(index) {
    const i = state.lot.findIndex(function(l) {
      return l.index === index;
    });
    const c = BY.get(index);
    if (!KB.booster.accepte(state.lot, "n", i < 0)) {
      toast(KB.booster.refus());
      return false;
    }
    if (i >= 0) {
      const l = state.lot.splice(i, 1)[0];
      l.n++;
      state.lot.unshift(l);
    } else {
      state.lot.unshift({ index, n: 1 });
    }
    KB.effet("ajout");
    paintLot(true);
    toast(c.name + " · " + c.number + " entre dans le lot");
    return true;
  }
  function suggestions(q) {
    q = fold(q.trim());
    if (!q) return [];
    const m = q.match(/^0*(\d+)(?:\s*\/\s*[A-Za-z0-9]*)?$/);
    if (m) {
      const n = parseInt(m[1], 10);
      const exact = BY.get(n);
      const rest = CARDS.filter(function(c) {
        return c !== exact && String(c.index).indexOf(m[1]) === 0;
      });
      return (exact ? [exact] : []).concat(rest).slice(0, 6);
    }
    const starts = [], has = [];
    CARDS.forEach(function(c) {
      const nm = fold(c.name);
      if (nm.indexOf(q) === 0) starts.push(c);
      else if (nm.indexOf(q) > 0) has.push(c);
    });
    return starts.concat(has).slice(0, 6);
  }
  function paintSugg() {
    const input = $("#addq"), box = $("#sugg");
    const list = suggestions(input.value);
    if (!input.value.trim()) {
      box.hidden = true;
      input.setAttribute("aria-expanded", "false");
      return;
    }
    box.hidden = false;
    input.setAttribute("aria-expanded", "true");
    box.innerHTML = list.length ? list.map(function(c, i) {
      return '<li role="option" aria-selected="' + (i === 0) + '"><button type="button" class="sg' + (i === 0 ? " first" : "") + '" data-act="sugg" data-i="' + c.index + '"><img src="' + src(c) + '" alt="" width="63" height="88"><span class="sg-no">' + c.number + '</span><span class="sg-nm">' + esc(c.name) + '</span><span class="sg-q">' + (c.qty ? "×" + c.qty : "nouvelle") + "</span></button></li>";
    }).join("") : '<li class="sg-none">' + nums("Aucune carte : essayez un numéro (1 à " + CARDS.length + ") ou un autre nom.") + "</li>";
  }
  MOUNT.ajout = function() {
    paintLot(false);
    KB.lecteur.brancher({
      ajouter: function(c) {
        return addToLot(c.index) ? void 0 : "plein";
      },
      retirer: function(c) {
        retirerDuLot(c.index);
      },
      ligne: function(c) {
        return state.lot.find(function(l) {
          return l.index === c.index;
        });
      },
      valider: validerLot
    });
    const input = $("#addq");
    input.addEventListener("input", paintSugg);
    input.addEventListener("keydown", function(e) {
      if (e.key === "Enter") {
        e.preventDefault();
        addFirst();
      }
      if (e.key === "Escape") {
        input.value = "";
        paintSugg();
      }
    });
  };
  function addFirst() {
    const input = $("#addq");
    const list = suggestions(input.value);
    if (!list.length) {
      toast(input.value.trim() ? "Aucune carte ne correspond" : "Tapez un numéro ou un nom");
      return;
    }
    if (addToLot(list[0].index)) {
      input.value = "";
      paintSugg();
      input.focus();
    }
  }
  function retirerDuLot(index) {
    const i = state.lot.findIndex(function(l) {
      return l.index === index;
    });
    if (i < 0) return;
    if (state.lot[i].n > 1) state.lot[i].n--;
    else state.lot.splice(i, 1);
    paintLot(false);
  }
  function validerLot() {
    if (!state.lot.length) {
      toast("Le lot est vide");
      return;
    }
    KB.ajouterLot(state.lot.map(function(l) {
      return { index: l.index, qty: l.n, tirages: l.tirages };
    }));
    let n = 0;
    const k = state.lot.length;
    state.lot.forEach(function(l) {
      const c = BY.get(l.index);
      c.qty += l.n;
      n += l.n;
      c.firstAt = c.firstAt || TODAY;
      c.lastAt = TODAY;
    });
    state.credits += n;
    state.lot = [];
    paintLot(false);
    syncPanel();
    celebrate("Lot validé", "+" + n + " " + (n > 1 ? "exemplaires" : "exemplaire") + " · " + k + " " + (k > 1 ? "cartes" : "carte"));
  }
  function celebrate(title, sub) {
    const el = document.createElement("div");
    el.className = "bonus";
    el.setAttribute("role", "status");
    el.innerHTML = '<p class="bn-t">' + title + '</p><p class="bn-s">' + sub + "</p>";
    $("#crt").appendChild(el);
    setTimeout(function() {
      el.classList.add("leaving");
    }, 1700);
    setTimeout(function() {
      el.remove();
    }, 1950);
  }

  // themes/arcade/console.js
  var ORDER = ["accueil", "series", "classeurs", "cartes"];
  function pressFx(el) {
    if (!el) return;
    el.classList.remove("hit");
    void el.offsetWidth;
    el.classList.add("hit");
    setTimeout(function() {
      el.classList.remove("hit");
    }, 160);
  }
  function dpad(dir) {
    pressFx($(".dp." + dir));
    if (cur.q.menu === "1") {
      moveCursor(dir);
      return;
    }
    const sheet = $(".sheet .sh-body");
    const h = dir === "left" || dir === "right";
    const step = dir === "left" || dir === "up" ? -1 : 1;
    if (cur.name === "classeur") {
      if (h) {
        turn(step);
        return;
      }
      const p = nextMissing(cur.page, step);
      if (p) turn(0, p);
      else toast("Toutes les pages sont complètes");
      return;
    }
    if (RAYONS[cur.name]) {
      if (h) pousserRayon(step);
      else filtreVoisin(step);
      return;
    }
    if (!h) {
      const sc = sheet || screen;
      sc.scrollBy({ top: step * sc.clientHeight * 0.6, behavior: reduced() ? "auto" : "smooth" });
      return;
    }
    if (cur.name === "carte") {
      const c = OBJ.voisine(cur.card, step);
      if (c) replace("#/carte/" + c.index);
      else toast(step > 0 ? "Dernière carte" : "Première carte");
      return;
    }
    if (cur.name === "cartes") {
      const i = VUES.findIndex(function(v) {
        return v.id === state.filters.vue;
      });
      state.filters.vue = VUES[(i + step + VUES.length) % VUES.length].id;
      refreshCheats();
      toast("Vue : " + VUES.find(function(v) {
        return v.id === state.filters.vue;
      }).label);
      return;
    }
    let k = ORDER.indexOf(cur.name);
    if (k < 0) k = 0;
    const nx = ORDER[(k + step + ORDER.length) % ORDER.length];
    replace("#/" + nx);
  }
  function btnA() {
    pressFx($("#btnA"));
    if (cur.q.menu === "1") {
      activateTile($(".menu .sel"));
      return;
    }
    setFlag("menu", true);
  }
  function back() {
    pressFx($("#btnB"));
    if (cur.q.menu === "1") return setFlag("menu", false);
    if (cur.q.reglages) return setFlag("reglages", false);
    if (cur.q.filtres) return setFlag("filtres", false);
    if (depth() > 0) {
      history.back();
      return;
    }
    if (cur.name === "carte") {
      replace("#/cartes");
      return;
    }
    if (cur.name === "classeur") {
      replace("#/classeurs");
      return;
    }
    if (cur.name !== "accueil") {
      replace("#/accueil");
      return;
    }
    toast("Vous êtes déjà à l’accueil");
  }
  function insertCoin() {
    const coin = $("#coin");
    if (!reduced()) {
      coin.classList.remove("drop");
      void coin.offsetWidth;
      coin.classList.add("drop");
    }
    if (cur.name === "ajout" && cur.q.menu !== "1") {
      const i = $("#addq");
      if (i) i.focus();
      return;
    }
    setTimeout(function() {
      go("#/ajout");
    }, reduced() ? 0 : 180);
  }

  // themes/arcade/actions.js
  var ACT = {
    reglages: function() {
      setFlag("reglages", true);
    },
    "close-sheet": function() {
      setFlag("reglages", false);
    },
    prev: function() {
      turn(-1);
    },
    next: function() {
      turn(1);
    },
    "toggle-mark": function(b) {
      state.mark = !state.mark;
      b.setAttribute("aria-checked", String(state.mark));
      paintBinder(cur.page, state.mark);
    },
    "next-missing": function() {
      const p = nextMissing(cur.page, 1);
      if (!p) return;
      fermerPuis("reglages", function() {
        turn(0, p);
      });
    },
    cheats: function() {
      setFlag("filtres", cur.q.filtres !== "1");
    },
    tri: function(b) {
      const i = TRIS.findIndex(function(x) {
        return x.id === state.filters.tri;
      });
      const t = TRIS[(i + Number(b.dataset.step) + TRIS.length) % TRIS.length];
      state.filters.tri = t.id;
      state.filters.dir = t.dir;
      refreshCheats();
    },
    dir: function() {
      state.filters.dir = state.filters.dir === "asc" ? "desc" : "asc";
      refreshCheats();
    },
    fav: function(b) {
      const i = FAVOPTS.findIndex(function(x) {
        return x.id === state.filters.fav;
      });
      state.filters.fav = FAVOPTS[(i + Number(b.dataset.step) + FAVOPTS.length) % FAVOPTS.length].id;
      refreshCheats();
    },
    "reset-cheats": function() {
      state.filters.vue = "toutes";
      state.filters.tri = "numero";
      state.filters.dir = "asc";
      state.filters.fav = "";
      refreshCheats();
      toast("Codes désactivés");
    },
    "add-copy": function() {
      const c = BY.get(cur.card);
      KB.ajouterExemplaire(c);
      c.qty++;
      c.firstAt = c.firstAt || TODAY;
      c.lastAt = TODAY;
      state.credits++;
      const y = screen.scrollTop;
      screen.innerHTML = '<div class="view">' + VIEWS.carte(cur) + "</div>";
      screen.scrollTop = y;
      const art = $(".f-art");
      if (art && !reduced()) art.insertAdjacentHTML("beforeend", '<span class="oneup" aria-hidden="true">1UP</span>');
      syncPanel();
      toast(c.name + " : ×" + c.qty);
    },
    "fav-toggle": function() {
      const c = BY.get(cur.card), id = FAVS[0] && FAVS[0].id;
      if (!id) {
        toast("Créez d’abord une liste de favoris");
        return;
      }
      if (!KB.peutFavori(c)) return;
      const i = c.favorites.indexOf(id);
      KB.favori(c, id, i < 0);
      if (i >= 0) c.favorites.splice(i, 1);
      else c.favorites.push(id);
      const y = screen.scrollTop;
      screen.innerHTML = '<div class="view">' + VIEWS.carte(cur) + "</div>";
      screen.scrollTop = y;
      const fb = $(".btn-fav");
      if (fb) fb.focus({ preventScroll: true });
      toast(i >= 0 ? "Retirée de « " + FAVS[0].name + " »" : "Ajoutée à « " + FAVS[0].name + " »");
    },
    filtrer: function(b) {
      reglerRayon({ filtre: b.dataset.biblioFiltre });
    },
    trier: function() {
      const t = KB.bibliotheque.tris(), i = t.findIndex(function(x) {
        return x.actif;
      });
      reglerRayon({ tri: t[(i + 1) % t.length].cle });
      rayon.aller($(".livre"), "auto");
    },
    chercher: function() {
      const q = $("#biQ"), b = $(".bi-loupe");
      state.cherche = !state.cherche;
      $("#biBarre").classList.toggle("cherche", state.cherche);
      b.setAttribute("aria-expanded", String(state.cherche));
      b.setAttribute("aria-label", state.cherche ? "Fermer la recherche" : "Chercher un classeur");
      if (state.cherche) {
        q.focus();
        return;
      }
      if (q.value) {
        q.value = "";
        reglerRayon({ q: "" });
      }
      b.focus();
    },
    "add-first": addFirst,
    sugg: function(b) {
      if (addToLot(Number(b.dataset.i))) {
        const input = $("#addq");
        input.value = "";
        paintSugg();
        input.focus();
      }
    },
    "lot-plus": function(b) {
      addToLot(Number(b.dataset.i));
    },
    "lot-minus": function(b) {
      retirerDuLot(Number(b.dataset.i));
    },
    validate: function() {
      validerLot();
    }
  };

  // themes/arcade/index.js
  function redessiner(e) {
    if (cur.name === "ajout") return;
    if (cur.name === "classeur") {
      cur.page = e.page;
      cur.key = "classeur/" + e.page;
      history.replaceState(history.state, "", hashOf(cur, cur.q));
    }
    const y = screen.scrollTop;
    renderScreen(cur, null);
    screen.scrollTop = y;
    syncOverlays(cur);
  }
  function boot() {
    buildSprite();
    trouverPieces();
    $("#logo").innerHTML = logoSVG();
    $$(".dp").forEach(function(b) {
      b.innerHTML = ic({ up: "haut", down: "bas", left: "gauche", right: "droite" }[b.dataset.dir]);
      b.addEventListener("click", function() {
        dpad(b.dataset.dir);
      });
    });
    $("#btnA").addEventListener("click", btnA);
    $("#btnB").addEventListener("click", back);
    $("#coin").addEventListener("click", insertCoin);
    $("#coin").addEventListener("animationend", function() {
      $("#coin").classList.remove("drop");
    });
    window.addEventListener("click", function(e) {
      const b = e.target.closest && e.target.closest(".cart, #coOuvrir");
      if (!b) return;
      const c = livre((b.closest(".livre") || $(".livre.est-centre")).dataset.kbLivre), el = b.closest(".livre");
      if (el && !rayon.estCentre(el)) return;
      e.preventDefault();
      e.stopPropagation();
      inserer(c);
    }, true);
    document.addEventListener("click", function(e) {
      const a = e.target.closest('a[href^="#/"]');
      if (a) {
        e.preventDefault();
        if (a.hasAttribute("data-replace")) replace(a.getAttribute("href"));
        else go(a.getAttribute("href"));
        return;
      }
      const t = e.target.closest("[data-act],[data-go],[data-vue],[data-page],[data-tile]");
      if (!t) return;
      if (t.dataset.tile) {
        activateTile(t);
        return;
      }
      if (t.dataset.vue) {
        state.filters.vue = t.dataset.vue;
        refreshCheats();
        return;
      }
      if (t.dataset.page) {
        const p = Number(t.dataset.page);
        fermerPuis("reglages", function() {
          turn(0, p);
        });
        return;
      }
      if (t.dataset.go) {
        go(t.dataset.go);
        return;
      }
      if (ACT[t.dataset.act]) ACT[t.dataset.act](t, e);
    });
    document.addEventListener("keydown", function(e) {
      if (e.defaultPrevented) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      const map = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
      if (map[e.key] && !typing) {
        if ((e.key === "ArrowUp" || e.key === "ArrowDown") && cur.q.menu !== "1" && cur.name !== "classeur") return;
        e.preventDefault();
        dpad(map[e.key]);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        back();
        return;
      }
      if (cur.q.menu === "1" && (e.key === "Enter" || e.key === " ") && e.target.closest && e.target.closest(".menu")) {
        e.preventDefault();
        activateTile(e.target.closest("[data-tile]") || $(".menu .sel"));
      }
    });
    layer.addEventListener("focusin", function(e) {
      const t = e.target.closest && e.target.closest(".menu [data-tile]");
      if (t && !t.classList.contains("sel")) selectTile(t.dataset.tile);
    });
    OBJ.quandChange(redessiner);
    KB.bibliotheque.quandChange(function(cle, oui) {
      const el = $('[data-kb-livre="' + cle + '"]');
      if (!el) return;
      el.classList.toggle("favori", oui);
      $(".cart", el).setAttribute("aria-label", KB.libelleClasseur(livre(cle)));
      peindreBarre();
      if (KB.bibliotheque.etat().filtre === "favoris") peindreRayon();
    });
    window.addEventListener("popstate", route);
    window.addEventListener("hashchange", route);
    if (!history.state) history.replaceState({ d: 0 }, "", location.hash || "#/accueil");
    route();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
