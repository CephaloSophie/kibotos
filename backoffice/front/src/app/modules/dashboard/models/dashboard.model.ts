import type { AuditLine } from '../../../shared/models/audit-line.model';

/** Les compteurs d'un jour ; un compteur absent vaut zéro. */
export interface EconomyDay {
  readonly day: string;
  readonly connections?: number;
  readonly scans?: number;
  readonly purchases?: number;
  readonly binders?: number;
  readonly diamondsGranted?: number;
  readonly diamondsSpent?: number;
}

export interface Dashboard {
  readonly overview: {
    readonly series: Partial<Record<string, number>>;
    readonly categories: Partial<Record<string, number>>;
    readonly cards: number;
    readonly accounts: number;
    readonly pendingForMe: { readonly _id: string; readonly label: string; readonly type: string }[];
    readonly sentPending: number;
    readonly recent: AuditLine[];
  };
  readonly summary: { readonly accounts: number; readonly wallets: number; readonly vip: number } | null;
  readonly days: EconomyDay[] | null;
}
