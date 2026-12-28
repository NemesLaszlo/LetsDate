import { DatePipe } from '@angular/common';
import { booleanAttribute, Component, computed, inject, input, output } from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { Member } from '../../api/members-api';
import { Presence } from '../../core/presence';
import { countryName } from '../country/countries';
import { RelativeTimePipe } from '../relative-time';
import { factsOf } from './facts';
import { registerProfileIcons } from './profile-icons';
import { ProfilePhoto } from './profile-photo';
import { takeTurns } from './take-turns';

/** "Mark, 34", for the heading of a profile. */
export function nameAndAge({ knownAs, age }: Pick<Member, 'knownAs' | 'age'>): string {
  return `${knownAs}, ${age}`;
}

/**
 * A whole profile on one page: the main photo with the name and the buttons, then the short facts, answers and photos in turns,
 * "About me" and the interests. On a wide screen, the photo with the name and the buttons stays on the left.
 *
 * The page writes the heading, which can be there before the member is, and the buttons:
 *
 *     <app-profile-view [member]="member" [reportable]="true" (blocked)="leave()">
 *       <h1>Mark, 34</h1>
 *       <div profileActions>…</div>
 *     </app-profile-view>
 *
 * `--app-profile-move`, `--app-profile-fade` and `--app-profile-glide` give a transform, an opacity and a transition to all of
 * it except the buttons.
 */
@Component({
  selector: 'app-profile-view',
  imports: [DatePipe, MatIcon, ProfilePhoto, RelativeTimePipe],
  templateUrl: './profile-view.html',
  styleUrl: './profile-view.scss',
})
export class ProfileView {
  /** Undefined while it loads. Only the heading is there then, for a screen reader. */
  readonly member = input.required<Member | undefined>();
  /** Every photo has a button for a report, except the main one: `<app-member-menu>` offers that beside the other buttons. */
  readonly reportable = input(false, { transform: booleanAttribute });
  /** The member was blocked together with the report of a photo, and is not here any more. */
  readonly blocked = output();

  protected readonly facts = computed(() => factsOf(this.member()?.facts ?? {}));
  protected readonly blocks = computed(() => {
    const { answers = [], photos = [] } = this.member() ?? {};
    const numbered = photos.map(({ id }, index) => ({ id, number: index + 1 }));
    return takeTurns(answers, numbered.slice(1));
  });
  protected readonly place = computed(() => {
    const { city = '', country = '' } = this.member() ?? {};
    return [city, countryName(country)].filter(Boolean).join(', ');
  });
  protected readonly saysNothing = computed(() => {
    const member = this.member();
    if (!member) return false;
    const { aboutMe, answers, interests } = member;
    return !aboutMe && answers.length + interests.length + this.facts().length === 0;
  });

  private readonly presence = inject(Presence);
  protected readonly isOnline = computed(() => {
    const member = this.member();
    return !!member && this.presence.isOnline(member.id);
  });

  constructor() {
    registerProfileIcons();
    this.presence.watch(() => {
      const member = this.member();
      return member ? [member.id] : [];
    });
  }
}
