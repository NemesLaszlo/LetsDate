import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Component, computed, inject, input, model } from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { MatCheckbox } from '@angular/material/checkbox';
import { PermissionInfo } from '../../api/users-api';
import {
  everybody,
  permissionGroups,
  permissionName,
  permissionText,
} from '../../core/permissions';
import { withIncluded, without } from './included';

const withoutText = 'Other';

/**
 * A checkbox for each permission of the server, in groups. Ticking one also ticks what it includes; unticking one also unticks
 * what includes it. Names and sentences come from core/permissions.ts. A permission that is missing there still has a row, so
 * that it can be given and taken.
 *
 *     <app-permission-matrix [available]="permissions" [formField]="form.permissions" />
 */
@Component({
  selector: 'app-permission-matrix',
  imports: [MatCheckbox],
  template: `
    @for (group of groups(); track group.name) {
      <fieldset>
        <legend>{{ group.name }}</legend>
        @for (row of group.rows; track row.permission) {
          <mat-checkbox
            [checked]="ticked().includes(row.permission)"
            [disabled]="row.permission === everybody"
            disabledInteractive
            [aria-labelledby]="'permission-' + row.permission"
            [aria-describedby]="'permission-text-' + row.permission"
            (change)="set(row.permission, $event.checked)"
          >
            <span class="row">
              <span class="name" [id]="'permission-' + row.permission">{{ row.name }}</span>
              <span class="small muted" [id]="'permission-text-' + row.permission">
                {{ row.text }}
              </span>
            </span>
          </mat-checkbox>
        }
      </fieldset>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: 1.25rem;
    }
    fieldset {
      display: grid;
      gap: 0.5rem;
      min-width: 0;
      margin: 0;
      padding: 0;
      border: 0;
    }
    legend {
      margin-bottom: 0.5rem;
      padding: 0;
      font-weight: 600;
    }
    // On a phone, every permission is a card with the sentence below the name.
    mat-checkbox {
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: 8px;
    }
    .row {
      display: grid;
      padding: 0.625rem 0.75rem 0.625rem 0;
    }
    .name {
      font-weight: 500;
    }
    @media (min-width: 720px) {
      fieldset {
        gap: 0;
      }
      mat-checkbox {
        border-width: 1px 0 0;
        border-radius: 0;
      }
      .row {
        grid-template-columns: 11rem minmax(0, 1fr);
        column-gap: 1rem;
        align-items: baseline;
      }
    }
  `,
})
export class PermissionMatrix implements FormValueControl<readonly string[]> {
  private readonly announcer = inject(LiveAnnouncer);

  /** What the server offers. */
  readonly available = input.required<readonly PermissionInfo[]>();
  /** The permissions of the account. After a change, the included ones are in it too, except the one that everybody has. */
  readonly value = model.required<readonly string[]>();

  protected readonly everybody = everybody;
  protected readonly ticked = computed(() =>
    withIncluded([everybody, ...this.value()], this.available()),
  );
  protected readonly groups = computed(() => {
    const rows = this.available().map(({ name: permission }) => ({
      permission,
      ...(permissionText(permission) ?? { group: withoutText, name: permission, text: '' }),
    }));
    return [...permissionGroups, withoutText]
      .map((name) => ({ name, rows: rows.filter(({ group }) => group === name) }))
      .filter(({ rows }) => rows.length > 0);
  });

  protected set(permission: string, on: boolean): void {
    const before = this.ticked();
    const after = on
      ? withIncluded([...before, permission], this.available())
      : without(before, permission, this.available());
    this.value.set(after.filter((one) => one !== everybody));

    // Whoever sees the list notices that other checkboxes changed as well. A screen reader has to be told.
    const [less, more] = on ? [before, after] : [after, before];
    const others = more.filter((one) => one !== permission && !less.includes(one));
    if (others.length > 0) {
      const names = others.map(permissionName).join(', ');
      void this.announcer.announce(`Also ${on ? 'ticked' : 'unticked'}: ${names}`);
    }
  }
}
