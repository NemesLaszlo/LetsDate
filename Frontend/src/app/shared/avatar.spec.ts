import { TestBed } from '@angular/core/testing';
import { Avatar } from './avatar';

function show(inputs: Record<string, unknown>): HTMLElement {
  const fixture = TestBed.createComponent(Avatar);
  for (const [name, value] of Object.entries({ name: 'anna', ...inputs })) {
    fixture.componentRef.setInput(name, value);
  }
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('Avatar', () => {
  it('shows the photo', () => {
    const element = show({ photoUrl: '/photo.jpg' });
    expect(element.querySelector('img')?.getAttribute('src')).toBe('/photo.jpg');
    expect(element.querySelector('[data-letter]')).toBeNull();
  });

  it('shows the first letter without a photo', () => {
    expect(show({}).querySelector('[data-letter]')?.getAttribute('data-letter')).toBe('A');
  });

  it('marks who is online, also for a screen reader', () => {
    expect(show({ online: true }).querySelector('[aria-label="Online"]')).not.toBeNull();
    expect(show({ online: false }).querySelector('[aria-label="Online"]')).toBeNull();
  });
});
