/** La valeur des cartes du classeur, quand elle est demandée. */
export function CoverValue({ value }) {
  return value ? <p className="tabular text-[0.66rem] font-semibold opacity-95">{value}</p> : null;
}
