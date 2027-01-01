import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { PhotosApi } from '../../api/photos-api';
import { OwnMember, ProfileApi } from '../../api/profile-api';
import { AppError } from '../../core/http/app-error';
import { Session } from '../../core/session';
import { ConfirmService } from '../../shared/dialog/confirm.service';
import { registerIcons } from '../../shared/icons';
import { ProfilePage } from './profile-page';

describe('ProfilePage', () => {
  const refresh = vi.fn(() => Promise.resolve());
  const orderPhotos = vi.fn<ProfileApi['orderPhotos']>(() => of(undefined));

  async function open(saved = new Subject<OwnMember>()) {
    refresh.mockClear();
    orderPhotos.mockClear();
    const profile = {
      id: 'm1',
      knownAs: 'Anna',
      aboutMe: 'Hello',
      facts: { work: 'Gardener' },
      revision: 1,
      city: 'Szeged',
      country: 'HU',
      mainPhotoId: 'p1',
      photos: [
        { id: 'p1', state: 'Approved', rejectReason: null },
        { id: 'p2', state: 'Approved', rejectReason: null },
      ],
    };
    const save = vi.fn<ProfileApi['save']>(() => saved);
    // As if a moderator cleared the texts after the page was opened.
    const get = vi.fn(() => of({ ...profile, revision: get.mock.calls.length }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ProfileApi, useValue: { get, save, orderPhotos } },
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
    const field = (label: string) =>
      [...element.querySelectorAll('mat-form-field')]
        .find((one) => one.textContent?.includes(label))!
        .querySelector('input')!;
    const city = () => field('City');
    const type = async (text: string, input = city()) => {
      input.value = text;
      input.dispatchEvent(new Event('input'));
      await settle();
    };
    const submit = async () => {
      element.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
      await settle();
    };
    await settle();
    const page = fixture.componentInstance;
    return { page, element, profile, get, save, settle, show, field, city, type, submit };
  }

  it('keeps what was typed when the profile is loaded again for a new main photo', async () => {
    const { element, get, save, settle, show, city, type, submit } = await open();
    expect(city().value).toBe('Szeged');
    await type('Pécs');
    await show('photos');
    [...element.querySelectorAll('button')]
      .find((button) => button.textContent?.includes('Make main'))
      ?.click();
    await settle();
    expect(orderPhotos).toHaveBeenCalledWith(['p2', 'p1']);
    expect(get).toHaveBeenCalledTimes(2);
    expect(refresh).toHaveBeenCalledOnce();
    await show('about');
    expect(city().value).toBe('Pécs');
    // So the server can see that the texts are those of an older profile.
    await submit();
    expect(save.mock.lastCall?.[0].revision).toBe(1);
  });

  it('keeps what is typed while a save runs, as a change that is not saved yet', async () => {
    const answer = new Subject<OwnMember>();
    const { page, profile, save, settle, city, type, submit } = await open(answer);
    await type('Pécs');
    await submit();
    // The facts are not in the form, but the server takes all or nothing.
    expect(save.mock.lastCall?.[0]).toEqual({
      knownAs: 'Anna',
      aboutMe: 'Hello',
      city: 'Pécs',
      country: 'HU',
      facts: { work: 'Gardener' },
      revision: 1,
    });
    await type('Pécsvárad');
    answer.next({ ...profile, city: 'Pécs' } as unknown as OwnMember);
    answer.complete();
    await settle();
    expect(city().value).toBe('Pécsvárad');
    expect(await page.canLeave()).toBe(false);
    await type('Pécs');
    expect(await page.canLeave()).toBe(true);
    expect(refresh).not.toHaveBeenCalled();
  });

  describe('after a moderator cleared the texts', () => {
    const refused = () =>
      throwError(() => new AppError('conflict', null, { code: 'ProfileChanged' }));

    it('says so and shows the profile without the old texts and without what was typed', async () => {
      const { page, element, profile, get, save, settle, field, city, type, submit } = await open();
      const cleared = {
        ...profile,
        knownAs: 'Member',
        city: '',
        aboutMe: '',
        facts: { work: '' },
        revision: 2,
      };
      get.mockReturnValue(of(cleared));
      save.mockImplementationOnce(refused);
      await type('Pécs');
      await submit();
      const notice = element.querySelector('.notice');
      expect(notice?.textContent).toContain('The moderators have cleared the texts');
      expect(document.activeElement).toBe(notice);
      expect([field('Name others see').value, city().value]).toEqual(['Member', '']);
      expect(element.querySelector('textarea')?.value).toBe('');
      expect(element.querySelector('app-form-error p')).toBeNull();
      expect(await page.canLeave()).toBe(true);
      expect(refresh).toHaveBeenCalledOnce();
      expect(save).toHaveBeenCalledOnce();

      await type('Szeged');
      await submit();
      await settle();
      expect(save.mock.lastCall?.[0]).toMatchObject({
        aboutMe: '',
        facts: { work: '' },
        revision: 2,
      });
      expect(element.querySelector('.notice')).toBeNull();
    });

    it('keeps the old revision when the profile cannot be loaded, so nothing comes back', async () => {
      const { element, get, save, city, type, submit } = await open();
      save.mockImplementation(refused);
      get.mockReturnValue(throwError(() => new AppError('offline')));
      await type('Pécs');
      await submit();
      expect(element.querySelector('app-form-error')?.textContent).toContain('cannot be reached');
      expect(city().value).toBe('Pécs');
      await submit();
      expect(save.mock.calls.map(([{ revision }]) => revision)).toEqual([1, 1]);
    });
  });

  it('shows a new name in the bar as well', async () => {
    const answer = new Subject<OwnMember>();
    const { profile, field, settle, type, submit } = await open(answer);
    await type('Annie', field('Name others see'));
    await submit();
    answer.next({ ...profile, knownAs: 'Annie' } as unknown as OwnMember);
    answer.complete();
    await settle();
    expect(refresh).toHaveBeenCalledOnce();
  });
});
