/** Arguments d'une commande : `flag('--replace')`, `option('--user')`, et ce qui reste. */
export function readArgs(argv = process.argv.slice(2)) {
  return {
    flag: (name) => argv.includes(name),
    option: (name) => {
      const i = argv.indexOf(name);
      return i >= 0 ? argv[i + 1] : undefined;
    },
    positional: argv.filter((a) => !a.startsWith('--')),
  };
}
