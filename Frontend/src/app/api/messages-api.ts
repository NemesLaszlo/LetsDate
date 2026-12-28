import { Observable } from 'rxjs';
import type { ConversationFilter, ConversationWriting, MessageKind } from './generated';
import { Page } from './page';

export type { ConversationFilter };

/** The other one of the two. */
export interface Partner {
  id: string;
  knownAs: string;
  /** Null also when the conversation is closed. */
  mainPhotoId: string | null;
}

export interface MessagePreview {
  senderId: string;
  kind: MessageKind;
  /** The beginning of the text. Empty for a picture without one. */
  preview: string;
  createdAt: Date;
}

export interface Conversation {
  id: string;
  member: Partner;
  /**
   * Whether the signed-in user can write. `NeedsMatch`: only when the two like each other. `Closed` stands for every reason
   * that is not their own block: the other one blocked them, is suspended or has no active account. Which one it is must not
   * be told.
   */
  writing: ConversationWriting;
  /** The newest one that the signed-in user has not deleted. */
  lastMessage: MessagePreview | null;
  /** How many messages the signed-in user has not read. */
  unread: number;
  /** Up to which message the other one has them, and has read them. Null when that is not told. */
  otherDeliveredSeq: number | null;
  otherReadSeq: number | null;
}

/** A message as the server has it. */
export interface Message {
  id: string;
  /** Its place in the conversation, from 1; no clock counts. A deleted message leaves a gap. */
  seq: number;
  senderId: string;
  /** What the browser of the sender chose, so that sending again does not store the message twice. */
  clientMessageId: string;
  kind: MessageKind;
  text: string;
  createdAt: Date;
}

export interface MessagesPart {
  /** Oldest first. */
  messages: Message[];
  /** There are older ones. */
  hasMore: boolean;
}

export abstract class MessagesApi {
  /**
   * The newest first. `Inbox`: the other one has written. `Unread`: with messages that the signed-in user has not read.
   * `Outbox`: the signed-in user has written.
   */
  abstract conversations(filter: ConversationFilter, page: number): Observable<Page<Conversation>>;
  abstract conversation(id: string): Observable<Conversation>;
  /** The conversation with a member, which is created when there is none yet. */
  abstract open(memberId: string): Observable<Conversation>;
  /** The newest messages, or those before the message with the number `beforeSeq`. */
  abstract messages(conversationId: string, beforeSeq?: number): Observable<MessagesPart>;
  /** Returns the message as it is stored. Sending it again with the same `clientMessageId` does not store it twice. */
  abstract send(
    conversationId: string,
    message: Pick<Message, 'clientMessageId' | 'text'>,
  ): Observable<Message>;
  abstract markRead(conversationId: string, upToSeq: number): Observable<void>;
  /** Deletes the message for the signed-in user only. */
  abstract delete(conversationId: string, messageId: string): Observable<void>;
  /** The unread messages of all conversations. */
  abstract unreadCount(): Observable<number>;
}
