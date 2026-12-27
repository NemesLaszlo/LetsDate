import { Component, inject, linkedSignal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { AdminApi } from '../../api/admin-api';
import { PhotoToReview } from '../../api/models';
import { LoadState } from '../../shared/states/load-state';
import { StatePanel } from '../../shared/states/state-panel';
import { Toasts } from '../../shared/toasts';

@Component({
  selector: 'app-admin-photos',
  imports: [LoadState, MatButton, RouterLink, StatePanel],
  template: `
    <app-load-state [of]="photos" />
    @if (photos.hasValue()) {
      @if (waiting().length > 0) {
        <ul role="list">
          @for (photo of waiting(); track photo.id) {
            <li class="panel">
              <img [src]="photo.url" [alt]="'New photo of ' + photo.knownAs" />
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
                  matButton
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
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 13rem), 1fr));
      gap: 1rem;
    }
    li {
      overflow: hidden;
    }
    img {
      width: 100%;
      aspect-ratio: 1;
    }
    p {
      padding: 0.75rem 0.75rem 0;
    }
    .buttons {
      display: flex;
      gap: 0.5rem;
      padding: 0.5rem 0.75rem 0.75rem;
    }
    // On phones a small picture next to the buttons, so that several fit on the screen.
    @media (max-width: 479.98px) {
      li {
        display: grid;
        grid-template: 'photo name' 1fr 'photo buttons' auto / 6.75rem 1fr;
      }
      img {
        grid-area: photo;
      }
      p {
        align-self: end;
      }
    }
  `,
})
export class AdminPhotos {
  private readonly api = inject(AdminApi);
  private readonly toasts = inject(Toasts);

  protected readonly photos = rxResource({ stream: () => this.api.photosToReview() });
  protected readonly waiting = linkedSignal(() =>
    this.photos.hasValue() ? this.photos.value() : [],
  );

  protected review(photo: PhotoToReview, approved: boolean): void {
    this.api.reviewPhoto(photo.id, approved).subscribe({
      next: () => {
        this.waiting.update((all) => all.filter((one) => one.id !== photo.id));
        this.toasts.done(approved ? 'Photo approved' : 'Photo rejected');
      },
      error: (error: unknown) => this.toasts.failed(error),
    });
  }
}
