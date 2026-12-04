import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { initials } from '../core/image';

@Component({
  selector: 'app-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (photo()) {
      <img class="avatar" [src]="photo()" [alt]="'Foto de ' + name()" [style.--size.px]="size()" />
    } @else {
      <span class="avatar avatar--initials" [style.--size.px]="size()" aria-hidden="true">{{
        letters()
      }}</span>
    }
  `,
})
export class Avatar {
  readonly name = input('');
  readonly photo = input<string | null>(null);
  readonly size = input(40);
  protected readonly letters = computed(() => initials(this.name()));
}
