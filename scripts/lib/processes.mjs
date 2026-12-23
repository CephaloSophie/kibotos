import { spawn } from 'node:child_process';

/** Plusieurs processus qui vivent ensemble : l'un tombe ou l'utilisateur arrête, tous s'arrêtent. */
export class ProcessGroup {
  #children = [];
  #stopping = false;

  constructor(cwd) {
    this.cwd = cwd;
    for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => this.stop());
  }

  start(command, args, { cwd = this.cwd, env = {} } = {}) {
    const child = spawn(command, args, { cwd, stdio: 'inherit', env: { ...process.env, ...env } });
    child.on('exit', (code) => this.stop(code ?? 0));
    this.#children.push(child);
    return child;
  }

  /** Chacun finit ce qu'il a en cours ; on rend la main quand le dernier est parti. */
  stop(code = 0) {
    if (!this.#stopping) {
      this.#stopping = true;
      process.exitCode = code;
      for (const child of this.#children) child.kill('SIGINT');
    }
    if (this.#children.every((child) => child.exitCode !== null || child.signalCode !== null)) process.exit();
  }
}
