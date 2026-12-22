import type { Signature } from './signature.model';

/** Une ligne de journal : la même forme chez Kibôtos et au back-office. */
export interface AuditLine {
  readonly _id: string;
  readonly at: string;
  readonly actor: Signature;
  readonly action: string;
  readonly target: { readonly type: string; readonly id: string | null; readonly label: string };
  readonly changes?: { readonly field: string; readonly from: unknown; readonly to: unknown }[];
  readonly comment?: string | null;
}
