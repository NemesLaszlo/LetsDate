import { computed, DestroyRef, inject, Injectable, Signal, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, of, switchMap } from 'rxjs';
import { MemberPresence, PresenceApi } from '../api/presence-api';

const none: readonly MemberPresence[] = [];

/** The server takes no more for one page. */
const most = 100;

/** Who is there at this moment. Everything that shows a member says so here, and the server is asked once for all of them. */
@Injectable({ providedIn: 'root' })
export class Presence {
  private readonly api = inject(PresenceApi);
  private readonly lists = signal<readonly Signal<readonly string[]>[]>([]);
  private readonly watched = computed(
    () => [...new Set(this.lists().flatMap((list) => list()))].sort().slice(0, most),
    { equal: (one, other) => one.join() === other.join() },
  );
  private readonly answer = toSignal(
    toObservable(this.watched).pipe(
      switchMap((ids) => {
        if (ids.length === 0) return of(none);
        // Without an answer there are no marks, and everything else on the page works.
        return this.api.watch(ids).pipe(catchError(() => of(none)));
      }),
    ),
    { initialValue: none },
  );
  private readonly known = computed(
    () => new Map(this.answer().map((presence) => [presence.memberId, presence])),
  );

  /** For the constructor of a component: watches these members until the component is gone. */
  watch(memberIds: () => readonly string[]): void {
    const list = computed(memberIds);
    this.lists.update((all) => [...all, list]);
    inject(DestroyRef).onDestroy(() =>
      this.lists.update((all) => all.filter((one) => one !== list)),
    );
  }

  /** Undefined while it is not known, and for somebody whom the signed-in user cannot see. */
  of(memberId: string): MemberPresence | undefined {
    return this.known().get(memberId);
  }

  isOnline(memberId: string): boolean {
    return this.of(memberId)?.online ?? false;
  }
}
