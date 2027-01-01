import { inject, Injectable, linkedSignal } from '@angular/core';
import { MemberFilter } from '../../api/members-api';
import { AccountMemory } from '../../core/account-memory';
import { Session } from '../../core/session';
import { FilterTexts, readFilter, writeFilter } from './member-filter';

const name = 'filter';

/** The filter of the last visit, so that the next one starts with it. The browser keeps it until the user signs out. */
@Injectable({ providedIn: 'root' })
export class LastFilter {
  private readonly memory = inject(AccountMemory);
  private readonly session = inject(Session);
  private readonly current = linkedSignal<string | undefined, MemberFilter | undefined>({
    source: this.session.userId,
    computation: (userId) => {
      const texts = userId ? this.memory.read(userId, name) : undefined;
      return texts && readFilter(texts as FilterTexts);
    },
  });
  /** Undefined on the first visit. */
  readonly filter = this.current.asReadonly();

  set(filter: MemberFilter): void {
    const userId = this.session.userId();
    if (!userId) return;
    this.current.set(filter);
    this.memory.write(userId, name, writeFilter(filter));
  }
}
