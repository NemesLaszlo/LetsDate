import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Observable, Subject } from 'rxjs';
import { Conversation, Message, MessagesApi } from '../../api/messages-api';
import { AppError } from '../../core/http/app-error';
import { Session } from '../../core/session';
import { withFailed } from './conversations';
import { Outbox, Partner, withOutbox } from './outbox';

describe('Outbox', () => {
  const mark: Partner = { id: 'c2', knownAs: 'Mark', photoUrl: null, online: true };
  const nora: Partner = { id: 'c5', knownAs: 'Nora', photoUrl: null, online: false };
  const userId = signal<string | undefined>('m1');
  /** Every message that reached the server, with the answer still open. */
  let requests: { to: string; message: Message; answer: Subject<Message>; stopped: boolean }[];
  let outbox: Outbox;

  const states = (id = 'c2') => outbox.messages(id).map(({ text, state }) => `${text}: ${state}`);
  const store = (index: number, order: number) => {
    const { message, answer } = requests[index];
    answer.next({ ...message, order, state: 'sent' });
    answer.complete();
  };
  const fail = (index: number, error = new AppError('offline')) =>
    requests[index].answer.error(error);

  beforeEach(() => {
    userId.set('m1');
    requests = [];
    const send = (to: string, message: Message) =>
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
    const ids = outbox.messages('c2').map(({ id }) => id);
    fail(0);
    expect(requests).toHaveLength(1);
    expect(states()).toEqual(['One: failed', 'Two: failed']);

    outbox.sendAll('c2');
    store(1, 7);
    store(2, 8);
    expect(requests.slice(1).map(({ message }) => message.id)).toEqual(ids);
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
    expect(outbox.takeBack('c2', first.id)).toBe(true);
    expect(requests[0].stopped).toBe(true);
    expect(requests[1].message.text).toBe('Two');
    expect(states()).toEqual(['Two: sending']);
  });

  it('does not take back what the server already has', () => {
    outbox.write(mark, 'One');
    const [{ id }] = outbox.messages('c2');
    store(0, 7);
    expect(outbox.takeBack('c2', id)).toBe(false);
    expect(states()).toEqual(['One: sent']);
  });

  it('forgets a message that the loaded conversation contains, even while it is sent', () => {
    outbox.write(mark, 'One');
    outbox.close('c2', [requests[0].message.id]);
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

const message = (id: string, order: number | null): Message => ({
  id,
  order,
  mine: true,
  text: id,
  sentAt: new Date(0),
  state: order === null ? 'failed' : 'sent',
});

describe('withOutbox', () => {
  it('sorts by the order of the server, puts unsent ones last and shows none twice', () => {
    const loaded = [message('a', 1), message('c', 3)];
    const outbox = [message('x', null), message('b', 2), message('c', 3), message('y', null)];
    expect(withOutbox(loaded, outbox).map(({ id }) => id)).toEqual(['a', 'b', 'c', 'x', 'y']);
  });
});

describe('withFailed', () => {
  const conversation: Conversation = {
    id: 'c2',
    knownAs: 'Mark',
    photoUrl: null,
    online: true,
    lastText: 'Old',
    lastAt: new Date(0),
    lastIsMine: false,
    unread: 0,
  };
  const entry = (id: string, one: Message) => ({ partner: { ...conversation, id }, message: one });

  it('shows the unsent message in its row, and a new conversation at the top', () => {
    const outbox = [entry('c2', message('late', null)), entry('c9', message('first', null))];
    const rows = withFailed([conversation], outbox, true);
    expect(rows.map(({ id, lastText, failed }) => [id, lastText, failed])).toEqual([
      ['c9', 'first', true],
      ['c2', 'late', true],
    ]);
    expect(withFailed([conversation], outbox, false)).toHaveLength(1);
  });

  it('changes nothing for a message that was sent', () => {
    const rows = withFailed([conversation], [entry('c2', message('done', 4))], true);
    expect(rows).toEqual([{ ...conversation, failed: false }]);
  });
});
