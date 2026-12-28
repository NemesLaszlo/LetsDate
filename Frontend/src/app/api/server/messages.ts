import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import type { ConversationDto, MessageDto } from '../generated';
import {
  chatSyncRequest,
  conversationsGetRequest,
  conversationsListRequest,
  conversationsOpenRequest,
  messagesDeleteRequest,
  messagesListRequest,
  messagesMarkReadRequest,
  messagesSendRequest,
} from '../generated/@angular/common.gen';
import {
  Conversation,
  ConversationFilter,
  Message,
  MessagesApi,
  MessagesPart,
} from '../messages-api';
import { Page } from '../page';
import { part, toPage } from './convert';
import { Server } from './server';

const conversationsPerPage = 20;

function withDate<T extends { createdAt: string }>(dto: T) {
  return { ...dto, createdAt: new Date(dto.createdAt) };
}

function toConversation(dto: ConversationDto): Conversation {
  return { ...dto, lastMessage: dto.lastMessage && withDate(dto.lastMessage) };
}

function toMessage(dto: MessageDto): Message {
  return withDate(dto);
}

@Injectable()
export class ServerMessagesApi extends MessagesApi {
  private readonly server = inject(Server);

  conversations(filter: ConversationFilter, page: number): Observable<Page<Conversation>> {
    const query = { filter, ...part(page, conversationsPerPage) };
    return this.server
      .send(conversationsListRequest({ query }))
      .pipe(map((answer) => toPage(answer, conversationsPerPage, toConversation)));
  }

  conversation(id: string): Observable<Conversation> {
    return this.server.send(conversationsGetRequest({ path: { id } })).pipe(map(toConversation));
  }

  open(memberId: string): Observable<Conversation> {
    return this.server
      .send(conversationsOpenRequest({ body: { memberId } }))
      .pipe(map(toConversation));
  }

  messages(id: string, beforeSeq?: number): Observable<MessagesPart> {
    return this.server
      .send(messagesListRequest({ path: { id }, query: { beforeSeq } }))
      .pipe(map(({ messages, hasMore }) => ({ messages: messages.map(toMessage), hasMore })));
  }

  send(
    id: string,
    { clientMessageId, text }: Pick<Message, 'clientMessageId' | 'text'>,
  ): Observable<Message> {
    return this.server
      .send(messagesSendRequest({ path: { id }, body: { clientMessageId, text } }))
      .pipe(map(({ message }) => toMessage(message)));
  }

  markRead(id: string, upToSeq: number): Observable<void> {
    return this.server.done(messagesMarkReadRequest({ path: { id }, body: { upToSeq } }));
  }

  delete(id: string, messageId: string): Observable<void> {
    return this.server.done(messagesDeleteRequest({ path: { id, messageId } }));
  }

  unreadCount(): Observable<number> {
    return this.server.send(chatSyncRequest()).pipe(map(({ totalUnread }) => totalUnread));
  }
}
