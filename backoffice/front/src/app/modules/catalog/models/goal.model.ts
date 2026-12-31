export type GoalKey = 'principal' | 'master' | 'ultra';

/** Ce que « finir la série » demande : des cartes (« 1-103 » ou « * ») et, pour chacune, des tirages. */
export interface Goal {
  readonly key: GoalKey;
  readonly cards: string;
  /** `null` : un seul exemplaire suffit ; « * » : tous les tirages de la carte ; sinon ceux de la liste. */
  readonly versions: '*' | readonly string[] | null;
  readonly note: string | null;
}

export interface GoalCard {
  readonly index: number;
  readonly number: string;
  readonly name: string;
  readonly rarity: string | null;
  readonly versions: readonly string[];
}

export interface SeriesGoals {
  readonly goals: readonly Goal[];
  readonly cards: readonly GoalCard[];
}

/** Quels tirages réunir : un seul suffit, ceux qu'on choisit, ou tous. */
export type PrintingMode = 'one' | 'some' | 'all';

/** Un objectif en cours de réglage ; `on` faux : la série ne l'a pas. */
export interface GoalDraft {
  readonly key: GoalKey;
  readonly on: boolean;
  readonly cards: string;
  readonly mode: PrintingMode;
  readonly versions: readonly string[];
  readonly note: string;
}
