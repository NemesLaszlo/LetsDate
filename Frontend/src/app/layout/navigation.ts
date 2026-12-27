import { IconName } from '../shared/icons';

export interface NavigationEntry {
  path: string;
  label: string;
  icon: IconName;
  activeIcon: IconName;
}

/**
 * The main navigation: at the top, on phones at the bottom, where there is room for these four. Everything else is in the
 * menu of the own picture. Moderation and administration list their pages by themselves (see section-layout.ts).
 */
export const mainNavigation: readonly NavigationEntry[] = [
  { path: '/discover', label: 'Discover', icon: 'discover', activeIcon: 'discover-fill' },
  { path: '/members', label: 'Members', icon: 'members', activeIcon: 'members-fill' },
  { path: '/likes', label: 'Likes', icon: 'like', activeIcon: 'like-fill' },
  { path: '/messages', label: 'Messages', icon: 'chat', activeIcon: 'chat-fill' },
];
