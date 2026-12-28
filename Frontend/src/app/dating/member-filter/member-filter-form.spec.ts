import { TestBed } from '@angular/core/testing';
import { MemberFilterForm } from './member-filter-form';
import { noFilter } from './member-filter';

describe('MemberFilterForm', () => {
  async function show() {
    const fixture = TestBed.createComponent(MemberFilterForm);
    fixture.componentRef.setInput('filter', noFilter);
    const sent = vi.fn();
    fixture.componentInstance.filterChange.subscribe(sent);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const apply = async () => {
      element.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
      await fixture.whenStable();
    };
    return { fixture, element, sent, apply };
  }

  it('keeps what was typed before the preferred gender arrives', async () => {
    const { fixture, element, sent, apply } = await show();
    const [, maxAge] = element.querySelectorAll('input');
    maxAge.value = '30';
    maxAge.dispatchEvent(new Event('input'));
    fixture.componentRef.setInput('preferred', 'Male');
    await fixture.whenStable();
    expect(element.querySelector('mat-select')?.textContent).toContain('Male');
    await apply();
    expect(sent).toHaveBeenCalledExactlyOnceWith({ ...noFilter, maxAge: 30 });
  });

  it('does not say anything when the ages are the wrong way round', async () => {
    const { fixture, sent, apply } = await show();
    fixture.componentRef.setInput('filter', { ...noFilter, minAge: 40, maxAge: 30 });
    await fixture.whenStable();
    await apply();
    expect(sent).not.toHaveBeenCalled();
  });
});
