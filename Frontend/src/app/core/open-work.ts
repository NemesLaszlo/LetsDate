import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import { ModerationApi } from '../api/moderation-api';
import { ServerCount } from './server-count';

/** How many photos and reports wait for the moderators. */
@Injectable({ providedIn: 'root' })
export class OpenWork extends ServerCount {
  private readonly api = inject(ModerationApi);

  protected override ask() {
    return this.api
      .openWork()
      .pipe(map(({ pendingPhotos, openReports }) => pendingPhotos + (openReports ?? 0)));
  }
}
