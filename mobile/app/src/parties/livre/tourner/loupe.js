/** Agrandir le classeur à deux doigts, et le faire glisser sans jamais le perdre hors de l'écran. */
const MAX = 4;

/** `point` : un évènement, ou { clientX, clientY }, dans le repère de la scène (elle peut être tournée). */
export function loupe(scene, album, point) {
  let zoom = { k: 1, x: 0, y: 0 };

  function poser() {
    const W = scene.clientWidth, H = scene.clientHeight;
    if (zoom.k <= 1.02) zoom = { k: 1, x: 0, y: 0 };
    const bx = Math.max(0, (album.offsetWidth * zoom.k - W) / 2 + 12), by = Math.max(0, (album.offsetHeight * zoom.k - H) / 2 + 12);
    zoom.x = Math.max(-bx, Math.min(bx, zoom.x));
    zoom.y = Math.max(-by, Math.min(by, zoom.y));
    album.style.transform = zoom.k === 1 ? '' : 'translate(' + zoom.x.toFixed(1) + 'px,' + zoom.y.toFixed(1) + 'px) scale(' + zoom.k.toFixed(3) + ')';
    scene.classList.toggle('scene--zoom', zoom.k > 1);
  }
  function centre() {
    const r = scene.getBoundingClientRect(), a = point({ clientX: r.left, clientY: r.top }), b = point({ clientX: r.right, clientY: r.bottom });
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }

  return {
    echelle: function () { return zoom.k; },
    agrandie: function () { return zoom.k > 1; },
    entiere: function () { zoom = { k: 1, x: 0, y: 0 }; poser(); },
    /** Agrandir sans que le point visé bouge sous le doigt. */
    agrandir: function (k, p) {
      const c = centre(), avant = zoom.k;
      k = Math.max(1, Math.min(MAX, k));
      zoom.x = (p.x - c.x) - (p.x - c.x - zoom.x) * k / avant;
      zoom.y = (p.y - c.y) - (p.y - c.y - zoom.y) * k / avant;
      zoom.k = k;
      poser();
    },
    glisser: function (dx, dy) { zoom.x += dx; zoom.y += dy; poser(); }
  };
}
