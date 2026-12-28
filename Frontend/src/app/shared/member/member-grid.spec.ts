import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { EMPTY, of, Subject, throwError } from 'rxjs';
import { LikesApi } from '../../api/likes-api';
import { Conversation, MessagesApi } from '../../api/messages-api';
import { PhotosApi } from '../../api/photos-api';
import { AppError } from '../../core/http/app-error';
import { Presence } from '../../core/presence';
import { registerIcons } from '../icons';
import { Toasts } from '../toasts';
import { Likes } from './likes';
import { MemberGrid } from './member-grid';
import { OpenConversation } from './open-conversation';

describe('MemberGrid', () => {
  it('shows a like at once and takes it back when the server refuses', async () => {
    const answer = new Subject<{ mutual: boolean }>();
    const like = vi.fn(() => answer);
    const failed = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: LikesApi, useValue: { like } },
        { provide: MessagesApi, useValue: {} },
        { provide: PhotosApi, useValue: {} },
        { provide: Presence, useValue: { watch: vi.fn(), isOnline: () => false } },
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
    expect(like).toHaveBeenCalledExactlyOnceWith('m2');
    expect(heart()?.getAttribute('aria-pressed')).toBe('true');

    answer.error(new AppError('offline'));
    await vi.waitFor(() => expect(failed).toHaveBeenCalledOnce());
    fixture.detectChanges();
    expect(heart()?.getAttribute('aria-pressed')).toBe('false');
  });
});

describe('Likes', () => {
  function set(api: Partial<LikesApi>): Likes {
    TestBed.configureTestingModule({
      providers: [
        { provide: LikesApi, useValue: api },
        { provide: Toasts, useValue: { failed: vi.fn() } },
      ],
    });
    return TestBed.inject(Likes);
  }

  it.each([true, false])('says whether the two like each other now (%s)', async (mutual) => {
    const likes = set({ like: () => of({ mutual }), unlike: () => EMPTY });
    expect(await likes.set('m2', true, vi.fn())).toBe(mutual);
    expect(await likes.set('m2', false, vi.fn())).toBe(false);
  });

  it('says no when the server refuses', async () => {
    const likes = set({ like: () => throwError(() => new AppError('server')) });
    const show = vi.fn();
    expect(await likes.set('m2', true, show)).toBe(false);
    expect(show.mock.calls).toEqual([[true], [false]]);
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
    const { navigate, conversation } = set((memberId) =>
      of({ id: `conversation-of-${memberId}` } as Conversation),
    );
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
