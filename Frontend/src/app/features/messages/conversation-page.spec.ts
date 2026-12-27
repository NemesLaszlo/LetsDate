import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { MembersApi } from '../../api/members-api';
import { MessagesApi } from '../../api/messages-api';
import { Message, Thread } from '../../api/models';
import { AppError } from '../../core/http/app-error';
import { registerIcons } from '../../shared/icons';
import { ConversationPage } from './conversation-page';
import { Conversations } from './conversations';

describe('ConversationPage', () => {
  const thread: Thread = {
    id: 'c2',
    memberId: 'm2',
    knownAs: 'Mark',
    photoUrl: null,
    online: true,
    lastActive: new Date(),
    writing: 'open',
    messages: [],
  };
  const settle = async () => {
    TestBed.tick();
    await new Promise((done) => setTimeout(done));
    TestBed.tick();
  };

  async function open(shown: Partial<Thread>, send: unknown = vi.fn()): Promise<HTMLElement> {
    let blocked = shown.writing === 'blocked-by-me';
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: MessagesApi,
          useValue: {
            thread: () =>
              of({
                ...thread,
                ...shown,
                ...(!blocked && shown.writing === 'blocked-by-me' ? { writing: 'open' } : {}),
              }),
            markRead: () => of(undefined),
            send,
          },
        },
        {
          provide: MembersApi,
          useValue: {
            unblock: () => {
              blocked = false;
              return of(undefined);
            },
          },
        },
        { provide: Conversations, useValue: { changed: vi.fn() } },
      ],
    });
    TestBed.runInInjectionContext(registerIcons);
    const fixture = TestBed.createComponent(ConversationPage);
    fixture.componentRef.setInput('conversationId', 'c2');
    await settle();
    return fixture.nativeElement as HTMLElement;
  }

  it('keeps a message that was not sent and sends it again with the same id', async () => {
    const send = vi.fn((_id: string, message: Pick<Message, 'id' | 'text'>) =>
      send.mock.calls.length === 1
        ? throwError(() => new AppError('offline'))
        : of<Message>({ ...message, mine: true, sentAt: new Date(), state: 'sent' }),
    );
    const element = await open({}, send);

    const box = element.querySelector('textarea')!;
    box.value = '  Hello  ';
    box.dispatchEvent(new Event('input'));
    await settle();
    element.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await settle();
    expect(element.querySelector('li')?.textContent).toContain('Hello');
    expect(element.querySelector('li')?.textContent).toContain('Not sent');
    expect(box.value).toBe('');

    element.querySelector<HTMLElement>('.failed button')?.click();
    await settle();
    expect(element.querySelectorAll('li')).toHaveLength(1);
    expect(element.querySelector('li')?.textContent).toContain('· Sent');
    expect(send.mock.calls[1][1].id).toBe(send.mock.calls[0][1].id);
    expect(send.mock.calls[0][1].text).toBe('Hello');
  });

  const old: Message = {
    id: '1',
    mine: false,
    text: 'See you on Friday.',
    sentAt: new Date(),
    state: 'read',
  };

  it('stays readable when it is closed, without a field to write and without a reason', async () => {
    const element = await open({ writing: 'closed', online: false, messages: [old] });
    expect(element.textContent).toContain('See you on Friday.');
    expect(element.textContent).toContain('You can no longer write in this conversation.');
    expect(element.querySelector('textarea')).toBeNull();
    expect(element.textContent).not.toMatch(/online|active|block/i);
    expect(element.querySelector('h1 a')).toBeNull();
  });

  it('tells the person who blocked, and opens again after "Unblock"', async () => {
    const element = await open({ writing: 'blocked-by-me', online: false, messages: [old] });
    expect(element.textContent).toContain('See you on Friday.');
    expect(element.textContent).toContain('You blocked Mark');
    expect(element.querySelector('textarea')).toBeNull();
    element.querySelector<HTMLElement>('.closed button')?.click();
    await settle();
    expect(element.textContent).not.toContain('You blocked Mark');
    expect(element.querySelector('textarea')).not.toBeNull();
  });
});
