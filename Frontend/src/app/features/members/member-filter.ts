import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { form, FormRoot, max, min, required, validate } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { MemberQuery } from '../../api/members-api';
import { Gender, genders, minimumAge } from '../../dating/dating-details';
import { NumberField } from '../../shared/form/number-field';
import { Choice, SelectField } from '../../shared/form/select-field';
import { submission } from '../../shared/form/submission';
import { countFilters, defaultQuery, maximumAge } from './member-query';

interface Filter {
  /** Empty until it is known whom the list shows without a filter. */
  gender: Gender | 'all' | '';
  minAge: number | null;
  maxAge: number | null;
}

const ageText = `Enter an age from ${minimumAge} to ${maximumAge}.`;

@Component({
  selector: 'app-member-filter',
  imports: [FormRoot, MatButton, NumberField, SelectField],
  template: `
    <form [formRoot]="form">
      <app-select-field class="wide" label="Show" [choices]="genders" [field]="form.gender" />
      <app-number-field label="Age from" [field]="form.minAge" />
      <app-number-field label="Age to" [field]="form.maxAge" />
      <div class="actions wide">
        <button matButton="outlined" type="submit">Apply</button>
        @if (canReset()) {
          <button matButton type="button" (click)="reset()">Reset</button>
        }
      </div>
    </form>
  `,
  styles: `
    form {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.75rem;
      align-items: start;
    }
    .wide {
      grid-column: 1 / -1;
    }
    .actions {
      flex-wrap: nowrap;
    }
    @media (min-width: 720px) {
      form {
        grid-template-columns: 8.5rem 6.5rem 6.5rem auto;
        // Narrow, so that the button for the order fits beside it on a tablet
        column-gap: 0.5rem;
        justify-content: start;
      }
      .wide {
        grid-column: auto;
      }
    }
  `,
})
export class MemberFilter {
  readonly query = input.required<MemberQuery>();
  /** Whom the list shows when the address does not say it. */
  readonly preferred = input<Gender>();
  readonly queryChange = output<MemberQuery>();

  protected readonly genders: Choice<Gender | 'all'>[] = [
    ...genders,
    { value: 'all', label: 'Everyone' },
  ];
  protected readonly canReset = computed(() => countFilters(this.query()) > 0);

  private readonly model = linkedSignal<Filter>(() => {
    const { gender, minAge, maxAge } = this.query();
    return { gender: gender ?? this.preferred() ?? '', minAge, maxAge };
  });
  protected readonly form = form(
    this.model,
    (path) => {
      for (const age of [path.minAge, path.maxAge]) {
        required(age, { message: ageText });
        min(age, minimumAge, { message: ageText });
        max(age, maximumAge, { message: ageText });
      }
      validate(path.maxAge, ({ value, valueOf }) => {
        const from = valueOf(path.minAge);
        const to = value();
        return from !== null && to !== null && to < from
          ? { kind: 'order', message: 'This must not be lower than the first age.' }
          : undefined;
      });
    },
    {
      submission: submission(async ({ gender, minAge, maxAge }: Filter) =>
        this.queryChange.emit({
          ...this.query(),
          // The address names only what differs from the start, and "Everyone" does.
          gender: !gender || gender === this.preferred() ? undefined : gender,
          minAge: minAge ?? defaultQuery.minAge,
          maxAge: maxAge ?? defaultQuery.maxAge,
          page: 1,
        }),
      ),
    },
  );

  protected reset(): void {
    this.queryChange.emit({ ...defaultQuery, orderBy: this.query().orderBy });
  }
}
