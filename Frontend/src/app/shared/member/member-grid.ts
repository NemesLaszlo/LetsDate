import { Component, inject, input, linkedSignal } from '@angular/core';
import { MemberSummary } from '../../api/members-api';
import { Likes } from './likes';
import { MemberCard } from './member-card';
import { OpenConversation } from './open-conversation';

/** The cards of a list of members, with liking and writing. */
@Component({
  selector: 'app-member-grid',
  imports: [MemberCard],
  template: `
    <ul role="list">
      @for (member of shown(); track member.id) {
        <li>
          <app-member-card
            [member]="member"
            (likedChange)="like(member, $event)"
            (write)="conversation.with(member.id)"
          />
        </li>
      }
    </ul>
  `,
  styles: `
    ul {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 9.5rem), 1fr));
      gap: 0.75rem;
    }
    li {
      display: grid;
    }
    @media (min-width: 720px) {
      ul {
        grid-template-columns: repeat(auto-fill, minmax(10.5rem, 1fr));
        gap: 1rem;
      }
    }
  `,
})
export class MemberGrid {
  private readonly likes = inject(Likes);
  protected readonly conversation = inject(OpenConversation);
  readonly members = input.required<MemberSummary[]>();
  protected readonly shown = linkedSignal(() => this.members());

  protected like({ id }: MemberSummary, wanted: boolean): void {
    void this.likes.set(id, wanted, (likedByMe) =>
      this.shown.update((all) => all.map((one) => (one.id === id ? { ...one, likedByMe } : one))),
    );
  }
}
