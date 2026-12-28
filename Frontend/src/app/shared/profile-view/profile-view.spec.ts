import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Member } from '../../api/members-api';
import { PhotosApi } from '../../api/photos-api';
import { SafetyApi } from '../../api/safety-api';
import { Presence } from '../../core/presence';
import { registerIcons } from '../icons';
import { ProfileView } from './profile-view';

const mark: Member = {
  id: 'm2',
  knownAs: 'Mark',
  age: 34,
  gender: 'Male',
  city: 'Budapest',
  country: 'HU',
  mainPhotoId: 'p1',
  lastActiveAt: new Date(),
  createdAt: new Date(2026, 2, 5),
  likedByMe: false,
  likesMe: false,
  aboutMe: 'Hello <b>there</b>',
  facts: { smoking: 'Never' },
  answers: [{ question: 'A song I never skip', answer: 'The next one' }],
  interests: ['Chess'],
  photos: [{ id: 'p1' }, { id: 'p2' }],
};

@Component({
  imports: [ProfileView],
  template: `
    <app-profile-view [member]="member()" [reportable]="reportable()"
      ><h1>Heading</h1></app-profile-view
    >
  `,
})
class Page {
  readonly member = signal<Member | undefined>(undefined);
  readonly reportable = signal(true);
}

describe('ProfileView', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: PhotosApi, useValue: { url: (id: string) => `/${id}.webp` } },
        { provide: SafetyApi, useValue: {} },
        { provide: Presence, useValue: { watch: vi.fn(), isOnline: () => false } },
      ],
    });
    TestBed.runInInjectionContext(registerIcons);
  });

  function show(member: Member | undefined, reportable = true) {
    const fixture = TestBed.createComponent(Page);
    fixture.componentInstance.reportable.set(reportable);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const heading = element.querySelector('h1');
    fixture.componentInstance.member.set(member);
    fixture.detectChanges();
    return { element, heading, text: element.textContent.replace(/\s+/g, ' ') };
  }

  it('shows everything of a profile, and its texts as texts', () => {
    const { element, text } = show(mark);
    for (const part of [
      'Budapest, Hungary',
      'Smoking: Never',
      'A song I never skip',
      'The next one',
      'Hello <b>there</b>',
      'Chess',
      'Member since March 2026',
    ]) {
      expect(text).toContain(part);
    }
    expect([...element.querySelectorAll('img')].map((image) => image.alt)).toEqual([
      'Photo 1 of Mark',
      'Photo 2 of Mark',
    ]);
  });

  it('keeps the heading while the member arrives', () => {
    const { element, heading } = show(mark);
    expect(element.querySelector('h1')).toBe(heading);
    expect(show(undefined).text.trim()).toBe('Heading');
  });

  it('says "Likes you" only when it is so', () => {
    expect(show(mark).text).not.toContain('Likes you');
    expect(show({ ...mark, likesMe: true }).text).toContain('Likes you');
  });

  it('leaves out what is missing', () => {
    const { element, text } = show({
      ...mark,
      city: '',
      mainPhotoId: null,
      aboutMe: '',
      facts: {},
      answers: [],
      interests: [],
      photos: [],
    });
    expect(text).toContain('Mark has not written anything yet.');
    expect(element.querySelector('.place')?.textContent).toBe('Hungary');
    expect(element.querySelectorAll('h2, img, ul, button')).toHaveLength(0);
  });

  it('has a button to report each photo but the main one, and none on the own profile', () => {
    const options = (element: HTMLElement) =>
      [...element.querySelectorAll('button')].map((button) => button.ariaLabel);
    expect(options(show(mark).element)).toEqual(['Report photo 2']);
    expect(options(show(mark, false).element)).toEqual([]);
  });
});
