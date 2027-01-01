import { Conversation, Message, MessagePreview, Partner } from '../../api/messages-api';

export type MessageState = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

/** A message on the page: one of the server, or one that this browser is still sending. */
export interface ShownMessage {
  /** Stays the same while a message is sent and stored, so that the page keeps its element. */
  key: string;
  /** What the server gave it. Null until it is stored. */
  stored: { id: string; seq: number } | null;
  isMine: boolean;
  text: string;
  sentAt: Date;
  state: MessageState;
}

/** A picture may come without a text. */
export function textOf(kind: Message['kind'], text: string): string {
  return text || (kind === 'Picture' ? 'Picture' : '');
}

/** Everything that the partner did not send is one's own. */
export function isMine({ senderId }: Message | MessagePreview, { id }: Partner): boolean {
  return senderId !== id;
}

export function toShown(message: Message, conversation: Conversation): ShownMessage {
  const { id, seq, clientMessageId, kind, text, createdAt } = message;
  const mine = isMine(message, conversation.member);
  return {
    // The partner chose the other one, and could choose one of the user's.
    key: mine ? clientMessageId : id,
    stored: { id, seq },
    isMine: mine,
    text: textOf(kind, text),
    sentAt: createdAt,
    state: stateOf(seq, conversation),
  };
}

function stateOf(
  seq: number,
  { otherDeliveredSeq, otherReadSeq }: Pick<Conversation, 'otherDeliveredSeq' | 'otherReadSeq'>,
): MessageState {
  if (seq <= (otherReadSeq ?? 0)) return 'read';
  return seq <= (otherDeliveredSeq ?? 0) ? 'delivered' : 'sent';
}
