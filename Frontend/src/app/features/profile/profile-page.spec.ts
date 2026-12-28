import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject } from 'rxjs';
import { PhotosApi } from '../../api/photos-api';
import { ProfileApi } from '../../api/profile-api';
import { Session } from '../../core/session';
import { ConfirmService } from '../../shared/dialog/confirm.service';
import { registerIcons } from '../../shared/icons';
import { ProfilePage } from './profile-page';

describe('ProfilePage', () => {
  const refresh = vi.fn(() => Promise.resolve());
  const setMainPhoto = vi.fn<ProfileApi['setMainPhoto']>(() => of(undefined));

  async function open(saved = new Subject<void>()) {
    refresh.mockClear();
    setMainPhoto.mockClear();
    const profile = {
      id: 'm1',
      aboutMe: 'Hello',
      city: 'Szeged',
      country: 'HU',
      mainPhotoId: 'p1',
      photos: [
        { id: 'p1', state: 'Approved', rejectReason: null },
        { id: 'p2', state: 'Approved', rejectReason: null },
      ],
    };
    const save = vi.fn<ProfileApi['save']>(() => saved);
    const get = vi.fn(() => of({ ...profile }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ProfileApi, useValue: { get, save, setMainPhoto } },
        { provide: PhotosApi, useValue: { url: (id: string) => `/${id}.jpg` } },
        { provide: Session, useValue: { user: () => ({ id: 'm1' }), refresh } },
        { provide: ConfirmService, useValue: { ask: () => Promise.resolve(false) } },
      ],
    });
    TestBed.runInInjectionContext(registerIcons);
    const fixture = TestBed.createComponent(ProfilePage);
    const element = fixture.nativeElement as HTMLElement;
    const settle = async () => {
      await new Promise((done) => setTimeout(done));
      await fixture.whenStable();
    };
    const show = async (tab: string) => {
      fixture.componentRef.setInput('tab', tab);
      await settle();
    };
    const city = () =>
      [...element.querySelectorAll('mat-form-field')]
        .find((field) => field.textContent?.includes('City'))!
        .querySelector('input')!;
    const type = async (text: string) => {
      city().value = text;
      city().dispatchEvent(new Event('input'));
      await settle();
    };
    await settle();
    return { page: fixture.componentInstance, element, get, save, settle, show, city, type };
  }

  it('keeps what was typed when the profile is loaded again for a new main photo', async () => {
    const { element, get, settle, show, city, type } = await open();
    expect(city().value).toBe('Szeged');
    await type('Pécs');
    await show('photos');
    [...element.querySelectorAll('button')]
      .find((button) => button.textContent?.includes('Make main'))
      ?.click();
    await settle();
    expect(setMainPhoto).toHaveBeenCalledWith('p2');
    expect(get).toHaveBeenCalledTimes(2);
    expect(refresh).toHaveBeenCalledOnce();
    await show('about');
    expect(city().value).toBe('Pécs');
  });

  it('keeps what is typed while a save runs, as a change that is not saved yet', async () => {
    const answer = new Subject<void>();
    const { page, element, save, settle, city, type } = await open(answer);
    await type('Pécs');
    element.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await settle();
    expect(save.mock.lastCall?.[0]).toEqual({ aboutMe: 'Hello', city: 'Pécs', country: 'HU' });
    await type('Pécsvárad');
    answer.next();
    answer.complete();
    await settle();
    expect(city().value).toBe('Pécsvárad');
    expect(await page.canLeave()).toBe(false);
    await type('Pécs');
    expect(await page.canLeave()).toBe(true);
  });
});
