import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Observable, Subject } from 'rxjs';
import { Conversation, Message, MessagesApi } from '../../api/messages-api';
import { AppError } from '../../core/http/app-error';
import { Session } from '../../core/session';
import { withFailed } from './conversations';
import { Outbox, Target, withOutbox } from './outbox';
import { ShownMessage } from './shown-message';

type Sent = Parameters<MessagesApi['send']>[1];

describe('Outbox', () => {
  const mark: Target = { id: 'c2', member: { id: 'm2', knownAs: 'Mark', mainPhotoId: null } };
  const nora: Target = { id: 'c5', member: { id: 'm5', knownAs: 'Nora', mainPhotoId: null } };
  const userId = signal<string | undefined>('m1');
  /** Every message that reached the server, with the answer still open. */
  let requests: { to: string; message: Sent; answer: Subject<Message>; stopped: boolean }[];
  let outbox: Outbox;

  const states = (id = 'c2') => outbox.messages(id).map(({ text, state }) => `${text}: ${state}`);
  const store = (index: number, seq: number) => {
    const { message, answer } = requests[index];
    const createdAt = new Date();
    answer.next({ ...message, id: `s${seq}`, seq, senderId: 'm1', kind: 'Text', createdAt });
    answer.complete();
  };
  const fail = (index: number, error = new AppError('offline')) =>
    requests[index].answer.error(error);

  beforeEach(() => {
    userId.set('m1');
    requests = [];
    const send = (to: string, message: Sent) =>
      new Observable<Message>((subscriber) => {
        const request = { to, message, answer: new Subject<Message>(), stopped: false };
        requests.push(request);
        request.answer.subscribe(subscriber);
        return () => (request.stopped = true);
      });
    TestBed.configureTestingModule({
      providers: [
        { provide: MessagesApi, useValue: { send } },
        { provide: Session, useValue: { userId } },
      ],
    });
    outbox = TestBed.inject(Outbox);
  });

  it('sends one message at a time in each conversation, in the order of writing', () => {
    outbox.write(mark, 'One');
    outbox.write(mark, 'Two');
    outbox.write(nora, 'Hello');
    expect(requests.map(({ message }) => message.text)).toEqual(['One', 'Hello']);
    store(0, 7);
    expect(requests.map(({ message }) => message.text)).toEqual(['One', 'Hello', 'Two']);
    store(2, 8);
    expect(states()).toEqual(['One: sent', 'Two: sent']);
  });

  it('keeps every message after a failure, and sends all again with the same ids', () => {
    outbox.write(mark, 'One');
    outbox.write(mark, 'Two');
    const keys = outbox.messages('c2').map(({ key }) => key);
    fail(0);
    expect(requests).toHaveLength(1);
    expect(states()).toEqual(['One: failed', 'Two: failed']);

    outbox.sendAll('c2');
    store(1, 7);
    store(2, 8);
    expect(requests.slice(1).map(({ message }) => message.clientMessageId)).toEqual(keys);
    expect(states()).toEqual(['One: sent', 'Two: sent']);
  });

  it('goes on with the next message when only this one is refused', () => {
    outbox.write(mark, 'Too long');
    outbox.write(mark, 'Two');
    fail(0, new AppError('invalid'));
    store(1, 7);
    expect(states()).toEqual(['Too long: failed', 'Two: sent']);
  });

  it('takes back a message that is on its way, and sends the next one', () => {
    outbox.write(mark, 'One');
    outbox.write(mark, 'Two');
    const [first] = outbox.messages('c2');
    expect(outbox.takeBack('c2', first.key)).toBe(true);
    expect(requests[0].stopped).toBe(true);
    expect(requests[1].message.text).toBe('Two');
    expect(states()).toEqual(['Two: sending']);
  });

  it('does not take back what the server already has', () => {
    outbox.write(mark, 'One');
    const [{ key }] = outbox.messages('c2');
    store(0, 7);
    expect(outbox.takeBack('c2', key)).toBe(false);
    expect(states()).toEqual(['One: sent']);
  });

  it('forgets a message that the loaded conversation contains, even while it is sent', () => {
    outbox.write(mark, 'One');
    outbox.close('c2', [requests[0].message.clientMessageId]);
    store(0, 7);
    expect(outbox.messages('c2')).toEqual([]);
  });

  it('is empty for the next user', () => {
    outbox.write(mark, 'One');
    outbox.write(mark, 'Two');
    userId.set('m2');
    expect(outbox.all()).toEqual([]);
    store(0, 7);
    expect(outbox.all()).toEqual([]);
    expect(requests).toHaveLength(1);
  });
});

const message = (key: string, seq: number | null): ShownMessage => ({
  key,
  stored: seq === null ? null : { id: `s${seq}`, seq },
  isMine: true,
  text: key,
  sentAt: new Date(0),
  state: seq === null ? 'failed' : 'sent',
});

describe('withOutbox', () => {
  it('sorts by the order of the server, puts unsent ones last and shows none twice', () => {
    const loaded = [message('a', 1), message('c', 3)];
    const outbox = [message('x', null), message('b', 2), message('c', 3), message('y', null)];
    expect(withOutbox(loaded, outbox).map(({ key }) => key)).toEqual(['a', 'b', 'c', 'x', 'y']);
  });
});

describe('withFailed', () => {
  const conversation: Conversation = {
    id: 'c2',
    member: { id: 'm2', knownAs: 'Mark', mainPhotoId: null },
    writing: 'Open',
    lastMessage: { senderId: 'm2', kind: 'Text', preview: 'Old', createdAt: new Date(0) },
    unread: 1,
    otherDeliveredSeq: 0,
    otherReadSeq: 0,
  };
  const entry = (id: string, one: ShownMessage) => ({
    target: { ...conversation, id },
    message: one,
  });

  it('shows the unsent message in its row, and a new conversation at the top', () => {
    const outbox = [entry('c2', message('late', null)), entry('c9', message('first', null))];
    const rows = withFailed([conversation], outbox, true);
    expect(rows.map(({ id, last, unread }) => [id, last?.text, last?.failed, unread])).toEqual([
      ['c9', 'first', true, 0],
      ['c2', 'late', true, 1],
    ]);
    expect(withFailed([conversation], outbox, false)).toHaveLength(1);
  });

  it('changes nothing for a message that was sent', () => {
    const rows = withFailed([conversation], [entry('c2', message('done', 4))], true);
    const last = { text: 'Old', at: new Date(0), isMine: false, failed: false };
    expect(rows).toEqual([{ id: 'c2', member: conversation.member, last, unread: 1 }]);
  });

  it('has no last text when the user deleted all messages', () => {
    const [row] = withFailed([{ ...conversation, lastMessage: null }], [], true);
    expect(row.last).toBeNull();
  });
});
