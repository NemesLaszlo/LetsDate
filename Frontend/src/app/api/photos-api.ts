/** The longest edge in pixels: 96, 480 and 1080. */
export type PhotoSize = 'thumb' | 'card' | 'full';

/** Where the files of the photos are. The server checks at each of them who may see it. */
export abstract class PhotosApi {
  abstract url(id: string, size: PhotoSize): string;
}
