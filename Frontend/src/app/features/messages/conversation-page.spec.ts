import { LiveAnnouncer } from '@angular/cdk/a11y';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { Message, MessagesApi, Thread } from '../../api/messages-api';
import { SafetyApi } from '../../api/safety-api';
import { AppError } from '../../core/http/app-error';
import { Session } from '../../core/session';
import { ConfirmService } from '../../shared/dialog/confirm.service';
import { registerIcons } from '../../shared/icons';
import { ConversationPage } from './conversation-page';
import { Conversations } from './conversations';
import { Outbox } from './outbox';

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
  const announce = vi.fn();
  const settle = async () => {
    TestBed.tick();
    await new Promise((done) => setTimeout(done));
    TestBed.tick();
  };

  beforeEach(() => {
    announce.mockClear();
  });

  async function open(shown: Partial<Thread>, api: object = {}): Promise<HTMLElement> {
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
            ...api,
          },
        },
        {
          provide: SafetyApi,
          useValue: {
            unblock: () => {
              blocked = false;
              return of(undefined);
            },
          },
        },
        { provide: Conversations, useValue: { changed: vi.fn() } },
        { provide: LiveAnnouncer, useValue: { announce } },
        { provide: Session, useValue: { userId: () => 'm1' } },
        { provide: ConfirmService, useValue: { ask: () => Promise.resolve(true) } },
      ],
    });
    TestBed.runInInjectionContext(() => {
      registerIcons();
      registerIcons({ copy: '<svg></svg>', send: '<svg></svg>' });
    });
    return show();
  }

  /** Again for the same data, like somebody who comes back. */
  async function show(): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(ConversationPage);
    fixture.componentRef.setInput('conversationId', 'c2');
    await settle();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the state of a message that was not sent and sends it again', async () => {
    const send = vi.fn((_id: string, message: Pick<Message, 'id' | 'text'>) =>
      send.mock.calls.length === 1
        ? throwError(() => new AppError('offline'))
        : of<Message>({ ...message, order: 1, mine: true, sentAt: new Date(), state: 'sent' }),
    );
    const element = await open({}, { send });
    const box = element.querySelector('textarea')!;
    box.value = '  Hello  ';
    box.dispatchEvent(new Event('input'));
    await settle();
    element.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await settle();
    expect(element.querySelector('li')?.textContent).toContain('Hello');
    expect(element.querySelector('li')?.textContent).toContain('Not sent');
    expect(box.value).toBe('');
    expect(announce).toHaveBeenLastCalledWith('Message not sent');

    element.querySelector<HTMLElement>('.failed button')?.click();
    await settle();
    expect(element.querySelectorAll('li')).toHaveLength(1);
    expect(element.querySelector('li')?.textContent).toContain('· Sent');
    expect(send.mock.calls[0][1].text).toBe('Hello');
  });

  it('announces every sent message, also two with the same text', async () => {
    await open({}, { send: (_id: string, message: Message) => of({ ...message, order: 1 }) });
    const outbox = TestBed.inject(Outbox);
    outbox.write(thread, 'Hello');
    outbox.write(thread, 'Hello');
    outbox.write({ ...thread, id: 'c3' }, 'In another conversation');
    expect(announce.mock.calls).toEqual([['Message sent'], ['Message sent']]);
  });

  it('keeps an unsent message when the conversation is loaded again', async () => {
    const send = () => throwError(() => new AppError('offline'));
    const first = await open({}, { send });
    TestBed.inject(Outbox).write(thread, 'Hello');
    await settle();
    expect(first.textContent).toContain('Hello');
    const again = await show();
    expect(again.textContent).toContain('Hello');
    expect(again.textContent).toContain('Not sent');
  });

  it('removes a stored message from the outbox', async () => {
    const send = () => throwError(() => new AppError('offline'));
    const messages: Message[] = [];
    await open({ messages }, { send });
    const outbox = TestBed.inject(Outbox);
    outbox.write(thread, 'Hello');
    // The answer got lost, but the server has the message.
    messages.push({ ...outbox.messages('c2')[0], order: 1, state: 'sent' });
    const again = await show();
    expect(outbox.messages('c2')).toEqual([]);
    expect(again.querySelectorAll('li')).toHaveLength(1);
    expect(again.textContent).not.toContain('Not sent');
  });

  it('deletes an unsent message without asking the server', async () => {
    const remove = vi.fn(() => of(undefined));
    const element = await open(
      {},
      { send: () => throwError(() => new AppError('offline')), delete: remove },
    );
    TestBed.inject(Outbox).write(thread, 'Hello');
    await settle();
    element.querySelector<HTMLElement>('.bubble')?.click();
    await settle();
    [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')]
      .find((item) => item.textContent?.includes('Delete'))
      ?.click();
    await settle();
    expect(element.querySelector('li')).toBeNull();
    expect(remove).not.toHaveBeenCalled();
  });

  const old: Message = {
    id: '1',
    order: 1,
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
