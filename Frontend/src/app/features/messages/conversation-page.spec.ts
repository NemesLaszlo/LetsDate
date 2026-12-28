import { LiveAnnouncer } from '@angular/cdk/a11y';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { map, of, throwError } from 'rxjs';
import { Conversation, Message, MessagesApi } from '../../api/messages-api';
import { MembersApi } from '../../api/members-api';
import { LikesApi } from '../../api/likes-api';
import { PhotosApi } from '../../api/photos-api';
import { SafetyApi } from '../../api/safety-api';
import { AppError } from '../../core/http/app-error';
import { Presence } from '../../core/presence';
import { Session } from '../../core/session';
import { ConfirmService } from '../../shared/dialog/confirm.service';
import { registerIcons } from '../../shared/icons';
import { ConversationPage } from './conversation-page';
import { Conversations } from './conversations';
import { Outbox } from './outbox';

describe('ConversationPage', () => {
  const conversation: Conversation = {
    id: 'c2',
    member: { id: 'm2', knownAs: 'Mark', mainPhotoId: null },
    writing: 'Open',
    lastMessage: null,
    unread: 0,
    otherDeliveredSeq: 0,
    otherReadSeq: 0,
  };
  const stored = (seq: number, more: Partial<Message> = {}): Message => ({
    id: `s${seq}`,
    seq,
    senderId: 'm1',
    clientMessageId: `b${seq}`,
    kind: 'Text',
    text: `Message ${seq}`,
    createdAt: new Date(),
    ...more,
  });
  const send = vi.fn<MessagesApi['send']>();
  const older = vi.fn<MessagesApi['messages']>();
  const markRead = vi.fn<MessagesApi['markRead']>(() => of(undefined));
  const offline = () => throwError(() => new AppError('offline'));
  const announce = vi.fn();
  const presence = vi.fn<Presence['of']>();
  const settle = async () => {
    TestBed.tick();
    await new Promise((done) => setTimeout(done));
    TestBed.tick();
  };

  beforeEach(() => {
    vi.clearAllMocks();
    send.mockImplementation((_id, message) => of(stored(1, message)));
  });

  /** `newest` can get more messages later, for the next time the conversation is loaded. */
  async function open(
    shown: Partial<Conversation> = {},
    newest: Message[] = [],
    {
      hasMore = false,
      ...api
    }: { hasMore?: boolean } & Partial<Record<keyof MessagesApi, unknown>> = {},
  ): Promise<HTMLElement> {
    let writing = shown.writing ?? 'Open';
    const opened = () => {
      writing = 'Open';
      return of(undefined);
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: MessagesApi,
          useValue: {
            conversation: () => of({ ...conversation, ...shown, writing }),
            messages: (id: string, beforeSeq?: number) =>
              beforeSeq === undefined
                ? of({ messages: [...newest], hasMore })
                : older(id, beforeSeq),
            markRead,
            send,
            ...api,
          },
        },
        { provide: SafetyApi, useValue: { unblock: opened } },
        { provide: MembersApi, useValue: { get: () => of({ likedByMe: false }) } },
        {
          provide: LikesApi,
          useValue: { like: () => opened().pipe(map(() => ({ mutual: true }))) },
        },
        { provide: PhotosApi, useValue: {} },
        { provide: Presence, useValue: { watch: vi.fn(), of: presence } },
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
    send.mockImplementationOnce(offline);
    const element = await open();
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
    await open();
    const outbox = TestBed.inject(Outbox);
    outbox.write(conversation, 'Hello');
    outbox.write(conversation, 'Hello');
    outbox.write({ ...conversation, id: 'c3' }, 'In another conversation');
    expect(announce.mock.calls).toEqual([['Message sent'], ['Message sent']]);
  });

  it('keeps an unsent message when the conversation is loaded again', async () => {
    send.mockImplementation(offline);
    const first = await open();
    TestBed.inject(Outbox).write(conversation, 'Hello');
    await settle();
    expect(first.textContent).toContain('Hello');
    const again = await show();
    expect(again.textContent).toContain('Hello');
    expect(again.textContent).toContain('Not sent');
  });

  it('removes a stored message from the outbox', async () => {
    send.mockImplementation(offline);
    const messages: Message[] = [];
    await open({}, messages);
    const outbox = TestBed.inject(Outbox);
    outbox.write(conversation, 'Hello');
    const [{ key }] = outbox.messages('c2');
    // The partner cannot take a message away by choosing its id.
    messages.push(stored(1, { senderId: 'm2', clientMessageId: key }));
    await show();
    expect(outbox.messages('c2')).toHaveLength(1);
    // The answer got lost, but the server has the message.
    messages.splice(0, 1, stored(2, { clientMessageId: key }));
    const again = await show();
    expect(outbox.messages('c2')).toEqual([]);
    expect(again.querySelectorAll('li')).toHaveLength(1);
    expect(again.textContent).not.toContain('Not sent');
  });

  it('deletes an unsent message without asking the server', async () => {
    const remove = vi.fn(() => of(undefined));
    send.mockImplementation(offline);
    const element = await open({}, [], { delete: remove });
    TestBed.inject(Outbox).write(conversation, 'Hello');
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

  it('marks as read what it has loaded', async () => {
    await open({}, [stored(4), stored(7)]);
    expect(markRead).toHaveBeenCalledExactlyOnceWith('c2', 7);
  });

  it('marks nothing in an empty conversation', async () => {
    await open();
    expect(markRead).not.toHaveBeenCalled();
  });

  it('puts older messages above the others, until there are no more', async () => {
    const element = await open({}, [stored(8), stored(9)], { hasMore: true });
    const button = () =>
      [...element.querySelectorAll('button')].find((one) =>
        one.textContent?.includes('Show older messages'),
      );
    const texts = () =>
      [...element.querySelectorAll('.bubble')].map((one) => one.textContent?.match(/\d+/)?.[0]);
    older.mockReturnValue(of({ messages: [stored(6), stored(7)], hasMore: false }));
    button()?.click();
    await settle();
    expect(older).toHaveBeenCalledExactlyOnceWith('c2', 8);
    expect(texts()).toEqual(['6', '7', '8', '9']);
    expect(button()).toBeUndefined();
  });

  it('says whether the partner is there, as far as that is told', async () => {
    expect((await open()).querySelector('header p')).toBeNull();
    presence.mockReturnValue({ memberId: 'm2', online: true, lastActiveAt: new Date() });
    expect((await show()).querySelector('header p')?.textContent).toContain('Online now');
    presence.mockReturnValue({ memberId: 'm2', online: null, lastActiveAt: new Date() });
    expect((await show()).querySelector('header p')?.textContent).toContain('Active just now');
    presence.mockReturnValue(undefined);
  });

  it('asks for a like when only people who like each other can write', async () => {
    const element = await open({ writing: 'NeedsMatch' });
    expect(element.textContent).toContain('You can write when you both like each other.');
    expect(element.querySelector('textarea')).toBeNull();
    element.querySelector<HTMLElement>('app-needs-match button')?.click();
    await settle();
    expect(element.querySelector('textarea')).not.toBeNull();
  });

  const old = stored(1, { senderId: 'm2', text: 'See you on Friday.' });

  it('stays readable when it is closed, without a field to write and without a reason', async () => {
    const element = await open({ writing: 'Closed' }, [old]);
    expect(element.textContent).toContain('See you on Friday.');
    expect(element.textContent).toContain('You can no longer write in this conversation.');
    expect(element.querySelector('textarea')).toBeNull();
    expect(element.textContent).not.toMatch(/online|active|block/i);
    expect(element.querySelector('h1 a')).toBeNull();
  });

  it('tells the person who blocked, and opens again after "Unblock"', async () => {
    const element = await open({ writing: 'BlockedByMe' }, [old]);
    expect(element.textContent).toContain('See you on Friday.');
    expect(element.textContent).toContain('You blocked Mark');
    expect(element.querySelector('textarea')).toBeNull();
    element.querySelector<HTMLElement>('.closed button')?.click();
    await settle();
    expect(element.textContent).not.toContain('You blocked Mark');
    expect(element.querySelector('textarea')).not.toBeNull();
  });
});
