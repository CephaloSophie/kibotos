import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../core/api/api.service';
import { DialogService } from '../../../shared/services/dialog.service';
import { PublicationStatus } from '../enums/publication-status.enum';
import type { PublicationView } from '../models/publication.model';

@Injectable({ providedIn: 'root' })
export class PublicationService {
  private readonly api = inject(ApiService);
  private readonly dialog = inject(DialogService);

  read(): Promise<PublicationView> {
    return this.api.get('/publication');
  }

  send(): Promise<PublicationView> {
    return this.api.post('/publication/send');
  }

  /** Après un enregistrement : dit si les joueurs ont déjà le nouveau réglage. */
  async announce(): Promise<void> {
    const { status, lastError } = await this.read();
    if (status === PublicationStatus.Sent) this.dialog.toast('Enregistré et appliqué dans Kibôtos');
    else if (status === PublicationStatus.Rejected) void this.dialog.error('Enregistré, mais refusé par Kibôtos', lastError);
    else this.dialog.toast('Enregistré. Kibôtos ne répond pas : l\'envoi repartira tout seul.', 'warning', 7000);
  }
}
