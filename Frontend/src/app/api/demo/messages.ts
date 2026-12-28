import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { AppError } from '../../core/http/app-error';
import { Conversation, ConversationFilter, Message, MessagesApi, Thread } from '../messages-api';
import {
  blockedByMe,
  blockedMe,
  isVisible,
  me,
  people,
  person,
  Person,
  portraitOf,
  visiblePerson,
} from './people';
import { answer, answerData, scenario } from './scenario';

const minute = 60_000;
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
      order: index + 1,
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
            photoUrl: isVisible(other) ? portraitOf(other) : null,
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
    return answer(() => conversationId(visiblePerson(memberId)));
  }

  thread(id: string): Observable<Thread> {
    return answerData(() => {
      const other = partner(id);
      const { userName, knownAs, lastActiveAt: lastActive } = other;
      return {
        id,
        memberId: other.id,
        knownAs,
        photoUrl: isVisible(other) ? portraitOf(other) : null,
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
      if (scenario().failSending) throw new AppError('offline');
      const { userName } = partner(conversation);
      const thread = threads.get(userName) ?? [];
      const stored = thread.find((one) => one.id === id);
      if (stored) return stored;
      const order = (thread.at(-1)?.order ?? 0) + 1;
      const message: Message = {
        id,
        order,
        text,
        mine: true,
        sentAt: new Date(),
        state: 'sent',
      };
      threads.set(userName, [...thread, message]);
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
