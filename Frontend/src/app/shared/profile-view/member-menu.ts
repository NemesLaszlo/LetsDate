import { Component, inject, input, output } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { Member } from '../../api/members-api';
import { Blocks } from '../member/blocks';
import { Reports } from '../report-dialog/reports';
import { registerProfileIcons } from './profile-icons';

/** The menu with "Block" and "Report" next to the other buttons of a member. */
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
      <button mat-menu-item type="button" (click)="block()">
        <mat-icon svgIcon="block" />
        <span>Block</span>
      </button>
      <button mat-menu-item type="button" (click)="report()">
        <mat-icon svgIcon="report" />
        <span>Report</span>
      </button>
    </mat-menu>
  `,
})
export class MemberMenu {
  private readonly blocks = inject(Blocks);
  private readonly reports = inject(Reports);

  readonly member = input.required<Pick<Member, 'id' | 'knownAs'>>();
  /** The member is not here any more. */
  readonly blocked = output();

  constructor() {
    registerProfileIcons();
  }

  protected async block(): Promise<void> {
    if (await this.blocks.ask(this.member())) this.blocked.emit();
  }

  protected async report(): Promise<void> {
    const { id } = this.member();
    if (await this.reports.open({ kind: 'Member', memberId: id }, id)) this.blocked.emit();
  }
}
