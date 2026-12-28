import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { MessagesApi } from '../../api/messages-api';
import { Toasts } from '../toasts';

/** Leads to the conversation with a member. The server knows its id, and creates it when the two have not written yet. */
@Injectable({ providedIn: 'root' })
export class OpenConversation {
  private readonly api = inject(MessagesApi);
  private readonly router = inject(Router);
  private readonly toasts = inject(Toasts);

  async with(memberId: string): Promise<void> {
    try {
      const { id } = await firstValueFrom(this.api.open(memberId));
      await this.router.navigate(['/messages', id]);
    } catch (error) {
      this.toasts.failed(error);
    }
  }
}
