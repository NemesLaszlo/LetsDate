import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { AppError } from '../../core/http/app-error';
import { newId } from '../../core/new-id';
import {
  Conversation,
  ConversationFilter,
  Message,
  MessagesApi,
  MessagesPart,
} from '../messages-api';
import { Page } from '../page';
import { blockedByMe, blockedMe, isVisible, me, people, Person, visiblePerson } from './people';
import { answer, answerData, pageOf, scenario } from './scenario';

const minute = 60_000;
const messagesAtOnce = 50;

type Line = [mine: boolean, text: string, minutesAgo: number];

interface Chat {
  messages: Message[];
  unread: number;
  /** Up to which message the other one has them, and has read them. */
  delivered: number;
  read: number;
}

/** So many messages that they do not come at once. */
const smallTalk: Line[] = Array.from({ length: 70 }, (_, index) => {
  const day = 70 - index;
  return [
    index % 2 === 0,
    `${index % 2 === 0 ? 'Good morning' : 'Morning'}, day ${index + 1}!`,
    day * 1440 + 3000,
  ];
});

const lines: Record<string, Line[]> = {
  mark: [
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
  nora: [
    [true, 'Is the documentary about the lighthouse keepers any good?', 400],
    [false, 'Very slow and very good. I will send you the title later.', 380],
  ],
  samuel: [
    ...smallTalk,
    [false, 'Thanks for the tip with the bakery.', 2100],
    [true, 'You are welcome. Try the one with walnuts next time.', 2080],
  ],
  peter: [
    [false, 'Do you still have the map of the trails?', 6100],
    [true, 'Yes, I can bring it on Friday.', 6090],
  ],
  thomas: [
    [false, 'You did not answer me yesterday.', 9100],
    [false, 'Or the day before.', 9000],
  ],
  klara: [[false, 'Hello! We both seem to like Ljubljana.', 4200]],
};

/** By the id of the other member. */
const chats = new Map(
  Object.entries(lines).map(([userName, all]): [string, Chat] => {
    const other = people.find((one) => one.userName === userName) ?? me;
    const messages = all.map(([mine, text, ago], index): Message => ({
      id: `${userName}-${index}`,
      seq: index + 1,
      senderId: mine ? me.id : other.id,
      clientMessageId: `${userName}-${index}`,
      kind: 'Text',
      text,
      createdAt: new Date(Date.now() - ago * minute),
    }));
    const last = messages.length;
    const unread = { mark: 2, klara: 1 }[userName] ?? 0;
    // Samuel has the last message, but has not read it yet.
    return [
      other.id,
      { messages, unread, delivered: last, read: userName === 'samuel' ? last - 1 : last },
    ];
  }),
);

function chatWith({ id }: Person): Chat {
  const chat = chats.get(id) ?? { messages: [], unread: 0, delivered: 0, read: 0 };
  chats.set(id, chat);
  return chat;
}

// The id of a conversation is that of the member with another letter, which is enough for a demo.
const conversationId = ({ id }: Person) => id.replace('m', 'c');

function partner(id: string): Person {
  const found = people.find((one) => conversationId(one) === id);
  if (!found) throw new AppError('notFound', 'There is no such conversation.');
  return found;
}

function writing({ userName, likedByMe, likesMe }: Person): Conversation['writing'] {
  if (blockedByMe.has(userName)) return 'BlockedByMe';
  if (blockedMe.has(userName)) return 'Closed';
  return scenario().matchToWrite && !(likedByMe && likesMe) ? 'NeedsMatch' : 'Open';
}

function conversation(other: Person): Conversation {
  const { messages, unread, delivered, read } = chatWith(other);
  const last = scenario().empty ? undefined : messages.at(-1);
  const isOpen = isVisible(other);
  return {
    id: conversationId(other),
    member: {
      id: other.id,
      knownAs: other.knownAs,
      mainPhotoId: isOpen ? other.mainPhotoId : null,
    },
    writing: writing(other),
    lastMessage: last
      ? {
          senderId: last.senderId,
          kind: last.kind,
          preview: last.text.slice(0, 120),
          createdAt: last.createdAt,
        }
      : null,
    unread,
    otherDeliveredSeq: isOpen ? delivered : null,
    otherReadSeq: isOpen ? read : null,
  };
}

@Injectable()
export class DemoMessagesApi extends MessagesApi {
  conversations(filter: ConversationFilter, page: number): Observable<Page<Conversation>> {
    return answerData(() => {
      const found = people
        .filter((one) => one !== me)
        .filter((one) => {
          const { messages, unread } = chatWith(one);
          if (filter === 'Unread') return unread > 0;
          return messages.some(({ senderId }) => (senderId === me.id) === (filter === 'Outbox'));
        })
        .map(conversation);
      const time = ({ lastMessage }: Conversation) => lastMessage?.createdAt.getTime() ?? 0;
      return pageOf(
        found.sort((a, b) => time(b) - time(a)),
        page,
        20,
      );
    });
  }

  conversation(id: string): Observable<Conversation> {
    return answerData(() => conversation(partner(id)));
  }

  open(memberId: string): Observable<Conversation> {
    return answer(() => conversation(visiblePerson(memberId)));
  }

  messages(id: string, beforeSeq = Infinity): Observable<MessagesPart> {
    return answerData(() => {
      const older = chatWith(partner(id)).messages.filter(({ seq }) => seq < beforeSeq);
      const messages = scenario().empty ? [] : older.slice(-messagesAtOnce);
      return { messages, hasMore: messages.length > 0 && messages.length < older.length };
    });
  }

  send(
    id: string,
    { clientMessageId, text }: Pick<Message, 'clientMessageId' | 'text'>,
  ): Observable<Message> {
    return answer(() => {
      if (scenario().failSending) throw new AppError('offline');
      const chat = chatWith(partner(id));
      const stored = chat.messages.find((one) => one.clientMessageId === clientMessageId);
      if (stored) return stored;
      const message: Message = {
        id: newId(),
        seq: (chat.messages.at(-1)?.seq ?? 0) + 1,
        senderId: me.id,
        clientMessageId,
        kind: 'Text',
        text,
        createdAt: new Date(),
      };
      chat.messages = [...chat.messages, message];
      return message;
    });
  }

  markRead(id: string, upToSeq: number): Observable<void> {
    return answer(() => {
      const chat = chatWith(partner(id));
      const isUnread = ({ seq, senderId }: Message) => seq > upToSeq && senderId !== me.id;
      chat.unread = Math.min(chat.unread, chat.messages.filter(isUnread).length);
    });
  }

  delete(id: string, messageId: string): Observable<void> {
    return answer(() => {
      const chat = chatWith(partner(id));
      chat.messages = chat.messages.filter((message) => message.id !== messageId);
    });
  }

  unreadCount(): Observable<number> {
    return answer(() =>
      scenario().empty ? 0 : [...chats.values()].reduce((sum, { unread }) => sum + unread, 0),
    );
  }
}
