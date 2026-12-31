/**
 * CORS pour l'application mobile native, qui vit sur une autre origine que le
 * serveur. Sans `Allow-Credentials` : le navigateur n'y joint jamais le
 * cookie de session, seul le jeton `Authorization` passe. Une page tierce ne
 * peut donc rien faire au nom d'un collectionneur connecté sur le web.
 */
export function appCors(allowed) {
  return (req, res, next) => {
    const origin = req.headers.origin;
    if (!origin || !allowed().includes(origin)) return next();
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    if (req.method !== 'OPTIONS') return next();
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-Kibotos-Category, X-Kibotos-Client');
    res.setHeader('Access-Control-Max-Age', '600');
    return res.status(204).end();
  };
}
