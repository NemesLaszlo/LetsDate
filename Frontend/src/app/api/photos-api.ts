import type { PhotoSize } from './generated';

export type { PhotoSize };

/** Where the files of the photos are. The server checks at each of them who may see it. */
export abstract class PhotosApi {
  /** The longest edge has 96 pixels as `Thumb`, 480 as `Card` and 1080 as `Full`. */
  abstract url(id: string, size: PhotoSize): string;
}
