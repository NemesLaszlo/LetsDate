import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogTitle,
} from '@angular/material/dialog';
import { Member } from '../../api/members-api';
import { Session } from '../../core/session';
import { Avatar } from '../../shared/avatar';
import { PhotoUrlPipe } from '../../shared/photo-url';

/** Two people like each other. Closes with true when the user wants to write. */
@Component({
  selector: 'app-match-dialog',
  imports: [
    Avatar,
    MatButton,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogTitle,
    PhotoUrlPipe,
  ],
  template: `
    <h2 mat-dialog-title>You and {{ member.knownAs }} like each other</h2>
    <mat-dialog-content>
      <div class="both">
        <app-avatar
          [name]="me()?.displayName ?? ''"
          [photoUrl]="me()?.photoUrl ?? null"
          [size]="88"
        />
        <app-avatar
          [name]="member.knownAs"
          [photoUrl]="member.mainPhotoId | photoUrl: 'Card'"
          [size]="88"
        />
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button matButton type="button" [mat-dialog-close]="false">Keep looking</button>
      <button matButton="filled" type="button" [mat-dialog-close]="true">Write a message</button>
    </mat-dialog-actions>
  `,
  styles: `
    .both {
      display: flex;
      gap: 0.75rem;
    }
  `,
})
export class MatchDialog {
  protected readonly member = inject<Member>(MAT_DIALOG_DATA);
  protected readonly me = inject(Session).user;
}
