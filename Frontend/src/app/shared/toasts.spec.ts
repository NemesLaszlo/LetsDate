import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AppError } from '../core/http/app-error';
import { Toasts } from './toasts';

describe('Toasts', () => {
  it('lets a success disappear and an error stay until it is closed', () => {
    const open = vi.spyOn(TestBed.inject(MatSnackBar), 'open');
    const toasts = TestBed.inject(Toasts);
    toasts.done('Saved');
    expect(open).toHaveBeenLastCalledWith('Saved', undefined, { duration: 4000 });
    toasts.failed(new AppError('conflict', 'Too late.'));
    expect(open).toHaveBeenLastCalledWith('Too late.', 'Close', { politeness: 'assertive' });
  });

  it('names the request, so that somebody can find it in the log', () => {
    const open = vi.spyOn(TestBed.inject(MatSnackBar), 'open');
    TestBed.inject(Toasts).failed(new AppError('server', 'It broke.', { requestId: 'abc' }));
    expect(open.mock.lastCall?.[0]).toContain('Request: abc');
  });
});
