/** Le petit signe de rareté, en tête de chaque page. */
export function Rarete({ forme = 'cercle' }) {
  const formes = {
    cercle: <circle cx="6" cy="6" r="4.2" />,
    losange: <path d="M6 1.2 10.8 6 6 10.8 1.2 6Z" />,
    etoile: <path d="M6 .9 7.5 4.3 11.2 4.6 8.4 7 9.3 10.7 6 8.8 2.7 10.7 3.6 7 .8 4.6 4.5 4.3Z" />,
    eclat: <path d="M6 .6C6.6 4.4 7.6 5.4 11.4 6 7.6 6.6 6.6 7.6 6 11.4 5.4 7.6 4.4 6.6.6 6 4.4 5.4 5.4 4.4 6 .6Z" />,
  };
  return <svg className="rarete" viewBox="0 0 12 12" aria-hidden="true">{formes[forme]}</svg>;
}
