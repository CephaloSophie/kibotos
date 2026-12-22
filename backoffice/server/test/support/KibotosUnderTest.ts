/** Un vrai Kibôtos, sur sa base jetable : celui de `server/test/helpers.js`, écrit en JavaScript. */
export interface KibotosUnderTest {
  readonly serviceBase: string;
  readonly category: { _id: unknown };
  makeUser(username: string, role?: string): Promise<{
    user: { _id: unknown };
    client: {
      get(url: string): Promise<{ status: number; data: any }>;
      post(url: string, body?: unknown): Promise<{ status: number; data: any }>;
    };
  }>;
  stop(): Promise<void>;
}
