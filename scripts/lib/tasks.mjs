import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';

/** Lance une commande et garde ce qu'elle écrit : on ne le montre que si elle échoue. */
function run({ command, args, cwd, env }) {
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn(command, args, { cwd, env: { ...process.env, ...env } });
    let output = '';
    for (const stream of [child.stdout, child.stderr]) stream.on('data', (chunk) => { output += chunk; });
    child.on('error', (err) => { output += err.message; });
    child.on('close', (code) => resolve({ ok: code === 0, output, seconds: (Date.now() - started) / 1000 }));
  });
}

/** Autant de tâches à la fois que la moitié des processeurs, quatre au plus : la machine reste utilisable. */
const LANES = Math.min(4, Math.max(1, Math.floor(availableParallelism() / 2)));

/** Fait passer toutes les tâches, quelques-unes à la fois ; `onDone` reçoit chacune dès qu'elle finit. */
export async function runAll(tasks, onDone, lanes = LANES) {
  const queue = [...tasks];
  const results = [];
  await Promise.all(Array.from({ length: Math.min(lanes, queue.length) }, async () => {
    for (let task = queue.shift(); task; task = queue.shift()) {
      const result = { ...task, ...await run(task) };
      results.push(result);
      onDone(result);
    }
  }));
  return results;
}
