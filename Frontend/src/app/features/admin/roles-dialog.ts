import { Component, inject, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatCheckbox } from '@angular/material/checkbox';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogTitle,
} from '@angular/material/dialog';
import { Role } from '../../api/account-api';
import { UserAccount } from '../../api/users-api';

/** Closes with the chosen roles, or with nothing. Everybody is a member, so that role is not offered. */
@Component({
  selector: 'app-roles-dialog',
  imports: [
    MatButton,
    MatCheckbox,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogTitle,
  ],
  template: `
    <h2 mat-dialog-title>Roles of {{ user.displayName }}</h2>
    <mat-dialog-content>
      @for (choice of choices; track choice.role) {
        <mat-checkbox
          [checked]="roles().includes(choice.role)"
          (change)="set(choice.role, $event.checked)"
        >
          {{ choice.role }}
          <span class="small muted">{{ choice.text }}</span>
        </mat-checkbox>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button matButton type="button" mat-dialog-close>Cancel</button>
      <button matButton="filled" type="button" [mat-dialog-close]="roles()">Save roles</button>
    </mat-dialog-actions>
  `,
  styles: `
    mat-dialog-content {
      display: grid;
      gap: 0.75rem;
    }
    span {
      display: block;
    }
  `,
})
export class RolesDialog {
  protected readonly user = inject<UserAccount>(MAT_DIALOG_DATA);
  protected readonly roles = signal<Role[]>(this.user.roles);
  protected readonly choices: { role: Role; text: string }[] = [
    { role: 'Moderator', text: 'Reviews photos and reports' },
    { role: 'Admin', text: 'Does the same, and manages users' },
  ];

  protected set(role: Role, on: boolean): void {
    this.roles.update((roles) => (on ? [...roles, role] : roles.filter((one) => one !== role)));
  }
}
