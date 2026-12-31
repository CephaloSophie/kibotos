/** Compteur d'essais en mémoire, sur fenêtre glissante : un seul processus le tient. */
export class RateLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(private readonly max: number, private readonly windowMs: number) {
    setInterval(() => this.sweep(), 60_000).unref();
  }

  /** Secondes à attendre, ou 0 si l'essai est admis (et compté). */
  take(key: string): number {
    const now = Date.now();
    const recent = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    if (recent.length >= this.max) return Math.ceil((this.windowMs - (now - recent[0]!)) / 1000);
    recent.push(now);
    this.hits.set(key, recent);
    return 0;
  }

  reset(key: string): void {
    this.hits.delete(key);
  }

  private sweep(): void {
    const now = Date.now();
    for (const [key, times] of this.hits) if (times.every((t) => now - t >= this.windowMs)) this.hits.delete(key);
  }
}
