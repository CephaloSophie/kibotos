export interface ApiAnswer {
  readonly status: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- un test lit librement la réponse qu'il vérifie
  readonly data: any;
  readonly headers: Headers;
}

/** Client du back-office, avec son cookie de session. */
export class ApiClient {
  private cookie = '';

  constructor(private readonly base: string) {}

  get(url: string): Promise<ApiAnswer> { return this.req('GET', url); }
  post(url: string, body: unknown = {}): Promise<ApiAnswer> { return this.req('POST', url, body); }
  put(url: string, body: unknown): Promise<ApiAnswer> { return this.req('PUT', url, body); }
  patch(url: string, body: unknown): Promise<ApiAnswer> { return this.req('PATCH', url, body); }
  del(url: string): Promise<ApiAnswer> { return this.req('DELETE', url); }

  async req(method: string, url: string, body?: unknown, extra: Record<string, string> = {}): Promise<ApiAnswer> {
    const res = await fetch(this.base + url, {
      method,
      headers: { ...(this.cookie ? { cookie: this.cookie } : {}), ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...extra },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const set = res.headers.getSetCookie()[0];
    if (set) this.cookie = set.split(';')[0] ?? '';
    const text = await res.text();
    let data: unknown = text;
    try { data = JSON.parse(text); } catch { /* réponse non JSON */ }
    return { status: res.status, data, headers: res.headers };
  }

  async login(username: string, password: string): Promise<this> {
    const res = await this.post('/api/auth/login', { username, password });
    if (res.status !== 200) throw new Error(`Connexion de ${username} : ${res.status} ${JSON.stringify(res.data)}`);
    return this;
  }
}
