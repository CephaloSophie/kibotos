/** Un réglage par sujet. `version` empêche un membre d'écraser ce qu'un autre vient d'enregistrer. */
export interface SettingDocument {
  _id: string;
  value: unknown;
  version: number;
  updatedAt: Date;
  updatedBy: string;
}
