import { Component, input, output } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { MemberSummary } from '../../api/models';
import { RelativeTimePipe } from '../relative-time';

/** One member in a list. The photo and the name lead to the page of the member. */
@Component({
  selector: 'app-member-card',
  imports: [MatIcon, MatIconButton, RelativeTimePipe, RouterLink],
  template: `
    <a class="photo" [routerLink]="['/members', member().id]" tabindex="-1" aria-hidden="true">
      @if (member().photoUrl; as url) {
        <img [src]="url" alt="" loading="lazy" />
      } @else {
        <span class="letter">{{ member().knownAs.charAt(0) }}</span>
      }
    </a>
    <div class="body">
      <h2>
        <a [routerLink]="['/members', member().id]">{{ member().knownAs }}, {{ member().age }}</a>
      </h2>
      <p class="muted small">{{ member().city }}</p>
      <p class="small active" [class.online]="member().online">
        @if (member().online) {
          Online now
        } @else {
          <span class="muted">Active {{ member().lastActive | relativeTime }}</span>
        }
      </p>
      <div class="buttons">
        <button
          matIconButton
          type="button"
          [class.liked]="member().liked"
          [attr.aria-pressed]="member().liked"
          [attr.aria-label]="'Like ' + member().knownAs"
          (click)="likedChange.emit(!member().liked)"
        >
          <mat-icon [svgIcon]="member().liked ? 'like-fill' : 'like'" />
        </button>
        <button
          matIconButton
          type="button"
          [attr.aria-label]="'Write to ' + member().knownAs"
          (click)="write.emit()"
        >
          <mat-icon svgIcon="chat" />
        </button>
      </div>
    </div>
  `,
  styleUrl: './member-card.scss',
})
export class MemberCard {
  readonly member = input.required<MemberSummary>();
  readonly likedChange = output<boolean>();
  readonly write = output();
}
