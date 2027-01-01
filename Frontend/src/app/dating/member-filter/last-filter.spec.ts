import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Session } from '../../core/session';
import { LastFilter } from './last-filter';
import { noFilter } from './member-filter';

describe('LastFilter', () => {
  const userId = signal<string | undefined>('m1');
  const start = () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: Session, useValue: { userId } }] });
    return TestBed.inject(LastFilter);
  };
  beforeEach(() => {
    localStorage.clear();
    userId.set('m1');
  });

  it('is there at the next visit, for each account its own', () => {
    expect(start().filter()).toBeUndefined();
    start().set({ ...noFilter, minAge: 30 });
    const last = start();
    expect(last.filter()).toEqual({ ...noFilter, minAge: 30 });
    userId.set('m2');
    expect(last.filter()).toBeUndefined();
  });

  it('ignores what somebody else wrote there', () => {
    localStorage.setItem('letsdate.account.m1.filter', '{"gender":"x","minAge":"7"}');
    expect(start().filter()).toEqual(noFilter);
    localStorage.setItem('letsdate.account.m1.filter', 'no JSON');
    expect(start().filter()).toBeUndefined();
  });
});
