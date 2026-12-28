import { inject, Injectable } from '@angular/core';
import { LikesApi } from '../../api/likes-api';
import { OneAtATime } from '../../core/one-at-a-time';
import { Toasts } from '../toasts';

/** Likes a member or takes it back, for every heart in the application. */
@Injectable({ providedIn: 'root' })
export class Likes {
  private readonly api = inject(LikesApi);
  private readonly toasts = inject(Toasts);
  private readonly once = new OneAtATime();

  /**
   * `show` changes the heart at once, and back when the server refuses. A second click on the same heart is ignored until the
   * first is answered; otherwise the answers could arrive in another order than the clicks.
   */
  set(memberId: string, liked: boolean, show: (liked: boolean) => void): void {
    this.once
      .run<unknown>(memberId, () => {
        show(liked);
        return liked ? this.api.like(memberId) : this.api.unlike(memberId);
      })
      .subscribe({
        error: (error: unknown) => {
          show(!liked);
          this.toasts.failed(error);
        },
      });
  }
}
