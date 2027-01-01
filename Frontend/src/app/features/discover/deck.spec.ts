import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Observable, of, Subject, throwError } from 'rxjs';
import { DiscoverApi } from '../../api/discover-api';
import { LikesApi } from '../../api/likes-api';
import { Member, MemberFilter } from '../../api/members-api';
import { AppError } from '../../core/http/app-error';
import { noFilter } from '../../dating/member-filter/member-filter';
import { Toasts } from '../../shared/toasts';
import { batchSize, Deck } from './deck';

const people = (...ids: string[]) => ids.map((id) => ({ id }) as Member);

describe('Deck', () => {
  const next = vi.fn<DiscoverApi['next']>();
  const pass = vi.fn<DiscoverApi['pass']>();
  const undoPass = vi.fn<DiscoverApi['undoPass']>();
  const like = vi.fn<LikesApi['like']>();
  const failed = vi.fn();
  const filter = signal<MemberFilter>(noFilter);

  beforeEach(() => {
    vi.resetAllMocks();
    filter.set(noFilter);
    pass.mockReturnValue(of(undefined));
    undoPass.mockReturnValue(of(undefined));
    like.mockReturnValue(of({ mutual: false }));
    TestBed.configureTestingModule({
      providers: [
        { provide: DiscoverApi, useValue: { next, pass, undoPass } },
        { provide: LikesApi, useValue: { like } },
        { provide: Toasts, useValue: { failed } },
      ],
    });
  });

  async function deckOf(...batches: Member[][]) {
    for (const batch of batches) next.mockReturnValueOnce(of(batch));
    next.mockReturnValue(of([]));
    const deck = TestBed.runInInjectionContext(() => new Deck(filter));
    await settle();
    return deck;
  }
  const settle = async () => {
    // Loading the next ones can take a second round.
    for (let round = 0; round < 3; round++) {
      TestBed.tick();
      await TestBed.inject(ApplicationRef).whenStable();
    }
  };

  it('asks for more when one is left, and leaves out those it has shown', async () => {
    const deck = await deckOf(people('a', 'b', 'c', 'd', 'e'), people('e', 'a', 'f'));
    for (const liked of [true, false, true]) deck.choose(liked);
    await settle();
    expect(next).toHaveBeenCalledTimes(1);
    deck.choose(false);
    await settle();
    expect(next).toHaveBeenCalledTimes(2);
    expect([deck.current()?.id, deck.next()?.id]).toEqual(['e', 'f']);
    deck.choose(true);
    deck.choose(true);
    await settle();
    // The second answer was not full, so the server has nobody else.
    expect(next).toHaveBeenCalledTimes(2);
    expect(deck.isEmpty()).toBe(true);
  });

  it('asks again when the answer only has people whose choice is still on the way', async () => {
    const answer = new Subject<void>();
    pass.mockReturnValue(answer);
    const all = people('a', 'b', 'c', 'd', 'e');
    const deck = await deckOf(all, all, people('f'));
    for (const { id } of all) {
      expect(deck.current()?.id).toBe(id);
      deck.choose(false);
    }
    await settle();
    expect(deck.current()).toBeUndefined();
    expect(deck.isEmpty()).toBe(false);
    answer.complete();
    await settle();
    expect(deck.current()?.id).toBe('f');
  });

  it('says so when a like is mutual', async () => {
    const deck = await deckOf(people('a', 'b'));
    const matched: string[] = [];
    deck.matched.subscribe(({ id }) => matched.push(id));
    deck.choose(true);
    like.mockReturnValue(of({ mutual: true }));
    deck.choose(true);
    expect(matched).toEqual(['b']);
  });

  it('brings somebody back who was passed, after the pass has arrived', async () => {
    const answer = new Subject<void>();
    const sent: string[] = [];
    pass.mockReturnValue(answer);
    undoPass.mockReturnValue(
      new Observable((observer) => {
        sent.push('undo');
        observer.complete();
      }),
    );
    const deck = await deckOf(people('a', 'b'));
    deck.choose(false);
    expect(deck.passed()?.id).toBe('a');
    deck.undo();
    expect([deck.current()?.id, deck.next()?.id]).toEqual(['a', 'b']);
    expect(deck.passed()).toBeUndefined();
    expect(sent).toEqual([]);
    answer.complete();
    expect(sent).toEqual(['undo']);
  });

  it('does not undo a like', async () => {
    const deck = await deckOf(people('a', 'b', 'c'));
    deck.choose(false);
    deck.choose(true);
    expect(deck.passed()).toBeUndefined();
  });

  it.each([true, false])('brings the profile back when the server refuses (%s)', async (liked) => {
    const error = new AppError('server');
    (liked ? like : pass).mockReturnValue(throwError(() => error));
    const deck = await deckOf(people('a', 'b'));
    deck.choose(liked);
    expect(deck.current()?.id).toBe('a');
    expect(deck.passed()).toBeUndefined();
    expect(failed).toHaveBeenCalledExactlyOnceWith(error);
    // The next choice is sent as always.
    like.mockReturnValue(of({ mutual: false }));
    deck.choose(true);
    expect(deck.current()?.id).toBe('b');
  });

  it('goes on when the member does not exist any more', async () => {
    like.mockReturnValue(throwError(() => new AppError('notFound')));
    const deck = await deckOf(people('a', 'b'));
    deck.choose(true);
    expect(deck.current()?.id).toBe('b');
  });

  it('starts again with another filter', async () => {
    const deck = await deckOf(people('a', 'b'), people('b', 'c'));
    deck.choose(false);
    filter.set({ ...noFilter, minAge: 30 });
    await settle();
    expect(next).toHaveBeenLastCalledWith({ ...noFilter, minAge: 30 }, batchSize);
    expect([deck.current()?.id, deck.next()?.id]).toEqual(['b', 'c']);
    expect(deck.passed()).toBeUndefined();
  });
});
