import { LiveAnnouncer } from '@angular/cdk/a11y';
import {
  afterNextRender,
  Component,
  computed,
  effect,
  inject,
  Injector,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { MemberFilterDialogComponent } from '@components/common/member-filter-dialog/member-filter-dialog.component';
import { MemberFilterDialogData } from '@components/common/member-filter-dialog/member-filter-dialog-data';
import { MemberFilterOptionsService } from '@services/members/member-filter-options.service';
import { Member, MemberFilter } from '../../api/members-api';
import { PhotosApi } from '../../api/photos-api';
import { PageFocus } from '../../core/page-focus';
import { LastFilter } from '../../dating/member-filter/last-filter';
import {
  countFilters,
  noFilter,
  readFilter,
  sameFilter,
  writeFilter,
} from '../../dating/member-filter/member-filter';
import { Dialogs } from '../../shared/dialog/dialogs';
import { OpenConversation } from '../../shared/member/open-conversation';
import { MemberMenu } from '../../shared/profile-view/member-menu';
import { nameAndAge, ProfileView } from '../../shared/profile-view/profile-view';
import { LoadState } from '../../shared/states/load-state';
import { StatePanel } from '../../shared/states/state-panel';
import { Deck } from './deck';
import { MatchDialog } from './match-dialog';
import { whyNotShown } from './own-visibility';
import { Drag, Side, Swipe } from './swipe';

/** As long as a profile leaves the page. */
const leavingTime = 200;

/** One member at a time, to like or to pass: with the buttons, the arrow keys, or by dragging the profile to the side. */
@Component({
  selector: 'app-discover-page',
  imports: [
    LoadState,
    MatButton,
    MatIcon,
    MatIconButton,
    MemberMenu,
    ProfileView,
    RouterLink,
    StatePanel,
    Swipe,
  ],
  templateUrl: './discover-page.html',
  styleUrl: './discover-page.scss',
  providers: [MemberFilterOptionsService],
  host: { '(document:keydown)': 'press($event)' },
})
export class DiscoverPage {
  private readonly router = inject(Router);
  private readonly dialogs = inject(Dialogs);
  private readonly lastFilter = inject(LastFilter);
  private readonly conversation = inject(OpenConversation);
  private readonly options = inject(MemberFilterOptionsService);

  // A filter in the address wins over the one of the last visit.
  readonly country = input<string>();
  readonly gender = input<string>();
  readonly minAge = input<string>();
  readonly maxAge = input<string>();
  readonly lookingFor = input<string>();
  readonly interests = input<string>();

  private readonly filter = computed(
    () => {
      const texts = {
        country: this.country(),
        gender: this.gender(),
        minAge: this.minAge(),
        maxAge: this.maxAge(),
        lookingFor: this.lookingFor(),
        interests: this.interests(),
      };
      const isInAddress = Object.values(texts).some((text) => text !== undefined);
      return isInAddress ? readFilter(texts) : (this.lastFilter.filter() ?? noFilter);
    },
    { equal: sameFilter },
  );
  protected readonly filterCount = computed(() => countFilters(this.filter()));
  protected readonly deck = new Deck(this.filter);

  protected readonly notice = computed(() => {
    const own = this.options.profile();
    return own ? whyNotShown(own.photos) : null;
  });

  /** The profile that was just liked or passed, as long as it still leaves the page. */
  private readonly leaving = signal<{ member: Member; side: Side } | null>(null);
  protected readonly shown = computed(() => this.leaving()?.member ?? this.deck.current());

  private readonly drag = signal<Drag>({ x: 0, share: 0 });
  /** It moves by itself, and not with the finger. */
  protected readonly gliding = signal(false);
  protected readonly move = computed(() => {
    const side = this.leaving()?.side;
    if (side) return `translateX(${side === 'left' ? '-' : ''}min(100vw, 30rem))`;
    const { x } = this.drag();
    return x === 0 ? null : `translateX(${x}px)`;
  });
  protected readonly fade = computed(() => {
    if (this.leaving()) return 0;
    const share = Math.min(Math.abs(this.drag().share), 1);
    return share === 0 ? null : 1 - share * 0.4;
  });
  /** The side to which the finger drags. */
  protected readonly pull = computed<Side | null>(() => {
    const { share } = this.drag();
    if (Math.abs(share) < 0.25) return null;
    return share < 0 ? 'left' : 'right';
  });
  protected readonly isFar = computed(() => Math.abs(this.drag().share) >= 1);

  protected readonly nameAndAge = nameAndAge;
  /** Until the next profile is there, so that a double click does not also choose for that one. */
  private isChoosing = false;

  constructor() {
    this.deck.matched.pipe(takeUntilDestroyed()).subscribe((member) => void this.match(member));

    // Each new profile starts at its top, and a screen reader hears who it is.
    const announcer = inject(LiveAnnouncer);
    const pageFocus = inject(PageFocus);
    const injector = inject(Injector);
    let before: string | undefined;
    let isEmptied = false;
    effect(() => {
      const member = this.shown();
      if (member?.id === before) return;
      if (member) void announcer.announce(`Next: ${nameAndAge(member)}`);
      if (before) window.scrollTo({ top: 0, behavior: 'instant' });
      // The button that was pressed is gone, and with it the focus.
      if (!member || isEmptied) afterNextRender(() => pageFocus.focusPage(), { injector });
      isEmptied = !member;
      before = member?.id;
    });

    // The next photo is there before it is needed.
    const photos = inject(PhotosApi);
    effect(() => {
      const id = this.deck.next()?.mainPhotoId;
      if (id) new Image().src = photos.url(id, 'Full');
    });
  }

  protected follow(drag: Drag): void {
    this.gliding.set(drag.x === 0);
    this.drag.set(drag);
  }

  protected press(event: KeyboardEvent): void {
    const side = sides[event.key];
    if (!side || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    // In a dialog, a field or a menu, the arrows have another meaning.
    if (this.dialogs.isOpen) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('input, textarea, [role="combobox"], .cdk-overlay-container')) return;
    if (this.deck.current()) event.preventDefault();
    this.choose(side);
  }

  protected choose(side: Side): void {
    const member = this.deck.current();
    if (!member || this.isChoosing) return;
    this.isChoosing = true;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.gliding.set(true);
      this.leaving.set({ member, side });
    }
    this.deck.choose(side === 'right');
    setTimeout(() => {
      this.isChoosing = false;
      this.gliding.set(false);
      this.leaving.set(null);
    }, leavingTime);
  }

  protected async changeFilter(): Promise<void> {
    const filter = await this.dialogs.open<MemberFilter, MemberFilterDialogData>(
      MemberFilterDialogComponent,
      {
        data: { filter: this.filter(), options: this.options },
        width: '26rem',
        autoFocus: 'dialog',
      },
    );
    if (!filter) return;
    this.lastFilter.set(filter);
    await this.router.navigate([], { queryParams: writeFilter(filter) });
  }

  private async match(member: Member): Promise<void> {
    const wantsToWrite = await this.dialogs.open<boolean, Member>(MatchDialog, {
      data: member,
      width: '26rem',
    });
    if (wantsToWrite) await this.conversation.with(member.id);
  }
}

const sides: Partial<Record<string, Side>> = { ArrowLeft: 'left', ArrowRight: 'right' };
