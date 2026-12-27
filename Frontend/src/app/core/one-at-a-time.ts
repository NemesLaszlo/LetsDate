import { EMPTY, finalize, Observable } from 'rxjs';

/** Lets only one request for the same item run. While it does, `run` ignores further clicks and does not even start. */
export class OneAtATime {
  private readonly running = new Set<string>();

  run<T>(id: string, start: () => Observable<T>): Observable<T> {
    if (this.running.has(id)) return EMPTY;
    this.running.add(id);
    return start().pipe(finalize(() => this.running.delete(id)));
  }
}
