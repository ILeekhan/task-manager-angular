import { Directive, inject, input } from '@angular/core';
import { NgControl } from '@angular/forms';
import { formatCpf, formatPhone } from '../core/br';

/** Máscara de digitação para CPF (000.000.000-00) e celular ((00) 00000-0000). */
@Directive({
  selector: 'input[appMask]',
  host: { '(input)': 'onInput($event)', inputmode: 'numeric' },
})
export class MaskDirective {
  readonly appMask = input.required<'cpf' | 'phone'>();
  private readonly control = inject(NgControl, { self: true });

  protected onInput(event: Event): void {
    const el = event.target as HTMLInputElement;
    const formatted = this.appMask() === 'cpf' ? formatCpf(el.value) : formatPhone(el.value);
    if (formatted !== el.value) {
      el.value = formatted;
      this.control.control?.setValue(formatted);
    }
  }
}
