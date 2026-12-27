import { Component, inject, input, output } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { Observable } from 'rxjs';
import { Photo } from '../../api/members-api';
import { ProfileApi } from '../../api/profile-api';
import { OneAtATime } from '../../core/one-at-a-time';
import { Session } from '../../core/session';
import { ConfirmService } from '../../shared/dialog/confirm.service';
import { StatePanel } from '../../shared/states/state-panel';
import { Toasts } from '../../shared/toasts';

/** The photos of the signed-in user. Uploading and cropping come with the photo endpoints. */
@Component({
  selector: 'app-profile-photos',
  imports: [MatButton, MatIcon, MatIconButton, StatePanel],
  template: `
    @if (photos().length > 0) {
      <ul role="list">
        @for (photo of photos(); track photo.id) {
          <li class="panel">
            <img
              [src]="photo.url"
              [alt]="'Your photo ' + ($index + 1)"
              [class.waiting]="!photo.isApproved"
            />
            <div class="row">
              @if (photo.isMain) {
                <span class="small">Main photo</span>
              } @else if (!photo.isApproved) {
                <span class="small muted">Waiting for approval</span>
              } @else {
                <button matButton type="button" (click)="makeMain(photo)">Make main</button>
              }
              @if (!photo.isMain) {
                <button
                  matIconButton
                  type="button"
                  [attr.aria-label]="'Delete photo ' + ($index + 1)"
                  (click)="delete(photo)"
                >
                  <mat-icon svgIcon="remove" />
                </button>
              }
            </div>
          </li>
        }
      </ul>
    } @else {
      <app-state-panel heading="You have no photos yet" />
    }
  `,
  styles: `
    ul {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 9.5rem), 1fr));
      gap: 0.75rem;
      max-width: 46rem;
    }
    li {
      overflow: hidden;
    }
    img {
      width: 100%;
      aspect-ratio: 1;
    }
    .waiting {
      opacity: 0.55;
    }
    .row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      min-height: 48px;
      padding: 0 0.25rem;
    }
    span {
      padding-left: 0.5rem;
    }
  `,
})
export class ProfilePhotos {
  private readonly api = inject(ProfileApi);
  private readonly confirm = inject(ConfirmService);
  private readonly toasts = inject(Toasts);
  private readonly session = inject(Session);
  private readonly once = new OneAtATime();

  readonly photos = input.required<Photo[]>();
  readonly changed = output();

  protected makeMain(photo: Photo): void {
    this.run(photo, () => this.api.setMainPhoto(photo.id), 'This is your main photo now');
  }

  protected async delete(photo: Photo): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: 'Delete this photo?',
      text: 'It is removed for everybody and cannot be brought back.',
      confirm: 'Delete photo',
      danger: true,
    });
    if (confirmed) this.run(photo, () => this.api.deletePhoto(photo.id), 'Photo deleted');
  }

  private run({ id }: Photo, start: () => Observable<void>, done: string): void {
    this.once.run(id, start).subscribe({
      next: () => {
        // The bar at the top shows the main photo too.
        void this.session.refresh();
        this.changed.emit();
        this.toasts.done(done);
      },
      error: (error: unknown) => this.toasts.failed(error),
    });
  }
}
