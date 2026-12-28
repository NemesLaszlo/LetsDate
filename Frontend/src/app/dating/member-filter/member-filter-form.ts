import { booleanAttribute, Component, computed, input, linkedSignal, output } from '@angular/core';
import { form, FormRoot, max, min, required, validate } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { MemberFilter } from '../../api/members-api';
import { NumberField } from '../../shared/form/number-field';
import { Choice, SelectField } from '../../shared/form/select-field';
import { submission } from '../../shared/form/submission';
import { Gender, genders, minimumAge } from '../dating-details';
import { countFilters, maximumAge, noFilter } from './member-filter';

interface Source {
  filter: MemberFilter;
  preferred: Gender | '';
}

interface Fields {
  /** Empty until it is known whom the list shows without a filter. */
  gender: Gender | 'all' | '';
  minAge: number | null;
  maxAge: number | null;
}

const ageText = `Enter an age from ${minimumAge} to ${maximumAge}.`;

/** The fields of the filter: in one row when there is room, or always below each other with `stacked`, as a dialog needs it. */
@Component({
  selector: 'app-member-filter-form',
  imports: [FormRoot, MatButton, NumberField, SelectField],
  template: `
    <form [formRoot]="form">
      <app-select-field class="wide" label="Show" [choices]="genders" [field]="form.gender" />
      <app-number-field label="Age from" [field]="form.minAge" />
      <app-number-field label="Age to" [field]="form.maxAge" />
      <div class="actions wide">
        @if (!stacked()) {
          <button matButton="outlined" type="submit">Apply</button>
        }
        <ng-content />
        @if (canReset()) {
          <button matButton type="button" (click)="filterChange.emit(noFilter)">Reset</button>
        }
        <!-- As in every dialog, the main action is the last one. -->
        @if (stacked()) {
          <button matButton="filled" type="submit">Apply</button>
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
    :host(.stacked) {
      // The label of the first field reaches above its frame.
      form {
        padding-top: 0.5rem;
      }
      .actions {
        justify-content: end;
      }
    }
    @media (min-width: 720px) {
      :host:not(.stacked) form {
        grid-template-columns: 8.5rem 6.5rem 6.5rem auto;
        // Narrow, so that the button for the order fits beside it on a tablet
        column-gap: 0.5rem;
        justify-content: start;
      }
      :host:not(.stacked) .wide {
        grid-column: auto;
      }
    }
  `,
  host: { '[class.stacked]': 'stacked()' },
})
export class MemberFilterForm {
  readonly filter = input.required<MemberFilter>();
  /** Whom the list shows when the address does not say it. */
  readonly preferred = input<Gender>();
  readonly stacked = input(false, { transform: booleanAttribute });
  readonly filterChange = output<MemberFilter>();

  protected readonly genders: Choice<Gender | 'all'>[] = [
    ...genders,
    { value: 'all', label: 'Everyone' },
  ];
  protected readonly noFilter = noFilter;
  protected readonly canReset = computed(() => countFilters(this.filter()) > 0);

  private readonly model = linkedSignal<Source, Fields>({
    source: () => ({ filter: this.filter(), preferred: this.preferred() ?? '' }),
    computation: ({ filter, preferred }, before) => {
      // Only the preferred gender has arrived, and somebody may have typed already.
      if (before?.source.filter === filter) {
        return { ...before.value, gender: before.value.gender || preferred };
      }
      const { gender, minAge, maxAge } = filter;
      return { gender: gender ?? preferred, minAge, maxAge };
    },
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
      submission: submission(async ({ gender, minAge, maxAge }: Fields) =>
        this.filterChange.emit({
          // The address names only what differs from the start, and "Everyone" does.
          gender: !gender || gender === this.preferred() ? undefined : gender,
          minAge: minAge ?? noFilter.minAge,
          maxAge: maxAge ?? noFilter.maxAge,
        }),
      ),
    },
  );
}
