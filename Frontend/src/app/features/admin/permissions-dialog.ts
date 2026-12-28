import { Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { form, FormField, FormRoot } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { UserAccount, UsersApi } from '../../api/users-api';
import { Session } from '../../core/session';
import { stayOpenWhile } from '../../shared/dialog/stay-open';
import { FormError } from '../../shared/form/form-error';
import { submission } from '../../shared/form/submission';
import { PermissionMatrix } from '../../shared/permissions/permission-matrix';
import { LoadState } from '../../shared/states/load-state';
import { SubmitButton } from '../../shared/submit-button';

interface Chosen {
  permissions: readonly string[];
}

/** Gives and takes the permissions of one account. Closes with true when they are saved. */
@Component({
  selector: 'app-permissions-dialog',
  imports: [
    FormError,
    FormField,
    FormRoot,
    LoadState,
    MatButton,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogTitle,
    PermissionMatrix,
    SubmitButton,
  ],
  template: `
    <form [formRoot]="form">
      <h2 mat-dialog-title>Permissions of {{ user.displayName }}</h2>
      <mat-dialog-content>
        <app-load-state [of]="available" />
        @if (available.hasValue()) {
          <app-permission-matrix [available]="available.value()" [formField]="form.permissions" />
        }
      </mat-dialog-content>
      <!-- Not in the part that scrolls, so that it is always in view. -->
      <app-form-error [form]="form" />
      <mat-dialog-actions align="end">
        <button matButton type="button" mat-dialog-close [disabled]="form().submitting()">
          Cancel
        </button>
        <app-submit-button [busy]="form().submitting()" [disabled]="!available.hasValue()">
          Save permissions
        </app-submit-button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    // The title and the buttons stay, only the list between them scrolls.
    form {
      display: flex;
      flex-direction: column;
      max-height: inherit;
    }
    // Shows that there is more above or below.
    mat-dialog-content {
      padding-bottom: 1rem;
      border-block: 1px solid var(--mat-sys-outline-variant);
    }
    // Material takes away the space at the top of the content.
    app-permission-matrix {
      padding-top: 1rem;
    }
    app-form-error {
      margin: 0.75rem 1.5rem 0;
    }
  `,
})
export class PermissionsDialog {
  private readonly api = inject(UsersApi);
  private readonly session = inject(Session);
  private readonly dialog = inject<MatDialogRef<PermissionsDialog, boolean>>(MatDialogRef);
  protected readonly user = inject<UserAccount>(MAT_DIALOG_DATA);

  protected readonly available = rxResource({ stream: () => this.api.permissions() });
  private readonly model = signal<Chosen>({ permissions: this.user.permissions });
  protected readonly form = form(this.model, {
    submission: submission(async ({ permissions }: Chosen) => {
      const saved = this.api.setPermissions(this.user.id, permissions);
      await firstValueFrom(saved, { defaultValue: undefined });
      // The menus of the own account change with it.
      if (this.user.id === this.session.userId()) await this.session.refresh();
      this.dialog.close(true);
    }),
  });

  constructor() {
    stayOpenWhile(() => this.form().submitting());
  }
}
