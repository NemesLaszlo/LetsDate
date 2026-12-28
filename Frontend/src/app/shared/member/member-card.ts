import { Component, computed, inject, input, output } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { MemberSummary } from '../../api/members-api';
import { Presence } from '../../core/presence';
import { countryName } from '../country/countries';
import { PhotoUrlPipe } from '../photo-url';
import { Picture } from '../picture';
import { RelativeTimePipe } from '../relative-time';

/** One member in a list. All of the card leads to the page of the member, except the two buttons. */
@Component({
  selector: 'app-member-card',
  imports: [MatIcon, MatIconButton, PhotoUrlPipe, Picture, RelativeTimePipe, RouterLink],
  template: `
    <app-picture [url]="member().mainPhotoId | photoUrl: 'Card'" [name]="member().knownAs" />
    <div class="body">
      <h2>
        <a [routerLink]="['/members', member().id]">{{ member().knownAs }}, {{ member().age }}</a>
      </h2>
      <p class="muted small">{{ place() }}</p>
      <p class="small active" [class.online]="isOnline()">
        @if (isOnline()) {
          Online now
        } @else {
          <span class="muted">Active {{ member().lastActiveAt | relativeTime }}</span>
        }
      </p>
      <div class="buttons">
        <button
          matIconButton
          type="button"
          [class.liked]="member().likedByMe"
          [attr.aria-pressed]="member().likedByMe"
          [attr.aria-label]="'Like ' + member().knownAs"
          (click)="likedChange.emit(!member().likedByMe)"
        >
          <mat-icon [svgIcon]="member().likedByMe ? 'like-fill' : 'like'" />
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

  private readonly presence = inject(Presence);
  protected readonly place = computed(() => {
    const { city, country } = this.member();
    return [city, countryName(country)].filter(Boolean).join(', ');
  });
  protected readonly isOnline = computed(() => this.presence.isOnline(this.member().id));

  constructor() {
    this.presence.watch(() => [this.member().id]);
  }
}
