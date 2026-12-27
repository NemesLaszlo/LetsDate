import { Component, input } from '@angular/core';
import { Photo } from '../../api/members-api';

@Component({
  selector: 'app-photo-grid',
  template: `
    <ul role="list">
      @for (photo of photos(); track photo.id) {
        <li>
          <img [src]="photo.url" [alt]="'Photo ' + ($index + 1) + ' of ' + name()" loading="lazy" />
        </li>
      }
    </ul>
  `,
  styles: `
    ul {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(45%, 11rem), 1fr));
      gap: 0.75rem;
    }
    img {
      width: 100%;
      aspect-ratio: 1;
      border-radius: 10px;
    }
  `,
})
export class PhotoGrid {
  readonly photos = input.required<Photo[]>();
  readonly name = input.required<string>();
}
