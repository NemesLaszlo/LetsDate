import { Component, computed, inject, input } from '@angular/core';
import { MatTabLink, MatTabNav, MatTabNavPanel } from '@angular/material/tabs';
import { ActivatedRoute, Router } from '@angular/router';

export interface Tab {
  id: string;
  label: string;
}

/**
 * Tabs whose choice is in the address (`?tab=photos`), so that a reload, a link and the back button keep it. The page reads
 * the same query parameter as an input and shows the content between the tags.
 */
@Component({
  selector: 'app-tab-bar',
  imports: [MatTabNav, MatTabLink, MatTabNavPanel],
  template: `
    <nav mat-tab-nav-bar mat-stretch-tabs="false" [tabPanel]="panel" [attr.aria-label]="label()">
      @for (tab of tabs(); track tab.id) {
        <button mat-tab-link type="button" [active]="tab.id === current()" (click)="choose(tab.id)">
          {{ tab.label }}
        </button>
      }
    </nav>
    <mat-tab-nav-panel #panel><ng-content /></mat-tab-nav-panel>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    // The first label begins where the heading above it begins.
    button {
      justify-content: start;
      min-width: 44px;
      padding: 0;
      margin-right: 1.5rem;
    }
    button:last-of-type {
      margin-right: 0;
    }
    mat-tab-nav-panel {
      display: block;
      padding-top: 1.25rem;
    }
  `,
})
export class TabBar {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly tabs = input.required<readonly Tab[]>();
  readonly selected = input<string>();
  readonly label = input.required<string>();
  /** An unknown name in the address means the first tab. */
  protected readonly current = computed(() => tabOrFirst(this.tabs(), this.selected()));

  protected choose(id: string): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: id === this.tabs()[0].id ? null : id, page: null },
      queryParamsHandling: 'merge',
      // The tabs stay where they are on the screen.
      scroll: 'manual',
    });
  }
}

export function tabOrFirst(tabs: readonly Tab[], selected: string | undefined): string {
  return tabs.some((tab) => tab.id === selected) ? (selected as string) : tabs[0].id;
}
