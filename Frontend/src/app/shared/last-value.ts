import { linkedSignal, Resource, Signal } from '@angular/core';

/** The value of a resource, or the one before while the next is loading, so that a list does not flicker between pages. */
export function lastValue<T>(resource: Resource<T | undefined>): Signal<T | undefined> {
  return linkedSignal<{ value: T | undefined; loading: boolean }, T | undefined>({
    source: () => ({
      value: resource.hasValue() ? resource.value() : undefined,
      loading: resource.isLoading(),
    }),
    computation: ({ value, loading }, previous) => value ?? (loading ? previous?.value : undefined),
  }).asReadonly();
}
