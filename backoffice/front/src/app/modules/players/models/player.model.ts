export interface PlayerRow {
  readonly _id: string;
  readonly username: string;
  readonly displayName: string;
  readonly email: string | null;
  readonly status: 'active' | 'disabled';
  readonly maxBinders: number | null;
  readonly createdAt: string;
  readonly lastLoginAt: string | null;
  readonly cards: number;
  readonly copies: number;
  readonly bindersUsed: number;
  readonly diamonds: number;
  readonly vipUntil: string | null;
}

export interface Player extends Omit<PlayerRow, 'bindersUsed' | 'diamonds' | 'vipUntil'> {
  readonly binders: { readonly used: number; readonly max: number; readonly remaining: number; readonly custom: boolean };
  readonly scans: { readonly limit: number | null; readonly used: number; readonly credits: number; readonly remaining: number | null };
  readonly wallet: {
    readonly diamonds: number;
    readonly vipUntil: string | null;
    readonly scanCredits: number;
    readonly streak: number;
    readonly binders: { readonly name: string; readonly capacity: number | null }[];
  };
}
