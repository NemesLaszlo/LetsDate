import { Component, inject, input, output } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { Member } from '../../api/members-api';
import { ReportSubject } from '../../api/safety-api';
import { Blocks } from '../member/blocks';
import { Reports } from '../report-dialog/reports';
import { registerProfileIcons } from './profile-icons';

/** The menu next to the other buttons of a member, with everything against them. */
@Component({
  selector: 'app-member-menu',
  imports: [MatIcon, MatIconButton, MatMenu, MatMenuItem, MatMenuTrigger],
  template: `
    <button
      matIconButton
      type="button"
      [attr.aria-label]="'More about ' + member().knownAs"
      [matMenuTriggerFor]="menu"
    >
      <mat-icon svgIcon="more" />
    </button>
    <mat-menu #menu="matMenu" xPosition="before">
      @if (member().mainPhotoId; as photoId) {
        <button mat-menu-item type="button" (click)="report({ kind: 'Photo', photoId })">
          <mat-icon svgIcon="report" />
          <span>Report main photo</span>
        </button>
      }
      <button
        mat-menu-item
        type="button"
        (click)="report({ kind: 'Member', memberId: member().id })"
      >
        <mat-icon svgIcon="report" />
        <span>Report this person</span>
      </button>
      <button mat-menu-item type="button" (click)="block()">
        <mat-icon svgIcon="block" />
        <span>Block</span>
      </button>
    </mat-menu>
  `,
})
export class MemberMenu {
  private readonly blocks = inject(Blocks);
  private readonly reports = inject(Reports);

  readonly member = input.required<Pick<Member, 'id' | 'knownAs' | 'mainPhotoId'>>();
  /** The member is not here any more. */
  readonly blocked = output();

  constructor() {
    registerProfileIcons();
  }

  protected async block(): Promise<void> {
    if (await this.blocks.ask(this.member())) this.blocked.emit();
  }

  protected async report(subject: ReportSubject): Promise<void> {
    if (await this.reports.open(subject, this.member().id)) this.blocked.emit();
  }
}
