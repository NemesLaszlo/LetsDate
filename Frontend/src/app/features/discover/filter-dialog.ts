import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MemberFilter } from '../../api/members-api';
import { MemberFilterForm } from '../../dating/member-filter/member-filter-form';
import { PreferredGender } from '../../dating/preferred-gender';

/** Closes with the new filter, or with nothing. */
@Component({
  selector: 'app-filter-dialog',
  imports: [MatButton, MatDialogClose, MatDialogContent, MatDialogTitle, MemberFilterForm],
  template: `
    <h2 mat-dialog-title>Filters</h2>
    <mat-dialog-content>
      <app-member-filter-form
        stacked
        [filter]="filter"
        [preferred]="preferred.gender()"
        (filterChange)="dialog.close($event)"
      >
        <button matButton type="button" mat-dialog-close>Cancel</button>
      </app-member-filter-form>
    </mat-dialog-content>
  `,
})
export class FilterDialog {
  protected readonly filter = inject<MemberFilter>(MAT_DIALOG_DATA);
  protected readonly dialog = inject<MatDialogRef<FilterDialog, MemberFilter>>(MatDialogRef);
  protected readonly preferred = inject(PreferredGender);
}
