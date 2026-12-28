import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject } from 'rxjs';
import { ModerationApi } from '../../api/moderation-api';
import { OpenWork } from '../../core/open-work';
import { registerIcons } from '../../shared/icons';
import { PhotosPage } from './photos-page';

describe('PhotosPage', () => {
  const photo = (id: string, knownAs: string) => ({ id, memberId: `m-${id}`, knownAs });
  const page = (...items: ReturnType<typeof photo>[]) => ({
    items,
    page: 1,
    pageSize: 24,
    total: items.length,
  });
  const refresh = vi.fn();
  const waitingPhotos = vi.fn<ModerationApi['waitingPhotos']>();
  const approvePhoto = vi.fn<ModerationApi['approvePhoto']>();
  const rejectPhoto = vi.fn<ModerationApi['rejectPhoto']>();

  async function open() {
    vi.clearAllMocks();
    waitingPhotos.mockReturnValueOnce(of(page(photo('p1', 'Mark'))));
    waitingPhotos.mockReturnValue(of(page(photo('p2', 'Nora'))));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: ModerationApi,
          useValue: { waitingPhotos, approvePhoto, rejectPhoto, photoUrl: () => '/1.jpg' },
        },
        { provide: OpenWork, useValue: { refresh } },
      ],
    });
    TestBed.runInInjectionContext(registerIcons);
    const fixture = TestBed.createComponent(PhotosPage);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const press = (action: string) =>
      element.querySelector<HTMLElement>(`[aria-label="${action} photo of Mark"]`)?.click();
    return { fixture, element, press };
  }

  it('ignores further clicks while a photo is approved, and then asks for the next ones', async () => {
    const answer = new Subject<void>();
    approvePhoto.mockReturnValue(answer);
    const { fixture, element, press } = await open();
    press('Approve');
    press('Approve');
    expect(approvePhoto).toHaveBeenCalledExactlyOnceWith('p1');
    answer.next();
    answer.complete();
    await fixture.whenStable();
    expect(element.querySelector('li')?.textContent).toContain('Nora');
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('rejects a photo only with a reason', async () => {
    rejectPhoto.mockReturnValue(of(undefined));
    const { fixture, element, press } = await open();
    press('Reject');
    await fixture.whenStable();
    const dialog = document.querySelector('app-reject-dialog')!;
    const send = async () => {
      dialog.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
      await fixture.whenStable();
    };
    await send();
    expect(rejectPhoto).not.toHaveBeenCalled();
    expect(dialog.textContent).toContain('Write why this photo is not approved.');
    const reason = dialog.querySelector('textarea')!;
    reason.value = 'Your face cannot be seen.';
    reason.dispatchEvent(new Event('input'));
    await send();
    expect(rejectPhoto).toHaveBeenCalledExactlyOnceWith('p1', 'Your face cannot be seen.');
    await vi.waitFor(() => expect(element.querySelector('li')?.textContent).toContain('Nora'));
  });
});
