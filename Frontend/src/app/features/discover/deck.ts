import { computed, effect, inject, linkedSignal, Signal, untracked } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { catchError, concatMap, EMPTY, finalize, Observable, Subject, tap } from 'rxjs';
import { DiscoverApi } from '../../api/discover-api';
import { LikesApi } from '../../api/likes-api';
import { Member, MemberFilter } from '../../api/members-api';
import { toAppError } from '../../core/http/app-error';
import { Toasts } from '../../shared/toasts';

export const batchSize = 5;

/**
 * The profiles that wait to be liked or passed, in the order of the server. The next ones are loaded when one is left. A
 * choice takes effect at once; its request follows in the background, and the profile comes back when the server refuses.
 *
 * Create it where `inject` works, such as in a field of a component. Another filter starts a new deck.
 */
export class Deck {
  private readonly api = inject(DiscoverApi);
  private readonly likes = inject(LikesApi);
  private readonly toasts = inject(Toasts);

  private readonly round = this.fresh(0);
  /** The last answer of the server, for `<app-load-state>`. */
  readonly batch = rxResource({
    params: () => ({ filter: this.filter(), round: this.round() }),
    stream: ({ params }) => this.api.next(params.filter, batchSize),
  });
  private readonly members = this.fresh<readonly Member[]>([]);
  /** The server has nobody else for this filter. */
  private readonly complete = this.fresh(false);
  private readonly lastPassed = this.fresh<Member | undefined>(undefined);

  readonly current = computed(() => this.members().at(0));
  readonly next = computed(() => this.members().at(1));
  readonly isEmpty = computed(() => !this.current() && this.complete());
  /** Whom "Undo" brings back. */
  readonly passed = this.lastPassed.asReadonly();

  private readonly matches = new Subject<Member>();
  /** Somebody was liked who already likes the user. */
  readonly matched = this.matches.asObservable();

  /** Whoever was liked, passed or blocked here. The server may still list them while its answer is on the way. */
  private readonly gone = new Set<string>();
  private readonly requests = new Subject<Observable<unknown>>();
  private waiting = 0;

  constructor(private readonly filter: Signal<MemberFilter>) {
    // One after the other, so that "Undo" never overtakes its pass. They also finish after the page was left.
    this.requests.pipe(concatMap((request) => request)).subscribe();
    effect(() => {
      if (!this.batch.hasValue()) return;
      const found = this.batch.value();
      untracked(() => this.add(found));
    });
  }

  choose(liked: boolean): void {
    const member = this.current();
    if (!member) return;
    this.remove(member);
    this.lastPassed.set(liked ? undefined : member);
    if (!liked) {
      this.send(this.api.pass(member.id), member);
      return;
    }
    const like = this.likes.like(member.id);
    this.send(like.pipe(tap(({ mutual }) => mutual && this.matches.next(member))), member);
  }

  undo(): void {
    const member = this.lastPassed();
    if (!member) return;
    this.lastPassed.set(undefined);
    this.bringBack(member);
    // When this fails, the profile stays: liking or passing it again is right in any case.
    this.send(this.api.undoPass(member.id));
  }

  /** Takes the member away, for example after a block. */
  remove({ id }: Member): void {
    this.gone.add(id);
    this.members.update((all) => all.filter((one) => one.id !== id));
    this.loadMore();
  }

  private send(request: Observable<unknown>, member?: Member): void {
    this.waiting++;
    this.requests.next(
      request.pipe(
        catchError((error: unknown) => {
          // Somebody who left in the meantime does not come back.
          if (member && toAppError(error).kind !== 'notFound') {
            if (this.lastPassed()?.id === member.id) this.lastPassed.set(undefined);
            this.bringBack(member);
          }
          this.toasts.failed(error);
          return EMPTY;
        }),
        finalize(() => {
          this.waiting--;
          this.loadMore();
        }),
      ),
    );
  }

  private bringBack(member: Member): void {
    this.gone.delete(member.id);
    this.members.update((all) => [member, ...all.filter((one) => one.id !== member.id)]);
  }

  private add(found: readonly Member[]): void {
    const known = new Set([...this.gone, ...this.members().map(({ id }) => id)]);
    const added = found.filter(({ id }) => !known.has(id));
    this.members.update((all) => [...all, ...added]);
    // An answer can be full of people whose like or pass is still on the way. Then it is asked again after that.
    const askLater = added.length === 0 && this.waiting > 0;
    this.complete.set(found.length < batchSize || (added.length === 0 && !askLater));
    if (!askLater) this.loadMore();
  }

  private loadMore(): void {
    if (this.members().length > 1 || this.complete() || this.batch.isLoading()) return;
    this.round.update((round) => round + 1);
  }

  /** A value that starts again with each filter. */
  private fresh<T>(value: T) {
    return linkedSignal<MemberFilter, T>({ source: () => this.filter(), computation: () => value });
  }
}
