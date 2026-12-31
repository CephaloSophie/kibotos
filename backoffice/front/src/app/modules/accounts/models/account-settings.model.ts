/** `null` : sans limite. */
export interface AccountSettings {
  freeBinders: number;
  freeBinderCapacity: number | null;
  freeScansPerDay: number | null;
  vipScansPerDay: number | null;
  vipExtraBinders: number;
  welcome: { diamonds: number; vipDays: number; scans: number };
}
