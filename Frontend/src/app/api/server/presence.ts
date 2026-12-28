import { Injectable } from '@angular/core';
import { NEVER, Observable } from 'rxjs';
import { MemberPresence, PresenceApi } from '../presence-api';

/** Only the connection of the chat tells who is there. Without it, the pages show no marks. */
@Injectable()
export class ServerPresenceApi extends PresenceApi {
  watch(): Observable<readonly MemberPresence[]> {
    return NEVER;
  }
}
