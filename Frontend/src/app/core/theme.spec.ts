import { TestBed } from '@angular/core/testing';
import { Theme } from './theme';

describe('Theme', () => {
  const root = document.documentElement;

  beforeEach(() => {
    localStorage.clear();
    delete root.dataset['theme'];
  });

  it('follows the system at first', () => {
    expect(TestBed.inject(Theme).choice()).toBe('system');
    expect(root.dataset['theme']).toBeUndefined();
  });

  it('applies and keeps a choice', () => {
    TestBed.inject(Theme).choose('dark');
    expect(root.dataset['theme']).toBe('dark');
    TestBed.resetTestingModule();
    expect(TestBed.inject(Theme).choice()).toBe('dark');
    TestBed.inject(Theme).choose('system');
    expect(root.dataset['theme']).toBeUndefined();
  });
});
