import type {
  ClosingDto,
  ConnectedDto,
  ConversationChangedDto,
  DeliveredDto,
  DeliveredMarkDto,
  HubAnswerDto,
  HubMarkDto,
  HubQueryMessageDto,
  HubSendMessageDto,
  MatchedDto,
  MemberTypingDto,
  MessageAckDto,
  MessageDto,
  MessageRemovedDto,
  MessagesPageDto,
  PhotoReviewedDto,
  PresenceDto,
  PresenceListDto,
  QuerySyncDto,
  ReadDto,
  ReadMarkDto,
  SyncDto,
  TypingDto,
  WatchPresenceDto,
} from './generated';

/*
 * What goes over the connection of the chat. The generated client has the types of the contents, but not the names of the
 * methods and messages, because the description of the API cannot hold them. They are written here by hand, once.
 */

export const chatHubPath = '/hubs/chat';

/** With `ok: false` there is an `error`, and after a limit the seconds to wait. */
export type HubAnswer<T = undefined> = HubAnswerDto & { data?: T | null };

/** What the page can call, as in `Backend/Services.Chat/Hubs/ChatHub.cs`. */
export interface ChatHubMethods {
  SendMessage(message: HubSendMessageDto): HubAnswer<MessageAckDto>;
  GetMessages(query: HubQueryMessageDto): HubAnswer<MessagesPageDto>;
  Sync(query: QuerySyncDto): HubAnswer<SyncDto>;
  MarkDelivered(mark: HubMarkDto): HubAnswer<DeliveredMarkDto>;
  MarkRead(mark: HubMarkDto): HubAnswer<ReadMarkDto>;
  Typing(typing: TypingDto): HubAnswer;
  /** Takes the place of the members that this connection watched before. */
  WatchPresence(watch: WatchPresenceDto): HubAnswer<PresenceListDto>;
}

/** What the server sends, as in `Backend/Services.Chat/Hubs/IChatClient.cs`. Each message can get lost; `Sync` finds it. */
export interface ChatHubMessages {
  Connected: ConnectedDto;
  Message: MessageDto;
  Delivered: DeliveredDto;
  Read: ReadDto;
  Typing: MemberTypingDto;
  MessageRemoved: MessageRemovedDto;
  /** The page reads the conversation again. */
  ConversationChanged: ConversationChangedDto;
  Presence: PresenceDto;
  Matched: MatchedDto;
  PhotoReviewed: PhotoReviewedDto;
  /** The connection ends for good. The page must not connect again. */
  Closing: ClosingDto;
}
