import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldHarness } from '@angular/material/form-field/testing';
import { MatInputHarness } from '@angular/material/input/testing';
import { MatSelectHarness } from '@angular/material/select/testing';
import {
  ProfileCatalog,
  ProfileCatalogApiService,
} from '@services/api/profile-catalog-api.service';
import { MemberFilterOptionsService } from '@services/members/member-filter-options.service';
import { Subject } from 'rxjs';
import { MemberFilter } from '../../../api/members-api';
import { ProfileApi } from '../../../api/profile-api';
import { noFilter } from '../../../dating/member-filter/member-filter';
import { registerIcons } from '../../../shared/icons';
import { MemberFilterDialogComponent } from './member-filter-dialog.component';

describe('MemberFilterDialogComponent', () => {
  const interests = ['Baking', 'Chess', 'Dogs', 'Hiking', 'Movies', 'Yoga'].map((name) => ({
    id: name.toLowerCase(),
    name,
  }));
  const catalog: ProfileCatalog = { interests, parts: [{ part: 'LookingFor', choices: [] }] };

  async function show(filter: Partial<MemberFilter> = {}, answer: ProfileCatalog | null = catalog) {
    const close = vi.fn<(filter?: MemberFilter) => void>();
    const profile = new Subject<object>();
    const answers = new Subject<ProfileCatalog>();
    TestBed.configureTestingModule({
      providers: [
        MemberFilterOptionsService,
        { provide: ProfileApi, useValue: { get: () => profile } },
        { provide: ProfileCatalogApiService, useValue: { get: () => answers } },
        { provide: MatDialogRef, useValue: { close } },
        {
          provide: MAT_DIALOG_DATA,
          useFactory: () => ({
            filter: { ...noFilter, ...filter },
            options: TestBed.inject(MemberFilterOptionsService),
          }),
        },
      ],
    });
    TestBed.runInInjectionContext(registerIcons);
    const fixture = TestBed.createComponent(MemberFilterDialogComponent);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    fixture.detectChanges();
    if (answer) {
      profile.next({ country: 'HU', gender: 'Female' });
      profile.complete();
      answers.next(answer);
      answers.complete();
    }
    const field = (label: string) =>
      loader.getHarnessOrNull(MatFormFieldHarness.with({ floatingLabelText: label }));
    const select = async (label: string) =>
      (await (await field(label))!.getControl(MatSelectHarness))!;
    const input = async (label: string) =>
      (await (await field(label))!.getControl(MatInputHarness))!;
    const button = (text: string) => loader.getHarnessOrNull(MatButtonHarness.with({ text }));
    const apply = async () => (await button('Apply'))!.click();
    const element = fixture.nativeElement as HTMLElement;
    return { close, element, field, select, input, button, apply };
  }

  it('starts with the own country and the other gender, which are no filter', async () => {
    const { close, select, input, button, apply } = await show();
    expect(await (await input('Country')).getValue()).toBe('Hungary');
    expect(await (await select('Show')).getValueText()).toBe('Male');
    expect(await (await select('Looking for')).getValueText()).toBe('Any answer');
    expect(await button('Reset')).toBeNull();
    await apply();
    expect(close).toHaveBeenCalledExactlyOnceWith(noFilter);
  });

  it('closes with everything that was chosen', async () => {
    const { close, select, input, apply } = await show();
    await (await input('Country')).setValue('any country');
    await (await select('Show')).clickOptions({ text: 'Everyone' });
    await (await input('Age to')).setValue('40');
    await (await select('Looking for')).clickOptions({ text: 'New friends' });
    await (await select('Interests')).clickOptions({ text: /Chess|Yoga/ });
    await apply();
    expect(close).toHaveBeenCalledExactlyOnceWith({
      country: 'Any',
      gender: 'all',
      minAge: 18,
      maxAge: 40,
      lookingFor: 'Friendship',
      interests: ['chess', 'yoga'],
    });
  });

  it('takes no sixth interest', async () => {
    const five = interests.slice(0, 5).map(({ id }) => id);
    const { select } = await show({ interests: five });
    const field = await select('Interests');
    await field.open();
    const [last] = await field.getOptions({ text: 'Yoga' });
    expect(await last.isDisabled()).toBe(true);
    await field.clickOptions({ text: 'Chess' });
    expect(await last.isDisabled()).toBe(false);
  });

  it('stays open while a value is wrong', async () => {
    const { close, field, input, apply } = await show({ minAge: 40, maxAge: 30 });
    await (await input('Country')).setValue('Atlantis');
    await apply();
    expect(close).not.toHaveBeenCalled();
    expect(await (await field('Country'))!.getTextErrors()).toEqual([
      'Choose a country from the list.',
    ]);
    expect(await (await field('Age to'))!.getTextErrors()).toEqual([
      'This must not be lower than the first age.',
    ]);
  });

  it('does not ask or filter for what is switched off', async () => {
    const chosen = { lookingFor: 'LongTerm', interests: ['gone'] } as const;
    const { close, field, apply } = await show(chosen, { interests: [], parts: [] });
    expect(await field('Looking for')).toBeNull();
    expect(await field('Interests')).toBeNull();
    await apply();
    expect(close).toHaveBeenCalledExactlyOnceWith(noFilter);
  });

  it('goes back to the start with "Reset"', async () => {
    const { close, button } = await show({ country: 'AT' });
    await (await button('Reset'))!.click();
    expect(close).toHaveBeenCalledExactlyOnceWith(noFilter);
  });

  it('cannot be applied before it is known what it offers', async () => {
    const { element } = await show({}, null);
    // A harness would wait for the answer, which never comes.
    expect(element.querySelector('app-loading')).not.toBeNull();
    expect(element.querySelector('app-country-field')).toBeNull();
    expect(element.querySelector<HTMLButtonElement>('[type=submit]')?.disabled).toBe(true);
  });
});
