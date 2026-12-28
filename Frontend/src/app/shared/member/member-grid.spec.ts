import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { LikesApi } from '../../api/likes-api';
import { MessagesApi } from '../../api/messages-api';
import { PhotosApi } from '../../api/photos-api';
import { AppError } from '../../core/http/app-error';
import { registerIcons } from '../icons';
import { Toasts } from '../toasts';
import { MemberGrid } from './member-grid';
import { OpenConversation } from './open-conversation';

describe('MemberGrid', () => {
  it('shows a like at once and takes it back when the server refuses', () => {
    const answer = new Subject<void>();
    const setLiked = vi.fn(() => answer);
    const failed = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: LikesApi, useValue: { setLiked } },
        { provide: MessagesApi, useValue: {} },
        { provide: PhotosApi, useValue: {} },
        { provide: Toasts, useValue: { failed } },
      ],
    });
    TestBed.runInInjectionContext(registerIcons);
    const fixture = TestBed.createComponent(MemberGrid);
    const mark = {
      id: 'm2',
      knownAs: 'Mark',
      mainPhotoId: null,
      lastActiveAt: new Date(),
      likedByMe: false,
    };
    fixture.componentRef.setInput('members', [mark]);
    fixture.detectChanges();
    const heart = () =>
      (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[aria-label="Like Mark"]');

    heart()?.click();
    fixture.detectChanges();
    // A second click has to wait for the answer to the first one.
    heart()?.click();
    fixture.detectChanges();
    expect(setLiked).toHaveBeenCalledExactlyOnceWith('m2', true);
    expect(heart()?.getAttribute('aria-pressed')).toBe('true');

    answer.error(new AppError('offline'));
    fixture.detectChanges();
    expect(heart()?.getAttribute('aria-pressed')).toBe('false');
    expect(failed).toHaveBeenCalledOnce();
  });
});

describe('OpenConversation', () => {
  function set(open: MessagesApi['open']) {
    const failed = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: MessagesApi, useValue: { open } },
        { provide: Toasts, useValue: { failed } },
      ],
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    return { failed, navigate, conversation: TestBed.inject(OpenConversation) };
  }

  it('goes to the conversation that the server names', async () => {
    const { navigate, conversation } = set((memberId) => of(`conversation-of-${memberId}`));
    await conversation.with('m2');
    expect(navigate).toHaveBeenCalledWith(['/messages', 'conversation-of-m2']);
  });

  it('stays and says why when the server refuses', async () => {
    const error = new AppError('notFound');
    const { failed, navigate, conversation } = set(() => throwError(() => error));
    await conversation.with('m2');
    expect(navigate).not.toHaveBeenCalled();
    expect(failed).toHaveBeenCalledWith(error);
  });
});
