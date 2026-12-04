import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { passwordChecks, passwordScore } from '../core/br';

const LABELS = ['', 'Fraca', 'Razoável', 'Forte', 'Muito forte'];

@Component({
  selector: 'app-password-meter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pw-meter" [attr.data-score]="score()">
      <div class="pw-meter__bars" aria-hidden="true">
        @for (i of [1, 2, 3, 4]; track i) {
          <span [class.on]="score() >= i"></span>
        }
      </div>
      @if (value()) {
        <span class="pw-meter__label" aria-live="polite">Força: {{ label() }}</span>
      }
      <ul class="pw-meter__checks">
        @for (c of checks(); track c.label) {
          <li [class.ok]="c.ok">{{ c.ok ? '✔' : '○' }} {{ c.label }}</li>
        }
      </ul>
    </div>
  `,
})
export class PasswordMeter {
  readonly value = input('');
  protected readonly checks = computed(() => passwordChecks(this.value()));
  protected readonly score = computed(() => passwordScore(this.value()));
  protected readonly label = computed(() => LABELS[this.score()]);
}
