import type { Request, Response } from 'express';

/** Un cookie au nom propre : les cookies se partagent entre les ports d'une même machine. */
const NAME = 'kibotos_bo_session';

export class SessionCookie {
  constructor(private readonly secure: boolean, private readonly hours: number) {}

  read(req: Request): string | null {
    for (const part of (req.headers.cookie ?? '').split(';')) {
      const [name, value] = part.trim().split('=');
      if (name === NAME && value) return value;
    }
    return null;
  }

  write(res: Response, token: string): void {
    res.setHeader('Set-Cookie', this.build(token, this.hours * 3600));
  }

  clear(res: Response): void {
    res.setHeader('Set-Cookie', this.build('', 0));
  }

  private build(value: string, maxAge: number): string {
    return `${NAME}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${this.secure ? '; Secure' : ''}`;
  }
}
