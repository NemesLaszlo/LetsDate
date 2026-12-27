import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { form, FormRoot, maxLength, required } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ProfileApi, ProfileTexts } from '../../api/profile-api';
import { CanLeave } from '../../core/guards';
import { Session } from '../../core/session';
import { ConfirmService } from '../../shared/dialog/confirm.service';
import { FormError } from '../../shared/form/form-error';
import { submission } from '../../shared/form/submission';
import { TextField } from '../../shared/form/text-field';
import { LoadState } from '../../shared/states/load-state';
import { SubmitButton } from '../../shared/submit-button';
import { Tab, TabBar, tabOrFirst } from '../../shared/tab-bar';
import { Toasts } from '../../shared/toasts';
import { ProfilePhotos } from './profile-photos';

const longText = 2000;
const empty: ProfileTexts = {
  introduction: '',
  lookingFor: '',
  interests: '',
  city: '',
  country: '',
};

@Component({
  selector: 'app-profile-page',
  imports: [
    FormError,
    FormRoot,
    LoadState,
    MatButton,
    ProfilePhotos,
    RouterLink,
    SubmitButton,
    TabBar,
    TextField,
  ],
  templateUrl: './profile-page.html',
  styleUrl: './profile-page.scss',
  // Closing the tab or loading another site asks too; the browser shows its own text.
  host: { '(window:beforeunload)': 'warn($event)' },
})
export class ProfilePage implements CanLeave {
  private readonly api = inject(ProfileApi);
  private readonly session = inject(Session);
  private readonly confirm = inject(ConfirmService);
  private readonly toasts = inject(Toasts);

  readonly tab = input<string>();
  protected readonly tabs: Tab[] = [
    { id: 'about', label: 'About you' },
    { id: 'photos', label: 'Photos' },
  ];
  protected readonly current = computed(() => tabOrFirst(this.tabs, this.tab()));

  protected readonly profile = rxResource({ stream: () => this.api.get() });
  /** The texts as the server has them, to see what was changed since. Null until the form is filled. */
  private readonly saved = signal<ProfileTexts | null>(null);
  private readonly model = signal(empty);

  protected readonly form = form(
    this.model,
    (path) => {
      for (const text of [path.introduction, path.lookingFor, path.interests]) {
        maxLength(text, longText, { message: `Use at most ${longText} characters.` });
      }
      required(path.city, { message: 'Enter your city.' });
      required(path.country, { message: 'Enter your country.' });
    },
    {
      submission: submission(async (value: ProfileTexts) => {
        await firstValueFrom(this.api.save(value), { defaultValue: undefined });
        // Only what was sent is saved now. Whatever was typed meanwhile stays in the form as a change.
        this.saved.set(value);
        this.toasts.done('Profile saved');
      }),
    },
  );
  protected readonly changed = computed(() => {
    const [now, before] = [this.model(), this.saved()];
    if (!before) return false;
    return (Object.keys(before) as (keyof ProfileTexts)[]).some((key) => now[key] !== before[key]);
  });

  constructor() {
    // Fills the form once. The profile is loaded again when a photo changes, and that must not replace what was typed.
    effect(() => {
      if (!this.profile.hasValue() || untracked(this.saved)) return;
      const { introduction, lookingFor, interests, city, country } = this.profile.value();
      const texts = { introduction, lookingFor, interests, city, country };
      this.saved.set(texts);
      this.model.set(texts);
    });
  }

  canLeave(): boolean | Promise<boolean> {
    if (!this.changed() || !this.session.user()) return true;
    return this.confirm.ask({
      title: 'Discard your changes?',
      text: 'You changed your profile and did not save it.',
      confirm: 'Discard changes',
      cancel: 'Keep editing',
      danger: true,
    });
  }

  protected discard(): void {
    this.form().reset({ ...(this.saved() ?? empty) });
  }

  protected warn(event: Event): void {
    if (this.changed()) event.preventDefault();
  }
}
