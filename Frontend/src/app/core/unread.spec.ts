import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { MessagesApi } from '../api/messages-api';
import { Session } from './session';
import { Unread } from './unread';

describe('Unread', () => {
  const userId = signal<string | undefined>('m1');
  let answers: Subject<number>[];
  let unread: Unread;

  beforeEach(() => {
    userId.set('m1');
    answers = [];
    const unreadCount = () => {
      const answer = new Subject<number>();
      answers.push(answer);
      return answer;
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: Session, useValue: { userId } },
        { provide: MessagesApi, useValue: { unreadCount } },
      ],
    });
    unread = TestBed.inject(Unread);
  });

  it('takes the answer to the newest request, whichever arrives last', () => {
    unread.refresh();
    unread.refresh();
    answers[1].next(1);
    answers[0].next(3);
    expect(unread.count()).toBe(1);
  });

  it('is 0 again when the session ends, also for an answer that arrives later', () => {
    unread.refresh();
    answers[0].next(3);
    unread.refresh();
    userId.set(undefined);
    expect(unread.count()).toBe(0);
    answers[1].next(4);
    expect(unread.count()).toBe(0);
    userId.set('m2');
    expect(unread.count()).toBe(0);
  });

  it('keeps the last number when the server does not answer', () => {
    unread.refresh();
    answers[0].next(3);
    unread.refresh();
    answers[1].error(new Error());
    expect(unread.count()).toBe(3);
  });
});
