import { Component, inject, input, linkedSignal, output } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MembersApi } from '../../api/members-api';
import { Likes } from '../../shared/member/likes';

/** Stands in the place of the input when only people who like each other can write. */
@Component({
  selector: 'app-needs-match',
  imports: [MatButton, MatIcon],
  template: `
    <p>You can write when you both like each other.</p>
    <!-- Without an answer the button is missing. The profile, which the name leads to, has it as well. -->
    @if (member.hasValue()) {
      <button
        matButton="outlined"
        type="button"
        [attr.aria-pressed]="liked()"
        (click)="like(!liked())"
      >
        <mat-icon [class.liked]="liked()" [svgIcon]="liked() ? 'like-fill' : 'like'" />Like
      </button>
    }
  `,
  styles: `
    .liked {
      color: var(--mat-sys-primary);
    }
  `,
})
export class NeedsMatch {
  private readonly api = inject(MembersApi);
  private readonly likes = inject(Likes);

  readonly memberId = input.required<string>();
  /** The two like each other now. */
  readonly matched = output();

  protected readonly member = rxResource({
    params: () => this.memberId(),
    stream: ({ params }) => this.api.get(params),
  });
  protected readonly liked = linkedSignal(
    () => this.member.hasValue() && this.member.value().likedByMe,
  );

  protected async like(wanted: boolean): Promise<void> {
    const isMutual = await this.likes.set(this.memberId(), wanted, (liked) =>
      this.liked.set(liked),
    );
    if (isMutual) this.matched.emit();
  }
}
