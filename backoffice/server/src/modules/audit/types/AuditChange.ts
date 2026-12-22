export interface AuditChange {
  readonly field: string;
  readonly from: unknown;
  readonly to: unknown;
}
