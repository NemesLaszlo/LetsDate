import { DestroyableInjector, Injector, runInInjectionContext, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { MemberPresence, PresenceApi } from '../api/presence-api';
import { Presence } from './presence';

describe('Presence', () => {
  let answers: Subject<readonly MemberPresence[]>[];
  const watch = vi.fn<PresenceApi['watch']>(() => {
    answers.push(new Subject());
    return answers[answers.length - 1];
  });
  const is = (memberId: string, online: boolean | null): MemberPresence => ({
    memberId,
    online,
    lastActiveAt: new Date(),
  });
  let presence: Presence;

  beforeEach(() => {
    answers = [];
    watch.mockClear();
    TestBed.configureTestingModule({ providers: [{ provide: PresenceApi, useValue: { watch } }] });
    presence = TestBed.inject(Presence);
  });

  /** Like a component on the page. */
  function show(ids: () => readonly string[]): DestroyableInjector {
    const component = Injector.create({ providers: [], parent: TestBed.inject(Injector) });
    runInInjectionContext(component, () => presence.watch(ids));
    TestBed.tick();
    return component;
  }

  it('asks once for everybody on the page, and again only when they change', () => {
    const list = signal(['m3', 'm2']);
    show(list);
    const header = show(() => ['m2']);
    expect(watch.mock.calls).toEqual([[['m2', 'm3']]]);
    list.set(['m2', 'm3']);
    TestBed.tick();
    expect(watch).toHaveBeenCalledTimes(1);
    list.set(['m4']);
    TestBed.tick();
    expect(watch).toHaveBeenLastCalledWith(['m2', 'm4']);
    header.destroy();
    TestBed.tick();
    expect(watch).toHaveBeenLastCalledWith(['m4']);
  });

  it('knows who is there, and follows the changes', () => {
    show(() => ['m2', 'm3', 'm4']);
    expect(presence.of('m2')).toBeUndefined();
    answers[0].next([is('m2', true), is('m3', null)]);
    expect(['m2', 'm3', 'm4'].map((id) => presence.isOnline(id))).toEqual([true, false, false]);
    expect(presence.of('m4')).toBeUndefined();
    answers[0].next([is('m3', true)]);
    expect(presence.of('m2')).toBeUndefined();
    expect(presence.isOnline('m3')).toBe(true);
  });

  it('goes on without marks when nobody answers', () => {
    show(() => ['m2']);
    answers[0].next([is('m2', true)]);
    answers[0].error(new Error('gone'));
    expect(presence.isOnline('m2')).toBe(false);
    show(() => ['m3']);
    answers[1].next([is('m2', true)]);
    expect(presence.isOnline('m2')).toBe(true);
  });

  it('asks for nobody when nobody is shown, and for no more than the server takes', () => {
    const list = show(() => Array.from({ length: 120 }, (_, index) => `m${index}`));
    expect(watch.mock.calls[0][0]).toHaveLength(100);
    list.destroy();
    TestBed.tick();
    expect(watch).toHaveBeenCalledTimes(1);
  });
});
