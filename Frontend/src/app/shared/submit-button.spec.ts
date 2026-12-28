import { TestBed } from '@angular/core/testing';
import { SubmitButton } from './submit-button';

describe('SubmitButton', () => {
  it('cannot be pressed while busy, but keeps the focus', () => {
    const fixture = TestBed.createComponent(SubmitButton);
    fixture.detectChanges();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    expect(button.type).toBe('submit');
    expect(button.querySelector('mat-progress-spinner')).toBeNull();

    fixture.componentRef.setInput('busy', true);
    fixture.detectChanges();
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(button.disabled).toBe(false);
    expect(button.getAttribute('aria-label')).toBe('Please wait');
    expect(button.querySelector('mat-progress-spinner')).not.toBeNull();
  });
});
