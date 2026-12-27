import { Component, inject, input, linkedSignal } from '@angular/core';
import { MembersApi } from '../../api/members-api';
import { MemberSummary } from '../../api/models';
import { Toasts } from '../toasts';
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
  private readonly api = inject(MembersApi);
  protected readonly conversation = inject(OpenConversation);
  private readonly toasts = inject(Toasts);
  readonly members = input.required<MemberSummary[]>();
  protected readonly shown = linkedSignal(() => this.members());

  /** The heart changes at once and goes back when the server refuses. */
  protected like(member: MemberSummary, liked: boolean): void {
    this.set(member.id, liked);
    this.api.setLiked(member.id, liked).subscribe({
      error: (error: unknown) => {
        this.set(member.id, !liked);
        this.toasts.failed(error);
      },
    });
  }

  private set(id: string, liked: boolean): void {
    this.shown.update((all) => all.map((one) => (one.id === id ? { ...one, liked } : one)));
  }
}
