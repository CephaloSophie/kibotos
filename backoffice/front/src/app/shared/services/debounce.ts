/** N'exécute que le dernier appel d'une rafale : une recherche n'interroge pas le serveur à chaque lettre. */
export function debounce(task: () => void, ms = 250): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return () => {
    clearTimeout(timer);
    timer = setTimeout(task, ms);
  };
}
