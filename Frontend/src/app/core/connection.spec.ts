import { TestBed } from '@angular/core/testing';
import { Connection } from './connection';

describe('Connection', () => {
  it('puts a missing network before the state of the chat connection', () => {
    const online = vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(true);
    const connection = TestBed.inject(Connection);
    expect(connection.state()).toBe('connected');

    connection.report('reconnecting');
    expect(connection.state()).toBe('reconnecting');

    online.mockReturnValue(false);
    window.dispatchEvent(new Event('offline'));
    expect(connection.state()).toBe('offline');

    online.mockReturnValue(true);
    window.dispatchEvent(new Event('online'));
    expect(connection.state()).toBe('reconnecting');
    online.mockRestore();
  });
});
