import { Coffre } from './elements/Coffre.jsx';

export function Couverture({ t, version }) {
  // Le reflet de la fenêtre holographique suit le pointeur, comme une carte brillante qu'on incline.
  const reflet = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
    e.currentTarget.style.setProperty('--my', `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
  };
  return (
    <div className="couverture" onPointerMove={reflet}>
      <span className="couverture__cadre" aria-hidden="true" />
      <div className="couverture__haut">
        <p className="couverture__grec" aria-hidden="true">ΚΙΒΩΤΟΣ</p>
        <h1 className="couverture__nom">Kibôtos</h1>
        <p className="couverture__sous">{t.couverture.sous}</p>
      </div>
      <div className="couverture__fenetre" aria-hidden="true">
        <span className="couverture__holo" />
        <Coffre className="couverture__coffre" />
      </div>
      <div className="couverture__bas">
        <p className="couverture__maison">Cephalo Sophie</p>
        <p className="couverture__edition">{t.couverture.edition} {version}</p>
      </div>
    </div>
  );
}
