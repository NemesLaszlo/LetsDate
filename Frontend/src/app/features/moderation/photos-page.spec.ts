import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject } from 'rxjs';
import { ModerationApi } from '../../api/moderation-api';
import { OpenWork } from '../../core/open-work';
import { registerIcons } from '../../shared/icons';
import { PhotosPage } from './photos-page';

it('ignores further clicks while a photo is reviewed', async () => {
  const answer = new Subject<void>();
  const reviewPhoto = vi.fn(() => answer);
  const refresh = vi.fn();
  const photo = { id: 'p1', memberId: 'm2', knownAs: 'Mark', url: '/1.jpg' };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: ModerationApi, useValue: { photos: () => of([photo]), reviewPhoto } },
      { provide: OpenWork, useValue: { refresh } },
    ],
  });
  TestBed.runInInjectionContext(registerIcons);
  const fixture = TestBed.createComponent(PhotosPage);
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  const press = (action: string) =>
    element.querySelector<HTMLElement>(`[aria-label="${action} photo of Mark"]`)?.click();

  press('Approve');
  press('Approve');
  press('Reject');
  expect(reviewPhoto).toHaveBeenCalledExactlyOnceWith('p1', true);
  answer.next();
  answer.complete();
  await fixture.whenStable();
  expect(element.querySelectorAll('li')).toHaveLength(0);
  expect(refresh).toHaveBeenCalledOnce();
});
