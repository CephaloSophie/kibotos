import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/api/api.service';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ActionService } from '../../../shared/services/action.service';
import { SaveBarComponent } from '../../publication/components/save-bar.component';
import { PublicationService } from '../../publication/services/publication.service';
import { SettingEditor } from '../../publication/services/setting-editor';
import type { AccountSettings } from '../models/account-settings.model';

@Component({
  selector: 'bo-account-settings',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule, PageHeaderComponent, SaveBarComponent],
  templateUrl: './account-settings.component.html',
})
export class AccountSettingsComponent {
  readonly editor = new SettingEditor<AccountSettings>('/accounts', inject(ApiService), inject(ActionService), inject(PublicationService));
}
