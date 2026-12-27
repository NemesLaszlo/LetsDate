import { Component, inject, linkedSignal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { ModerationApi, PhotoToReview } from '../../api/moderation-api';
import { OneAtATime } from '../../core/one-at-a-time';
import { OpenWork } from '../../core/open-work';
import { Picture } from '../../shared/picture';
import { LoadState } from '../../shared/states/load-state';
import { StatePanel } from '../../shared/states/state-panel';
import { Toasts } from '../../shared/toasts';

@Component({
  selector: 'app-photos-page',
  imports: [LoadState, MatButton, Picture, RouterLink, StatePanel],
  template: `
    <h1>Photos</h1>
    <app-load-state [of]="photos" />
    @if (photos.hasValue()) {
      @if (waiting().length > 0) {
        <ul role="list">
          @for (photo of waiting(); track photo.id) {
            <li class="panel">
              <app-picture
                [url]="photo.url"
                [name]="photo.knownAs"
                [alt]="'New photo of ' + photo.knownAs"
              />
              <p>
                <a [routerLink]="['/members', photo.memberId]">{{ photo.knownAs }}</a>
              </p>
              <div class="buttons">
                <button
                  matButton="outlined"
                  type="button"
                  [attr.aria-label]="'Approve photo of ' + photo.knownAs"
                  (click)="review(photo, true)"
                >
                  Approve
                </button>
                <button
                  matButton="outlined"
                  class="danger"
                  type="button"
                  [attr.aria-label]="'Reject photo of ' + photo.knownAs"
                  (click)="review(photo, false)"
                >
                  Reject
                </button>
              </div>
            </li>
          }
        </ul>
      } @else {
        <app-state-panel heading="No photos to review" />
      }
    }
  `,
  styles: `
    ul {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr));
      gap: 1rem;
    }
    li {
      overflow: hidden;
    }
    h1 {
      margin-bottom: 1rem;
    }
    p {
      padding: 0.75rem 0.75rem 0;
    }
    a {
      color: inherit;
    }
    .buttons {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.5rem;
      padding: 0.75rem;
    }
  `,
})
export class PhotosPage {
  private readonly api = inject(ModerationApi);
  private readonly toasts = inject(Toasts);
  private readonly openWork = inject(OpenWork);
  private readonly once = new OneAtATime();

  protected readonly photos = rxResource({ stream: () => this.api.photos() });
  protected readonly waiting = linkedSignal(() =>
    this.photos.hasValue() ? this.photos.value() : [],
  );

  protected review(photo: PhotoToReview, approved: boolean): void {
    this.once
      .run(photo.id, () => this.api.reviewPhoto(photo.id, approved))
      .subscribe({
        next: () => {
          this.waiting.update((all) => all.filter((one) => one.id !== photo.id));
          this.openWork.refresh();
          this.toasts.done(approved ? 'Photo approved' : 'Photo rejected');
        },
        error: (error: unknown) => this.toasts.failed(error),
      });
  }
}
