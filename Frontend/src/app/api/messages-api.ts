import { Observable } from 'rxjs';
import { Conversation, ConversationFilter, Message, Thread } from './models';

export abstract class MessagesApi {
  abstract conversations(filter: ConversationFilter): Observable<Conversation[]>;
  /** The conversation with a member, which is created when there is none yet. Returns its id. */
  abstract open(memberId: string): Observable<string>;
  abstract thread(conversationId: string): Observable<Thread>;
  /** Sending a message with the same id again does not store it twice. */
  abstract send(conversationId: string, message: Pick<Message, 'id' | 'text'>): Observable<Message>;
  abstract markRead(conversationId: string): Observable<void>;
  /** Deletes the message for the signed-in user only. */
  abstract delete(conversationId: string, id: string): Observable<void>;
  abstract unreadCount(): Observable<number>;
}
