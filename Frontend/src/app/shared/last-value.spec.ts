import { resource, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { lastValue } from './last-value';

describe('lastValue', () => {
  it('keeps the old value while the next is loading, but not after an error', async () => {
    const page = signal(1);
    const answers: { resolve: (value: string) => void; reject: (error: Error) => void }[] = [];
    const [list, shown] = TestBed.runInInjectionContext(() => {
      const list = resource({
        params: () => page(),
        loader: () => new Promise<string>((resolve, reject) => answers.push({ resolve, reject })),
      });
      return [list, lastValue(list)];
    });
    const settle = async () => {
      TestBed.tick();
      await new Promise((done) => setTimeout(done));
      TestBed.tick();
    };

    await settle();
    expect(shown()).toBeUndefined();
    answers[0].resolve('one');
    await settle();
    expect(shown()).toBe('one');

    page.set(2);
    await settle();
    expect(list.hasValue()).toBe(false);
    expect(shown()).toBe('one');
    answers[1].resolve('two');
    await settle();
    expect(shown()).toBe('two');

    page.set(3);
    await settle();
    answers[2].reject(new Error('no'));
    await settle();
    expect(shown()).toBeUndefined();
  });
});
