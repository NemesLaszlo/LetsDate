import { inject, Injectable } from '@angular/core';
import { firstValueFrom, map } from 'rxjs';
import { Member } from '../../api/members-api';
import { SafetyApi } from '../../api/safety-api';
import { OneAtATime } from '../../core/one-at-a-time';
import { ConfirmService } from '../dialog/confirm.service';
import { Toasts } from '../toasts';

/** Blocks a member, behind every button that offers it. */
@Injectable({ providedIn: 'root' })
export class Blocks {
  private readonly api = inject(SafetyApi);
  private readonly confirm = inject(ConfirmService);
  private readonly toasts = inject(Toasts);
  private readonly once = new OneAtATime();

  /** Asks first. True when the member is blocked, and so not visible any more. */
  async ask({ id, knownAs }: Pick<Member, 'id' | 'knownAs'>): Promise<boolean> {
    const confirmed = await this.confirm.ask({
      title: `Block ${knownAs}?`,
      text: 'You will not see each other any more, and neither of you can write to the other. Nobody is told that you did this.',
      confirm: 'Block',
      danger: true,
    });
    if (!confirmed) return false;
    try {
      const request = this.once.run(id, () => this.api.block(id));
      const blocked = await firstValueFrom(request.pipe(map(() => true)), { defaultValue: false });
      if (blocked) this.toasts.done(`You blocked ${knownAs}`);
      return blocked;
    } catch (error) {
      this.toasts.failed(error);
      return false;
    }
  }
}
