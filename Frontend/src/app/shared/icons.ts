import { EnvironmentProviders, inject, provideEnvironmentInitializer } from '@angular/core';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import back from '@material-symbols/svg-400/outlined/arrow_back.svg';
import chatFill from '@material-symbols/svg-400/outlined/chat-fill.svg';
import chat from '@material-symbols/svg-400/outlined/chat.svg';
import previous from '@material-symbols/svg-400/outlined/chevron_left.svg';
import next from '@material-symbols/svg-400/outlined/chevron_right.svg';
import offline from '@material-symbols/svg-400/outlined/cloud_off.svg';
import remove from '@material-symbols/svg-400/outlined/delete.svg';
import open from '@material-symbols/svg-400/outlined/keyboard_arrow_down.svg';
import moderation from '@material-symbols/svg-400/outlined/shield.svg';
import error from '@material-symbols/svg-400/outlined/error.svg';
import likeFill from '@material-symbols/svg-400/outlined/favorite-fill.svg';
import like from '@material-symbols/svg-400/outlined/favorite.svg';
import membersFill from '@material-symbols/svg-400/outlined/group-fill.svg';
import members from '@material-symbols/svg-400/outlined/group.svg';
import account from '@material-symbols/svg-400/outlined/manage_accounts.svg';
import signOut from '@material-symbols/svg-400/outlined/logout.svg';
import person from '@material-symbols/svg-400/outlined/person.svg';
import refresh from '@material-symbols/svg-400/outlined/refresh.svg';
import search from '@material-symbols/svg-400/outlined/search.svg';
import admin from '@material-symbols/svg-400/outlined/settings.svg';
import discoverFill from '@material-symbols/svg-400/outlined/style-fill.svg';
import discover from '@material-symbols/svg-400/outlined/style.svg';
import show from '@material-symbols/svg-400/outlined/visibility.svg';
import hide from '@material-symbols/svg-400/outlined/visibility_off.svg';

const common = {
  account,
  admin,
  back,
  chat,
  'chat-fill': chatFill,
  discover,
  'discover-fill': discoverFill,
  error,
  hide,
  like,
  'like-fill': likeFill,
  members,
  'members-fill': membersFill,
  moderation,
  next,
  offline,
  open,
  person,
  previous,
  refresh,
  remove,
  search,
  show,
  'sign-out': signOut,
};

export type IconName = keyof typeof common;

/**
 * Makes icons available as `<mat-icon svgIcon="name" />`. They are part of the application, nothing is loaded. The ones above
 * are for the frame and the shared parts; what only one feature uses is in the providers of its routes (`provideIcons`).
 */
export function registerIcons(icons: Record<string, string> = common): void {
  const registry = inject(MatIconRegistry);
  const sanitizer = inject(DomSanitizer);
  for (const [name, svg] of Object.entries(icons)) {
    registry.addSvgIconLiteral(name, sanitizer.bypassSecurityTrustHtml(svg));
  }
}

/** For the `providers` of a feature in its routes.ts: `provideIcons({ copy, send })`. */
export function provideIcons(icons: Record<string, string>): EnvironmentProviders {
  return provideEnvironmentInitializer(() => registerIcons(icons));
}
