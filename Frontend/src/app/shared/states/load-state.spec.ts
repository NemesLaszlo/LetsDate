import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AppError, ErrorKind } from '../../core/http/app-error';
import { registerIcons } from '../icons';
import { LoadState } from './load-state';

describe('LoadState', () => {
  function show(state: { error?: unknown; loading?: boolean; value?: unknown }, hasOld = false) {
    TestBed.runInInjectionContext(registerIcons);
    const reload = vi.fn(() => true);
    const fixture = TestBed.createComponent(LoadState);
    fixture.componentRef.setInput('of', {
      error: signal(state.error),
      isLoading: signal(state.loading ?? false),
      hasValue: () => state.value !== undefined,
      reload,
    });
    fixture.componentRef.setInput('hasOld', hasOld);
    const retried = vi.fn();
    fixture.componentInstance.retried.subscribe(retried);
    fixture.detectChanges();
    return { element: fixture.nativeElement as HTMLElement, reload, retried };
  }

  it('says that it is loading, unless there is something to show', () => {
    expect(show({ loading: true }).element.textContent).toContain('Loading');
    expect(show({ loading: true }, true).element.textContent).toBe('');
    expect(show({ value: [] }).element.textContent).toBe('');
  });

  it.each<[ErrorKind, string, boolean]>([
    ['offline', 'No connection to the server', true],
    ['server', 'This page could not be loaded', true],
    ['unavailable', 'Not available at the moment', true],
    ['notFound', 'Not found', false],
    ['forbidden', 'No permission', false],
  ])('shows the error "%s"', (kind, heading, canRetry) => {
    const { element, reload, retried } = show({ error: new AppError(kind) });
    expect(element.querySelector('[role="alert"] h2')?.textContent).toBe(heading);
    element.querySelector('button')?.click();
    expect(reload).toHaveBeenCalledTimes(canRetry ? 1 : 0);
    expect(retried).toHaveBeenCalledTimes(canRetry ? 1 : 0);
  });

  it('names the request, so that somebody can find it in the log', () => {
    const error = new AppError('server', null, { requestId: 'abc' });
    expect(show({ error }).element.textContent).toContain('Request: abc');
  });
});
