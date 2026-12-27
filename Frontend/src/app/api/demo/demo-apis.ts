import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { AppError } from '../../core/http/app-error';
import { AccountApi } from '../account-api';
import { AdminApi } from '../admin-api';
import { MembersApi } from '../members-api';
import { MessagesApi } from '../messages-api';
import {
  Conversation,
  ConversationFilter,
  Credentials,
  LikeList,
  Member,
  MemberQuery,
  MemberSummary,
  Message,
  Page,
  PhotoToReview,
  ProfileTexts,
  Registration,
  Role,
  SignedInUser,
  SignInOptions,
  Thread,
  UserAccount,
  UserQuery,
} from '../models';
import { ProfileApi } from '../profile-api';
import { blockedByMe, blockedMe, isVisible, me, others, people, person, Person } from './people';
import { answer, answerData, changeScenario, scenario } from './scenario';

// Stand-ins for the server, in the memory of the page. They disappear when the generated client is there (see api/providers.ts).

const minute = 60_000;

function pageOf<T>(all: T[], page: number, pageSize: number): Page<T> {
  const items = scenario().empty ? [] : all;
  return {
    items: items.slice((page - 1) * pageSize, page * pageSize),
    page,
    pageSize,
    total: items.length,
  };
}

function signedIn(userName: string): SignedInUser {
  const { id, knownAs, photoUrl, roles } = person(userName) ?? me;
  const email = `${userName}@example.com`;
  return { id, userName, email, knownAs, photoUrl, roles, profileComplete: !scenario().incomplete };
}

@Injectable()
export class DemoAccountApi extends AccountApi {
  options(): Observable<SignInOptions> {
    return answerData(() => ({
      methods: ['local', 'microsoft', 'google'],
      registrationOpen: true,
      setupNeeded: false,
      ...scenario().options,
    }));
  }

  me(): Observable<SignedInUser | null> {
    return answer(() => {
      const { user } = scenario();
      return user ? signedIn(user) : null;
    });
  }

  signIn({ password }: Credentials): Observable<SignedInUser> {
    if (password === 'wrong') {
      return throwError(() => new AppError('invalid', 'The user name or the password is wrong.'));
    }
    return this.enter({});
  }

  signInWith(): Observable<SignedInUser> {
    return this.enter({ incomplete: true });
  }

  register({ userName }: Registration): Observable<SignedInUser> {
    if (person(userName.toLowerCase())) {
      return throwError(
        () => new AppError('invalid', null, { fields: { userName: 'This user name is taken.' } }),
      );
    }
    return this.enter({});
  }

  setUp(): Observable<SignedInUser> {
    return this.enter({ options: { setupNeeded: false } });
  }

  completeProfile(): Observable<SignedInUser> {
    return this.enter({ incomplete: false });
  }

  signOut(): Observable<void> {
    return answer(() => changeScenario({ user: undefined, incomplete: false }));
  }

  deleteAccount(password: string): Observable<void> {
    if (password === 'wrong') {
      return throwError(
        () => new AppError('invalid', null, { fields: { password: 'This password is wrong.' } }),
      );
    }
    return this.signOut();
  }

  private enter(change: Parameters<typeof changeScenario>[0]): Observable<SignedInUser> {
    return answer(() => {
      changeScenario({ user: me.userName, ...change });
      return signedIn(me.userName);
    });
  }
}

@Injectable()
export class DemoMembersApi extends MembersApi {
  search({ gender, minAge, maxAge, orderBy, page }: MemberQuery): Observable<Page<MemberSummary>> {
    return answerData(() => {
      const found = others
        .filter(isVisible)
        .filter((one) => gender === 'all' || one.gender === gender)
        .filter((one) => one.age >= minAge && one.age <= maxAge)
        .sort((a, b) => b[orderBy].getTime() - a[orderBy].getTime());
      return pageOf(found, page, 12);
    });
  }

  get(id: string): Observable<Member> {
    return answerData(() => visible(id));
  }

  likes(list: LikeList, page: number): Observable<Page<MemberSummary>> {
    return answerData(() =>
      pageOf(
        others
          .filter(isVisible)
          .filter((one, index) => (list === 'liked' ? one.liked : index % 4 === 1)),
        page,
        12,
      ),
    );
  }

  setLiked(id: string, liked: boolean): Observable<void> {
    return answer(() => {
      visible(id).liked = liked;
    });
  }

  unblock(id: string): Observable<void> {
    return answer(() => {
      blockedByMe.delete(existing(id).userName);
    });
  }
}

@Injectable()
export class DemoProfileApi extends ProfileApi {
  get(): Observable<Member> {
    return answerData(() => ({ ...me, photos: scenario().empty ? [] : [...me.photos] }));
  }

  save(texts: ProfileTexts): Observable<void> {
    return answer(() => {
      Object.assign(me, texts);
    });
  }

  setMainPhoto(id: string): Observable<void> {
    return answer(() => {
      me.photos = me.photos.map((photo) => ({ ...photo, isMain: photo.id === id }));
      me.photoUrl = me.photos.find((photo) => photo.isMain)?.url ?? null;
    });
  }

  deletePhoto(id: string): Observable<void> {
    return answer(() => {
      me.photos = me.photos.filter((photo) => photo.id !== id);
    });
  }
}

type Line = [mine: boolean, text: string, minutesAgo: number];

const threads = new Map<string, Message[]>(
  (
    [
      [
        'mark',
        [
          [
            false,
            'Hi Anna, I saw that you draw on your bike tours. Do you stop every ten minutes?',
            1500,
          ],
          [true, 'More like every five, to be honest. My friends stopped waiting for me.', 1492],
          [false, 'Sounds fair. Where did you go last?', 1490],
          [
            true,
            'Along the Tisza, up to the old ferry. The light in the evening is worth the mosquitoes.',
            1470,
          ],
          [false, 'I know the ferry! We used to camp near it when I was a child.', 42],
          [false, 'Are you there again this weekend? I could bring coffee.', 3],
        ],
      ],
      [
        'nora',
        [
          [true, 'Is the documentary about the lighthouse keepers any good?', 400],
          [false, 'Very slow and very good. I will send you the title later.', 380],
        ],
      ],
      [
        'samuel',
        [
          [false, 'Thanks for the tip with the bakery.', 2100],
          [true, 'You are welcome. Try the one with walnuts next time.', 2080],
        ],
      ],
      [
        'peter',
        [
          [false, 'Do you still have the map of the trails?', 6100],
          [true, 'Yes, I can bring it on Friday.', 6090],
        ],
      ],
      [
        'thomas',
        [
          [false, 'You did not answer me yesterday.', 9100],
          [false, 'Or the day before.', 9000],
        ],
      ],
      ['klara', [[false, 'Hello! We both seem to like Ljubljana.', 4200]]],
    ] as [string, Line[]][]
  ).map(([userName, lines]) => [
    userName,
    lines.map(([mine, text, ago], index) => ({
      id: `${userName}-${index}`,
      mine,
      text,
      sentAt: new Date(Date.now() - ago * minute),
      // A closed conversation does not say what the other one has read.
      state: { samuel: 'delivered' as const, peter: 'sent' as const }[userName] ?? 'read',
    })),
  ]),
);
const unread = new Map([
  ['mark', 2],
  ['klara', 1],
]);

// The id of a conversation is that of the member with another letter, which is enough for a demo.
const conversationId = ({ id }: Person) => id.replace('m', 'c');

function partner(id: string): Person {
  const found = people.find((one) => conversationId(one) === id);
  if (!found) throw new AppError('notFound', 'There is no such conversation.');
  return found;
}

@Injectable()
export class DemoMessagesApi extends MessagesApi {
  conversations(filter: ConversationFilter): Observable<Conversation[]> {
    return answerData(() => {
      if (scenario().empty) return [];
      return [...threads]
        .filter(([, messages]) => messages.length > 0)
        .map(([userName, messages]) => {
          const other = person(userName) ?? me;
          const last = messages[messages.length - 1];
          return {
            id: conversationId(other),
            knownAs: other.knownAs,
            photoUrl: isVisible(other) ? other.photoUrl : null,
            online: isVisible(other) && other.online,
            lastText: last.text,
            lastAt: last.sentAt,
            lastIsMine: last.mine,
            unread: unread.get(userName) ?? 0,
          };
        })
        .filter((one) => filter !== 'unread' || one.unread > 0)
        .filter((one) => filter !== 'outbox' || one.lastIsMine)
        .sort((a, b) => b.lastAt.getTime() - a.lastAt.getTime());
    });
  }

  open(memberId: string): Observable<string> {
    return answer(() => conversationId(visible(memberId)));
  }

  thread(id: string): Observable<Thread> {
    return answerData(() => {
      const other = partner(id);
      const { userName, knownAs, lastActive } = other;
      return {
        id,
        memberId: other.id,
        knownAs,
        photoUrl: isVisible(other) ? other.photoUrl : null,
        online: isVisible(other) && other.online,
        lastActive,
        writing: blockedByMe.has(userName)
          ? 'blocked-by-me'
          : blockedMe.has(userName)
            ? 'closed'
            : 'open',
        messages: scenario().empty ? [] : [...(threads.get(userName) ?? [])],
      };
    });
  }

  send(conversation: string, { id, text }: Pick<Message, 'id' | 'text'>): Observable<Message> {
    return answer(() => {
      const { userName } = partner(conversation);
      const message: Message = { id, text, mine: true, sentAt: new Date(), state: 'sent' };
      const thread = threads.get(userName) ?? [];
      if (!thread.some((one) => one.id === id)) threads.set(userName, [...thread, message]);
      return message;
    });
  }

  markRead(id: string): Observable<void> {
    return answer(() => {
      unread.delete(partner(id).userName);
    });
  }

  delete(conversation: string, id: string): Observable<void> {
    return answer(() => {
      const { userName } = partner(conversation);
      threads.set(
        userName,
        (threads.get(userName) ?? []).filter((message) => message.id !== id),
      );
    });
  }

  unreadCount(): Observable<number> {
    return answer(() =>
      scenario().empty ? 0 : [...unread.values()].reduce((sum, count) => sum + count, 0),
    );
  }
}

@Injectable()
export class DemoAdminApi extends AdminApi {
  private waiting: PhotoToReview[] = others
    .filter(isVisible)
    .filter((one) => one.photos.length > 1)
    .slice(0, 5)
    .map(({ id, knownAs, photos }) => ({ ...photos[1], memberId: id, knownAs }));

  users({ search, page }: UserQuery): Observable<Page<UserAccount>> {
    return answerData(() => {
      const text = search.trim().toLowerCase();
      const found = people.filter(
        (one) => one.userName.includes(text) || one.knownAs.toLowerCase().includes(text),
      );
      return pageOf<UserAccount>(found, page, 10);
    });
  }

  setRoles(userId: string, roles: Role[]): Observable<void> {
    return answer(() => {
      existing(userId).roles = roles;
    });
  }

  photosToReview(): Observable<PhotoToReview[]> {
    return answerData(() => (scenario().empty ? [] : [...this.waiting]));
  }

  reviewPhoto(id: string): Observable<void> {
    return answer(() => {
      this.waiting = this.waiting.filter((photo) => photo.id !== id);
    });
  }
}

function existing(id: string): Person {
  const found = people.find((one) => one.id === id);
  if (!found)
    throw new AppError('notFound', 'This member does not exist, or is not here any more.');
  return found;
}

/** Somebody who blocked the user, or was blocked, looks as if they did not exist. */
function visible(id: string): Person {
  const found = existing(id);
  return isVisible(found) ? found : existing('');
}
