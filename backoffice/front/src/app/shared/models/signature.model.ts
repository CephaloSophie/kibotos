/** Qui a fait une action, figé au moment où il l'a faite. */
export interface Signature {
  readonly _id: string | null;
  readonly username: string;
  readonly displayName: string;
  readonly role: string;
}
