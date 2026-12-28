import { countFilters, defaultQuery, readQuery, writeQuery } from './member-query';

describe('member query', () => {
  it('reads the address', () => {
    expect(
      readQuery({ gender: 'Female', minAge: '25', maxAge: '40', orderBy: 'created', page: '3' }),
    ).toEqual({ gender: 'Female', minAge: 25, maxAge: 40, orderBy: 'created', page: 3 });
  });

  it('replaces nonsense by the defaults', () => {
    expect(readQuery({})).toEqual(defaultQuery);
    expect(
      readQuery({ gender: 'x', minAge: '5', maxAge: 'abc', orderBy: 'name', page: '-1' }),
    ).toEqual(defaultQuery);
    expect(readQuery({ minAge: '40', maxAge: '30' })).toMatchObject({ minAge: 40, maxAge: 99 });
  });

  it('knows "Everyone" and leaves the start to the server', () => {
    expect(readQuery({ gender: 'all' }).gender).toBe('all');
    expect(readQuery({}).gender).toBeUndefined();
    expect(writeQuery({ ...defaultQuery, gender: 'all' }).gender).toBe('all');
  });

  it('writes only what differs from the defaults', () => {
    expect(writeQuery({ ...defaultQuery, minAge: 30, page: 2 })).toEqual({
      gender: null,
      minAge: '30',
      maxAge: null,
      orderBy: null,
      page: '2',
    });
  });

  it('counts the filters, the two ages as one', () => {
    expect(countFilters(defaultQuery)).toBe(0);
    expect(countFilters({ ...defaultQuery, gender: 'Male', minAge: 30, maxAge: 40 })).toBe(2);
  });
});
