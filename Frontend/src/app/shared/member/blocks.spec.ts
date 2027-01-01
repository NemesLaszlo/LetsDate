import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { SafetyApi } from '../../api/safety-api';
import { AppError } from '../../core/http/app-error';
import { ConfirmService } from '../dialog/confirm.service';
import { Toasts } from '../toasts';
import { Blocks } from './blocks';

describe('Blocks', () => {
  function set(confirmed: boolean, block: SafetyApi['block'] = () => of(undefined)) {
    const asked = vi.fn(block);
    const toasts = { done: vi.fn(), failed: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: SafetyApi, useValue: { block: asked } },
        { provide: ConfirmService, useValue: { ask: () => Promise.resolve(confirmed) } },
        { provide: Toasts, useValue: toasts },
      ],
    });
    return { asked, toasts, blocks: TestBed.inject(Blocks) };
  }
  const mark = { id: 'm2', knownAs: 'Mark' };

  it('blocks after the question', async () => {
    const { asked, toasts, blocks } = set(true);
    expect(await blocks.ask(mark)).toBe(true);
    expect(asked).toHaveBeenCalledExactlyOnceWith('m2');
    expect(toasts.done).toHaveBeenCalledWith('You blocked Mark');
  });

  it('does nothing when the person says no', async () => {
    const { asked, blocks } = set(false);
    expect(await blocks.ask(mark)).toBe(false);
    expect(asked).not.toHaveBeenCalled();
  });

  it('says when it did not work', async () => {
    const error = new AppError('server');
    const { toasts, blocks } = set(true, () => throwError(() => error));
    expect(await blocks.ask(mark)).toBe(false);
    expect(toasts.failed).toHaveBeenCalledWith(error);
  });
});
