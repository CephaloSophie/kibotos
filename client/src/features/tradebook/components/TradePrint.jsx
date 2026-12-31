/** Sur le papier : les numéros par série, sans l'écran autour. Toute la liste, pas seulement la page affichée. */
export function TradePrint({ title, lines }) {
  return (
    <section className="tpl-print-only" aria-hidden="true">
      <h1>{title}</h1>
      {lines.map((line) => (
        <div key={line.title}>
          <h2>{line.title}</h2>
          <p>{line.numbers}</p>
        </div>
      ))}
    </section>
  );
}
