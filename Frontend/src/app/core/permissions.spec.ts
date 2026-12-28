import { permissionInfos } from '../api/demo/permissions';
import { permissionName, permissionText } from './permissions';

describe('permissions', () => {
  it.each(permissionInfos.map(({ name }) => name))('have a name and a sentence for %s', (name) => {
    expect(permissionText(name)?.name).toBeTruthy();
    expect(permissionText(name)?.text).toMatch(/\.$/);
  });

  it('show one that has no text yet by its own name', () => {
    expect(permissionName('SomethingNew')).toBe('SomethingNew');
  });
});
