import { TestBed } from '@angular/core/testing';
import { MembersApi } from './members-api';
import { loadData, provideApis } from './providers';

describe('provideApis', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideApis()] }));

  it('has something for every area as soon as the data is loaded', async () => {
    expect(() => TestBed.inject(MembersApi)).toThrow('before loadData() was through');
    TestBed.resetTestingModule();
    const providers = provideApis();
    TestBed.configureTestingModule({ providers });
    await loadData();
    for (const { provide: area } of providers as { provide: typeof MembersApi }[]) {
      expect(TestBed.inject(area)).toBeInstanceOf(area);
      expect(TestBed.inject(area)).toBe(TestBed.inject(area));
    }
  });
});
