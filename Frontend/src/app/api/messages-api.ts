import { Observable } from 'rxjs';

export type ConversationFilter = 'inbox' | 'unread' | 'outbox';

export interface Conversation {
  id: string;
  knownAs: string;
  /** Null also when the conversation is closed. */
  photoUrl: string | null;
  online: boolean;
  lastText: string;
  lastAt: Date;
  lastIsMine: boolean;
  unread: number;
}

export type MessageState = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

export interface Message {
  /** Given by the browser and never changed, so that sending again does not store a message twice. */
  id: string;
  /** The place in the conversation, given by the server. Null until the message is stored. */
  order: number | null;
  mine: boolean;
  text: string;
  sentAt: Date;
  state: MessageState;
}

/**
 * Whether the signed-in user can write in a conversation. `closed` stands for every reason that is not their own block: the
 * other one blocked them, is suspended or has no active account. Which one it is must not be told.
 */
export type Writing = 'open' | 'blocked-by-me' | 'closed';

/** An open conversation. */
export interface Thread {
  id: string;
  memberId: string;
  knownAs: string;
  photoUrl: string | null;
  online: boolean;
  lastActive: Date;
  writing: Writing;
  /** Oldest first. */
  messages: Message[];
}

export abstract class MessagesApi {
  abstract conversations(filter: ConversationFilter): Observable<Conversation[]>;
  /** The conversation with a member, which is created when there is none yet. Returns its id. */
  abstract open(memberId: string): Observable<string>;
  abstract thread(conversationId: string): Observable<Thread>;
  /** Returns the message as it is stored. Sending one with the same id again does not store it twice. */
  abstract send(conversationId: string, message: Pick<Message, 'id' | 'text'>): Observable<Message>;
  abstract markRead(conversationId: string): Observable<void>;
  /** Deletes the message for the signed-in user only. */
  abstract delete(conversationId: string, id: string): Observable<void>;
  abstract unreadCount(): Observable<number>;
}
