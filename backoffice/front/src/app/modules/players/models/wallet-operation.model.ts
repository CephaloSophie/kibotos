export interface WalletOperation {
  readonly _id: string;
  readonly at: string;
  readonly type: string;
  readonly label: string;
  readonly status: string;
  readonly effect: { readonly diamonds: number; readonly vipDays: number; readonly scans: number; readonly binders: { readonly name: string }[] };
  readonly actor: { readonly displayName: string } | null;
}
