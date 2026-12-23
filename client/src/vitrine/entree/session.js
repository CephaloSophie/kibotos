async function appeler(chemin, corps) {
  const res = await fetch(`/api${chemin}`, {
    method: corps ? 'POST' : 'GET',
    headers: { Accept: 'application/json', ...(corps ? { 'Content-Type': 'application/json' } : {}) },
    body: corps ? JSON.stringify(corps) : undefined,
    credentials: 'same-origin',
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Erreur ${res.status}`);
    err.statut = res.status;
    throw err;
  }
  return data;
}

/** Les mêmes appels que l'écran de connexion de l'application. */
export const session = {
  config: () => appeler('/auth/config'),
  moi: () => appeler('/auth/me'),
  connexion: (corps) => appeler('/auth/login', { ...corps, client: 'web' }),
  inscription: (corps) => appeler('/auth/register', corps),
  deconnexion: () => appeler('/auth/logout', {}),
};
