import { Component, computed, effect, inject, input, linkedSignal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { MembersApi } from '../../api/members-api';
import { PageTitle } from '../../core/page-title';
import { Session } from '../../core/session';
import { Likes } from '../../shared/member/likes';
import { OpenConversation } from '../../shared/member/open-conversation';
import { MemberMenu } from '../../shared/profile-view/member-menu';
import { nameAndAge, ProfileView } from '../../shared/profile-view/profile-view';
import { LoadState } from '../../shared/states/load-state';

@Component({
  selector: 'app-member-page',
  imports: [LoadState, MatButton, MatIcon, MemberMenu, ProfileView, RouterLink],
  template: `
    <app-load-state [of]="member" />
    <app-profile-view [member]="shown()" [reportable]="!isMe()" (blocked)="leave()">
      <!-- Also there without data: the keyboard and a screen reader start at it. -->
      <h1>{{ heading() }}</h1>
      @if (shown(); as one) {
        <div class="actions" profileActions>
          @if (isMe()) {
            <a matButton="outlined" routerLink="/profile">Edit your profile</a>
          } @else {
            <button
              matButton="outlined"
              type="button"
              [attr.aria-pressed]="liked()"
              (click)="like(!liked())"
            >
              <mat-icon [class.liked]="liked()" [svgIcon]="liked() ? 'like-fill' : 'like'" />Like
            </button>
            <button matButton="filled" type="button" (click)="conversation.with(one.id)">
              <mat-icon svgIcon="chat" />Message
            </button>
            <app-member-menu [member]="one" (blocked)="leave()" />
          }
        </div>
      }
    </app-profile-view>
  `,
  styles: `
    .actions {
      flex-wrap: nowrap;

      > [matButton] {
        flex: 1;
      }
    }
    .liked {
      color: var(--mat-sys-primary);
    }
  `,
})
export class MemberPage {
  private readonly api = inject(MembersApi);
  private readonly session = inject(Session);
  private readonly router = inject(Router);
  protected readonly conversation = inject(OpenConversation);
  private readonly likes = inject(Likes);

  readonly id = input.required<string>();

  protected readonly member = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.api.get(params),
  });
  protected readonly shown = computed(() =>
    this.member.hasValue() ? this.member.value() : undefined,
  );
  protected readonly liked = linkedSignal(() => this.shown()?.likedByMe ?? false);
  protected readonly isMe = computed(() => this.id() === this.session.user()?.id);
  protected readonly heading = computed(() => {
    const member = this.shown();
    return member ? nameAndAge(member) : 'Member';
  });

  constructor() {
    const title = inject(PageTitle);
    effect(() => title.set(this.shown()?.knownAs ?? 'Member'));
  }

  protected like(wanted: boolean): void {
    void this.likes.set(this.id(), wanted, (liked) => this.liked.set(liked));
  }

  /** The member does not exist for this person any more, so the way back does not lead here either. */
  protected leave(): void {
    void this.router.navigate(['/members'], { replaceUrl: true });
  }
}
