import { booleanAttribute, Component, inject, input, output } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { Member } from '../../api/members-api';
import { PhotoUrlPipe } from '../photo-url';
import { Picture } from '../picture';
import { Reports } from '../report-dialog/reports';

/** One photo of a profile with the button that reports it, or the first letter of the name. */
@Component({
  selector: 'app-profile-photo',
  imports: [MatIcon, MatIconButton, PhotoUrlPipe, Picture],
  template: `
    <app-picture
      [url]="photoId() | photoUrl: 'Full'"
      [name]="member().knownAs"
      [alt]="'Photo ' + number() + ' of ' + member().knownAs"
    />
    @if (reportable() && photoId(); as id) {
      <button
        matIconButton
        type="button"
        [attr.aria-label]="'Report photo ' + number()"
        (click)="report(id)"
      >
        <mat-icon svgIcon="report" />
      </button>
    }
  `,
  styles: `
    :host {
      display: block;
      position: relative;
    }
    app-picture {
      border-radius: 12px;
    }
    // Large enough for a finger, but only a small circle covers the photo.
    button {
      position: absolute;
      top: 0.25rem;
      right: 0.25rem;
      display: grid;
      place-items: center;
      padding: 0;
    }
    mat-icon {
      box-sizing: border-box;
      width: 32px;
      height: 32px;
      padding: 4px;
      border-radius: 50%;
      background: color-mix(in srgb, var(--mat-sys-surface) 85%, transparent);
      color: var(--mat-sys-on-surface);
    }
  `,
})
export class ProfilePhoto {
  private readonly reports = inject(Reports);

  readonly member = input.required<Pick<Member, 'id' | 'knownAs'>>();
  readonly photoId = input.required<string | null>();
  readonly number = input.required<number>();
  readonly reportable = input(false, { transform: booleanAttribute });
  /** The member was blocked together with the report, and is not here any more. */
  readonly blocked = output();

  protected async report(photoId: string): Promise<void> {
    const blocked = await this.reports.open({ kind: 'Photo', photoId }, this.member().id);
    if (blocked) this.blocked.emit();
  }
}
