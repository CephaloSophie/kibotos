const FORMAT_DOC = `{
  "format": "pokedex-collection/1",
  "favorites": [{ "name": "Pépites", "emoji": "✨", "color": "#f5b301" }],
  "series":   [{ "setNumber": "103", "tracked": true }],
  "cards": [
    { "ref": "001/103", "quantity": 2,
      "acquiredAt": ["2026-01-15", "2026-03-02"],
      "tags": ["échange"], "favorites": ["Pépites"] },
    { "ref": "051/103", "quantity": 1 }
  ]
}`;

/** Le format exigé d'un fichier de cartes possédées. */
export function CollectionFormatHelp() {
  return (
            <details className="mt-4 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)]/50 p-3.5">
              <summary className="cursor-pointer text-[0.84rem] font-medium">
                Format exigé pour un fichier de cartes possédées
              </summary>
              <p className="mt-2 text-[0.8rem] text-muted">
                Le fichier doit se déclarer avec <code className="tabular">"format"</code> :
                sans cette ligne il est refusé, pour qu'un export de série ne puisse pas
                écraser votre collection par erreur. Tout le reste est facultatif.
              </p>
              <pre className="tabular mt-2 overflow-x-auto rounded-xl bg-[var(--surface-3)] p-3 text-[0.72rem] leading-relaxed">
    {FORMAT_DOC}
              </pre>
              <ul className="mt-2 space-y-1 text-[0.78rem] text-muted">
                <li>• <strong>ref</strong> — « 001/103 », ou <strong>number</strong> + <strong>setNumber</strong>.</li>
                <li>• <strong>quantity</strong> — entier de 1 à 999 ; absent vaut 1.</li>
                <li>• <strong>acquiredAt</strong> — une date par exemplaire, « 2026-12-13 » ou ISO complet.</li>
                <li>• <strong>tags</strong>, <strong>favorites</strong>, <strong>note</strong> — facultatifs ; les listes de favoris citées sont créées si elles manquent.</li>
                <li>• Une référence répétée voit ses quantités additionnées, et un fichier non conforme est refusé en entier.</li>
              </ul>
            </details>
  );
}
