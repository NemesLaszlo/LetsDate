import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { apply, form, FormField, FormRoot, maxLength } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { OwnMember, ProfileApi, ProfileDetails } from '../../api/profile-api';
import { CanLeave } from '../../core/guards';
import { toAppError } from '../../core/http/app-error';
import { Session } from '../../core/session';
import { nameRules, placeRules } from '../../dating/dating-details';
import { CountryField } from '../../shared/country/country-field';
import { ConfirmService } from '../../shared/dialog/confirm.service';
import { FormError } from '../../shared/form/form-error';
import { submission } from '../../shared/form/submission';
import { TextField } from '../../shared/form/text-field';
import { LoadState } from '../../shared/states/load-state';
import { SubmitButton } from '../../shared/submit-button';
import { Tab, TabBar, tabOrFirst } from '../../shared/tab-bar';
import { Toasts } from '../../shared/toasts';
import { ProfilePhotos } from './profile-photos';

/** What the form has of the profile. */
type Fields = Omit<ProfileDetails, 'facts' | 'revision'>;

const longest = 300;
const empty: Fields = { knownAs: '', city: '', country: '', aboutMe: '' };

@Component({
  selector: 'app-profile-page',
  imports: [
    CountryField,
    FormError,
    FormField,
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
  private readonly saved = signal<Fields | null>(null);
  /**
   * The profile from which the form was filled. The page can have a newer one, after a change of the photos, and the texts in
   * the form do not belong to that.
   */
  private base: OwnMember | undefined;
  private readonly model = signal(empty);
  /** Moderators cleared the texts after the page was opened, so a save was refused. */
  protected readonly textsCleared = signal(false);
  private readonly notice = viewChild<ElementRef<HTMLElement>>('notice');

  protected readonly form = form(
    this.model,
    (path) => {
      maxLength(path.aboutMe, longest, { message: `Use at most ${longest} characters.` });
      apply(path, nameRules);
      apply(path, placeRules);
    },
    {
      submission: submission(async (value: Fields) => {
        this.textsCleared.set(false);
        const { knownAs, facts, revision } = this.base!;
        try {
          this.base = await firstValueFrom(this.api.save({ ...value, facts, revision }));
        } catch (error) {
          if (toAppError(error).code !== 'ProfileChanged') throw error;
          await this.startAgain();
          return;
        }
        this.profile.set(this.base);
        // Only what was sent is saved now. Whatever was typed meanwhile stays in the form as a change.
        this.saved.set(value);
        // The bar at the top shows the name too.
        if (value.knownAs !== knownAs) void this.session.refresh();
        this.toasts.done('Profile saved');
      }),
    },
  );
  protected readonly changed = computed(() => {
    const [now, before] = [this.model(), this.saved()];
    if (!before) return false;
    return (Object.keys(before) as (keyof Fields)[]).some((key) => now[key] !== before[key]);
  });

  constructor() {
    // Fills the form once. The profile is loaded again when a photo changes, and that must not replace what was typed.
    effect(() => {
      if (!this.profile.hasValue() || untracked(this.saved)) return;
      this.fill(this.profile.value());
    });
    // The button that was pressed may be far below the notice.
    effect(() => this.notice()?.nativeElement.focus());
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

  /**
   * Shows the profile as it is now. What was typed goes too: it was written into the old texts, and saving it would bring them
   * back. When the profile does not arrive, the form stays as it is, and the server refuses it the next time as well.
   */
  private async startAgain(): Promise<void> {
    const profile = await firstValueFrom(this.api.get());
    this.profile.set(profile);
    this.fill(profile);
    this.textsCleared.set(true);
    // The name was cleared as well, and the bar at the top shows it.
    void this.session.refresh();
  }

  private fill(profile: OwnMember): void {
    this.base = profile;
    const { knownAs, city, country, aboutMe } = profile;
    const texts = { knownAs, city, country, aboutMe };
    this.saved.set(texts);
    this.form().reset(texts);
  }

  protected discard(): void {
    this.form().reset({ ...(this.saved() ?? empty) });
  }

  protected warn(event: Event): void {
    if (this.changed()) event.preventDefault();
  }
}
