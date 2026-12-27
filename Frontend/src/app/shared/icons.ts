import { inject } from '@angular/core';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import back from '@material-symbols/svg-400/outlined/arrow_back.svg';
import chatFill from '@material-symbols/svg-400/outlined/chat-fill.svg';
import chat from '@material-symbols/svg-400/outlined/chat.svg';
import check from '@material-symbols/svg-400/outlined/check.svg';
import previous from '@material-symbols/svg-400/outlined/chevron_left.svg';
import next from '@material-symbols/svg-400/outlined/chevron_right.svg';
import offline from '@material-symbols/svg-400/outlined/cloud_off.svg';
import remove from '@material-symbols/svg-400/outlined/delete.svg';
import error from '@material-symbols/svg-400/outlined/error.svg';
import likeFill from '@material-symbols/svg-400/outlined/favorite-fill.svg';
import like from '@material-symbols/svg-400/outlined/favorite.svg';
import membersFill from '@material-symbols/svg-400/outlined/group-fill.svg';
import members from '@material-symbols/svg-400/outlined/group.svg';
import account from '@material-symbols/svg-400/outlined/manage_accounts.svg';
import place from '@material-symbols/svg-400/outlined/location_on.svg';
import signOut from '@material-symbols/svg-400/outlined/logout.svg';
import person from '@material-symbols/svg-400/outlined/person.svg';
import refresh from '@material-symbols/svg-400/outlined/refresh.svg';
import search from '@material-symbols/svg-400/outlined/search.svg';
import send from '@material-symbols/svg-400/outlined/send.svg';
import adminFill from '@material-symbols/svg-400/outlined/shield_person-fill.svg';
import admin from '@material-symbols/svg-400/outlined/shield_person.svg';
import filter from '@material-symbols/svg-400/outlined/tune.svg';
import show from '@material-symbols/svg-400/outlined/visibility.svg';
import hide from '@material-symbols/svg-400/outlined/visibility_off.svg';

const icons = {
  account,
  admin,
  'admin-fill': adminFill,
  back,
  chat,
  'chat-fill': chatFill,
  check,
  error,
  filter,
  hide,
  like,
  'like-fill': likeFill,
  members,
  'members-fill': membersFill,
  next,
  offline,
  person,
  place,
  previous,
  refresh,
  remove,
  search,
  send,
  show,
  'sign-out': signOut,
};

export type IconName = keyof typeof icons;

/** Makes the icons above available as `<mat-icon svgIcon="name" />`. They are part of the application, nothing is loaded. */
export function registerIcons(): void {
  const registry = inject(MatIconRegistry);
  const sanitizer = inject(DomSanitizer);
  for (const [name, svg] of Object.entries(icons)) {
    registry.addSvgIconLiteral(name, sanitizer.bypassSecurityTrustHtml(svg));
  }
}
