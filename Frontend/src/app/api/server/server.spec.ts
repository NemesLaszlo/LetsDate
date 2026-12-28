import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ServerProfileCatalogApiService } from '@services/api/server/server-profile-catalog-api.service';
import { Observable } from 'rxjs';
import { AppError } from '../../core/http/app-error';
import { errorInterceptor } from '../../core/http/error-interceptor';
import { Session } from '../../core/session';
import { noFilter } from '../../dating/member-filter/member-filter';
import type {
  ConversationDto,
  MemberCardDto,
  MemberDto,
  MessageDto,
  OwnMemberDto,
} from '../generated';
import { ServerDiscoverApi } from './discover';
import { ServerLikesApi } from './likes';
import { ServerMembersApi } from './members';
import { ServerMessagesApi } from './messages';
import { ServerModerationApi } from './moderation';
import { ServerPhotosApi } from './photos';
import { ServerProfileApi } from './profile';
import { ServerSafetyApi } from './safety';

const time = '2026-12-27T10:00:00Z';
const date = new Date(Date.UTC(2026, 11, 27, 10));
const card: MemberCardDto = {
  id: 'm2',
  knownAs: 'Mark',
  age: 34,
  city: 'Budapest',
  country: 'HU',
  mainPhotoId: 'p1',
  lastActiveAt: time,
  likedByMe: false,
};
const member: MemberDto = {
  ...card,
  gender: 'Male',
  aboutMe: '',
  facts: {},
  answers: [],
  interests: [],
  photos: [{ id: 'p1', size: 1024 }],
  createdAt: time,
  likesMe: true,
};
const own: OwnMemberDto = {
  id: 'm1',
  knownAs: 'Anna',
  birthDate: '1995-04-23',
  age: 31,
  gender: 'Female',
  city: 'Szeged',
  country: 'HU',
  mainPhotoId: null,
  aboutMe: '',
  facts: { work: 'Gardener' },
  revision: 4,
  answers: [{ questionId: 'q1', question: 'A dish I cook well', answer: 'Soup' }],
  interests: [{ id: 'i1', name: 'Chess' }],
  photos: [
    { id: 'p2', state: 'Rejected', position: 1, size: 1, createdAt: time, rejectReason: 'Blurred' },
  ],
  state: 'Active',
  suspendedReason: null,
  createdAt: time,
  lastActiveAt: time,
};
const conversation: ConversationDto = {
  id: 'c2',
  member: { id: 'm2', knownAs: 'Mark', mainPhotoId: 'p1' },
  writing: 'NeedsMatch',
  lastSeq: 7,
  lastMessage: { seq: 7, senderId: 'm2', kind: 'Text', preview: 'Hello', createdAt: time },
  unread: 1,
  myReadSeq: 6,
  otherDeliveredSeq: 5,
  otherReadSeq: null,
  otherReadAt: null,
};
const message: MessageDto = {
  id: 's7',
  conversationId: 'c2',
  seq: 7,
  senderId: 'm2',
  clientMessageId: 'b7',
  kind: 'Text',
  text: 'Hello',
  picture: null,
  createdAt: time,
};

describe('the classes that ask the server', () => {
  let requests: HttpTestingController;

  function create<T>(type: Type<T>): T {
    TestBed.configureTestingModule({
      providers: [
        type,
        { provide: Session, useValue: { ended: vi.fn() } },
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    requests = TestBed.inject(HttpTestingController);
    return TestBed.inject(type);
  }

  /** Answers the one request that `call` makes, and returns it with what the page gets. */
  function exchange<T>(call: Observable<T>, answer: object | null) {
    const received = vi.fn<(value: T) => void>();
    call.subscribe(received);
    const sent = requests.expectOne(() => true);
    sent.flush(answer);
    expect(received).toHaveBeenCalledOnce();
    const { pathname, search } = new URL(sent.request.urlWithParams, 'https://dates.example');
    return {
      line: `${sent.request.method} ${pathname}${search}`,
      body: sent.request.body as unknown,
      value: received.mock.calls[0][0],
    };
  }
  const page = <T>(...items: T[]) => ({ offset: 0, count: 12, totalItemCount: 30, items });

  afterEach(() => requests.verify());

  it('asks for a page by the members before it, and leaves out what nobody chose', () => {
    const api = create(ServerMembersApi);
    const query = { ...noFilter, orderBy: 'LastActive', page: 3 } as const;
    const { line, value } = exchange(api.search(query), { ...page(card), offset: 24 });
    expect(line).toBe('GET /api/members?orderBy=LastActive&offset=24&count=12');
    expect(value).toMatchObject({ page: 3, pageSize: 12, total: 30 });
    expect(value.items[0]).toEqual({ ...card, lastActiveAt: date });
  });

  it.each([
    ['Male', 'gender=Male&'],
    ['all', 'gender=Female&gender=Male&'],
  ] as const)('sends the filter "%s"', (gender, text) => {
    const filter = { ...noFilter, gender, minAge: 25, maxAge: 40 };
    const { line } = exchange(create(ServerDiscoverApi).next(filter, 5), []);
    expect(line).toBe(`GET /api/discover?${text}minAge=25&maxAge=40&count=5`);
  });

  it('sends country, answer and interests of the filter', () => {
    const filter = {
      ...noFilter,
      country: 'Any',
      lookingFor: 'LongTerm',
      interests: ['i1', 'i2'],
    } as const;
    const { line } = exchange(create(ServerDiscoverApi).next(filter, 5), []);
    expect(line).toBe(
      'GET /api/discover?country=Any&lookingFor=LongTerm&interests=i1&interests=i2&count=5',
    );
  });

  it('asks what a profile can have', () => {
    const catalog = { questions: [], interests: [{ id: 'i1', name: 'Chess' }], parts: [] };
    const { line, value } = exchange(create(ServerProfileCatalogApiService).get(), catalog);
    expect(line).toBe('GET /api/profile-catalog');
    expect(value.interests).toEqual([{ id: 'i1', name: 'Chess' }]);
  });

  it('turns the times of a member into dates', () => {
    const { line, value } = exchange(create(ServerMembersApi).get('m2'), member);
    expect(line).toBe('GET /api/members/m2');
    expect([value.lastActiveAt, value.createdAt]).toEqual([date, date]);
  });

  it('likes and passes', () => {
    const likes = create(ServerLikesApi);
    expect(exchange(likes.list('LikedBy', 1), page()).line).toBe(
      'GET /api/likes?list=LikedBy&offset=0&count=12',
    );
    const like = exchange(likes.like('m2'), { mutual: true });
    expect([like.line, like.body, like.value]).toEqual([
      'POST /api/likes',
      { memberId: 'm2' },
      { mutual: true },
    ]);
    expect(exchange(likes.unlike('m2'), null).line).toBe('POST /api/likes/remove');
    TestBed.resetTestingModule();
    const discover = create(ServerDiscoverApi);
    expect(exchange(discover.pass('m2'), null).line).toBe('POST /api/discover/passes');
    expect(exchange(discover.undoPass('m2'), null).line).toBe('POST /api/discover/passes/undo');
  });

  it('sends the whole profile and gets it back', () => {
    const { knownAs, city, country, aboutMe, facts, revision } = own;
    const details = { knownAs, city, country, aboutMe, facts, revision };
    const { line, body, value } = exchange(create(ServerProfileApi).save(details), own);
    expect(line).toBe('PUT /api/members/me');
    expect(body).toEqual(details);
    expect(value).toMatchObject({
      answers: own.answers,
      interests: own.interests,
      createdAt: date,
    });
    expect(value.photos[0].rejectReason).toBe('Blurred');
  });

  it('sends the order of all photos', () => {
    const { line, body, value } = exchange(create(ServerProfileApi).orderPhotos(['p2', 'p1']), []);
    expect([line, body, value]).toEqual([
      'PUT /api/photos/order',
      { photoIds: ['p2', 'p1'] },
      undefined,
    ]);
  });

  it('has the addresses of the photos', () => {
    expect(create(ServerPhotosApi).url('p1', 'Card')).toBe('/api/photos/p1/Card');
    TestBed.resetTestingModule();
    expect(create(ServerModerationApi).photoUrl('p1', 'Card')).toBe(
      '/api/moderation/photos/p1/Card',
    );
  });

  it('keeps what a conversation tells about both sides', () => {
    const api = create(ServerMessagesApi);
    const { line, value } = exchange(api.conversations('Unread', 2), {
      ...page(conversation, { ...conversation, lastMessage: null }),
      offset: 20,
    });
    expect(line).toBe('GET /api/conversations?filter=Unread&offset=20&count=20');
    expect(value).toMatchObject({ page: 2, pageSize: 20, total: 30 });
    expect(value.items[0]).toMatchObject({
      writing: 'NeedsMatch',
      lastMessage: { preview: 'Hello', createdAt: date },
      otherDeliveredSeq: 5,
      otherReadSeq: null,
    });
    expect(value.items[1].lastMessage).toBeNull();
  });

  it('loads messages, sends them and marks them as read', () => {
    const api = create(ServerMessagesApi);
    const part = { messages: [message], upToSeq: null, hasMore: true };
    const newest = exchange(api.messages('c2'), part);
    expect(newest.line).toBe('GET /api/conversations/c2/messages');
    expect(newest.value).toMatchObject({ hasMore: true, messages: [{ seq: 7, createdAt: date }] });
    expect(exchange(api.messages('c2', 7), part).line).toBe(
      'GET /api/conversations/c2/messages?beforeSeq=7',
    );
    const text = { clientMessageId: 'b7', text: 'Hello' };
    const sent = exchange(api.send('c2', text), { message, duplicate: true });
    expect([sent.line, sent.body]).toEqual(['POST /api/conversations/c2/messages', text]);
    expect(sent.value).toMatchObject({ id: 's7', createdAt: date });
    const read = exchange(api.markRead('c2', 7), { readSeq: 7, unread: 0, totalUnread: 0 });
    expect([read.line, read.body]).toEqual(['PUT /api/conversations/c2/read', { upToSeq: 7 }]);
    const sync = { memberId: 'm1', totalUnread: 3, conversations: [], open: null };
    expect(exchange(api.unreadCount(), sync).value).toBe(3);
  });

  it('reports and blocks', () => {
    const api = create(ServerSafetyApi);
    const report = { kind: 'Photo', photoId: 'p1', reason: 'Spam', text: '' } as const;
    const { line, body, value } = exchange(api.report(report), { id: 'r1' });
    expect([line, body, value]).toEqual(['POST /api/reports', report, undefined]);
    expect(exchange(api.unblock('m2'), null).line).toBe('POST /api/blocks/remove');
  });

  it('approves a photo, and rejects one with the reason', () => {
    const api = create(ServerModerationApi);
    expect(exchange(api.waitingPhotos(), page()).line).toBe(
      'GET /api/moderation/photos?state=Pending&offset=0&count=24',
    );
    expect(exchange(api.approvePhoto('p1'), null).line).toBe(
      'POST /api/moderation/photos/p1/approve',
    );
    const { line, body } = exchange(api.rejectPhoto('p1', 'Blurred'), null);
    expect([line, body]).toEqual(['POST /api/moderation/photos/p1/reject', { reason: 'Blurred' }]);
  });

  it('gives the page the error of the server', () => {
    const failed = vi.fn<(error: AppError) => void>();
    create(ServerMessagesApi)
      .send('c2', { clientMessageId: 'b1', text: 'Hello' })
      .subscribe({ error: failed });
    requests
      .expectOne('/api/conversations/c2/messages')
      .flush(
        { requestId: '1', error: 'ConversationClosed' },
        { status: 409, statusText: 'Conflict' },
      );
    expect(failed.mock.calls[0][0]).toMatchObject({ kind: 'conflict', code: 'ConversationClosed' });
  });

  it('cancels a request when the page asks for something else', () => {
    const waiting = create(ServerMembersApi).get('m2').subscribe();
    const sent = requests.expectOne('/api/members/m2');
    waiting.unsubscribe();
    expect(sent.cancelled).toBe(true);
  });
});
