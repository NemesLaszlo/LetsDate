import { Conversation, Message } from '../../api/messages-api';
import { toShown } from './shown-message';

const conversation: Conversation = {
  id: 'c2',
  member: { id: 'm2', knownAs: 'Mark', mainPhotoId: null },
  writing: 'Open',
  lastMessage: null,
  unread: 0,
  otherDeliveredSeq: 6,
  otherReadSeq: 4,
};
const message: Message = {
  id: 'server-1',
  seq: 5,
  senderId: 'm1',
  clientMessageId: 'browser-1',
  kind: 'Text',
  text: 'Hello',
  createdAt: new Date(0),
};

describe('toShown', () => {
  it.each([
    [4, 'read'],
    [6, 'delivered'],
    [7, 'sent'],
  ])('knows how far message %i got', (seq, state) => {
    expect(toShown({ ...message, seq }, conversation).state).toBe(state);
  });

  it('says only "sent" when the server does not tell more', () => {
    const closed = { ...conversation, otherDeliveredSeq: null, otherReadSeq: null };
    expect(toShown({ ...message, seq: 1 }, closed).state).toBe('sent');
  });

  it('keeps the messages of the two apart, also when the partner copies an id', () => {
    const mine = toShown(message, conversation);
    const theirs = toShown({ ...message, id: 'server-2', senderId: 'm2' }, conversation);
    expect([mine.isMine, mine.key]).toEqual([true, 'browser-1']);
    expect([theirs.isMine, theirs.key]).toEqual([false, 'server-2']);
  });

  it('names a picture without a text', () => {
    const shown = (text: string) => toShown({ ...message, kind: 'Picture', text }, conversation);
    expect(shown('').text).toBe('Picture');
    expect(shown('Our dog').text).toBe('Our dog');
  });
});
