/** A part of a profile below the facts. */
export type Block<Answer, Photo> =
  | { kind: 'answer'; answer: Answer }
  /** More than one when there are no answers left to stand between them. */
  | { kind: 'photos'; photos: Photo[] };

/** Puts the answers and the photos after the main one in turns: answer, photo, answer, photo, and what is left of either. */
export function takeTurns<Answer, Photo>(
  answers: readonly Answer[],
  photos: readonly Photo[],
): Block<Answer, Photo>[] {
  const blocks = answers.flatMap((answer, index): Block<Answer, Photo>[] => [
    { kind: 'answer', answer },
    ...(index < photos.length && index < answers.length - 1
      ? [{ kind: 'photos' as const, photos: [photos[index]] }]
      : []),
  ]);
  const rest = photos.slice(Math.max(answers.length - 1, 0));
  return rest.length > 0 ? [...blocks, { kind: 'photos', photos: rest }] : blocks;
}
