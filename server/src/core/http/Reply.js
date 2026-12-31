/**
 * Une réponse qui dit plus que son contenu : un code, un cookie, un fichier à
 * télécharger. Un cas d'usage qui n'en a pas besoin rend simplement sa valeur.
 */
export class Reply {
  constructor(body, { status = null, headers = {} } = {}) {
    this.body = body;
    this.status = status;
    this.headers = headers;
  }

  /** `201` à la première exécution d'une opération, `200` quand elle est rejouée. */
  static operation(body, { replayed }) {
    return new Reply(body, { status: replayed ? 200 : 201 });
  }

  /** Un fichier JSON à enregistrer, indenté pour rester lisible. */
  static download(fileName, content) {
    return new Reply(JSON.stringify(content, null, 2), {
      headers: {
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Content-Type': 'application/json; charset=utf-8',
      },
    });
  }
}
