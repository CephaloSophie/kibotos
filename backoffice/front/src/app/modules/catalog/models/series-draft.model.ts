export interface SeriesDraft {
  name: string;
  setNumber: string;
  code: string;
  language: string;
  categoryId: string;
  releaseDate: string;
  printedTotal: number | null;
  boosterSize: number | null;
  boosterRepeats: boolean;
  source: string;
  priceSource: string;
  notes: string;
}
