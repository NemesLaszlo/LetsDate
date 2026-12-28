import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MemberSummary } from '../../api/members-api';
import { PhotosApi } from '../../api/photos-api';
import { registerIcons } from '../icons';
import { MemberCard } from './member-card';

const mark: MemberSummary = {
  id: 'm2',
  knownAs: 'Mark',
  age: 34,
  city: 'Budapest',
  country: 'HU',
  mainPhotoId: null,
  online: true,
  lastActiveAt: new Date(),
  likedByMe: false,
};

describe('MemberCard', () => {
  function show(member: MemberSummary) {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: PhotosApi, useValue: {} }],
    });
    TestBed.runInInjectionContext(registerIcons);
    const fixture = TestBed.createComponent(MemberCard);
    fixture.componentRef.setInput('member', member);
    const liked: boolean[] = [];
    fixture.componentInstance.likedChange.subscribe((value) => liked.push(value));
    fixture.detectChanges();
    return { element: fixture.nativeElement as HTMLElement, liked };
  }

  it('leads to the member', () => {
    const { element } = show(mark);
    expect(element.querySelector('h2 a')?.getAttribute('href')).toBe('/members/m2');
    expect(element.textContent).toContain('Mark, 34');
    expect(element.textContent).toContain('Online now');
  });

  it.each([true, false])('asks for the opposite when liked is %s', (liked) => {
    const card = show({ ...mark, likedByMe: liked });
    const button = card.element.querySelector<HTMLElement>('[aria-label="Like Mark"]');
    expect(button?.getAttribute('aria-pressed')).toBe(String(liked));
    button?.click();
    expect(card.liked).toEqual([!liked]);
  });
});
