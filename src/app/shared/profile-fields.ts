import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  input,
  signal,
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { todayIso } from '../core/task.service';
import { fileToAvatar } from '../core/image';
import { adultValidator, cpfValidator, errorMessage, phoneValidator } from '../core/validators';
import { Avatar } from './avatar';
import { MaskDirective } from './mask.directive';

export type ProfileGroup = FormGroup<{
  name: FormControl<string>;
  cpf: FormControl<string>;
  birthDate: FormControl<string>;
  phone: FormControl<string>;
  photo: FormControl<string | null>;
}>;

export function buildProfileGroup(fb: NonNullableFormBuilder, name = ''): ProfileGroup {
  return fb.group({
    name: [name, [Validators.required, Validators.minLength(3), Validators.maxLength(80)]],
    cpf: ['', [Validators.required, cpfValidator]],
    birthDate: ['', [Validators.required, adultValidator]],
    phone: ['', [Validators.required, phoneValidator]],
    photo: new FormControl<string | null>(null),
  });
}

/** Dados pessoais exigidos no cadastro: nome, CPF, nascimento (+18), celular e foto. */
@Component({
  selector: 'app-profile-fields',
  imports: [ReactiveFormsModule, Avatar, MaskDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset class="fieldset" [formGroup]="group()">
      <legend>Dados pessoais</legend>

      <div class="photo-picker">
        <app-avatar
          [name]="group().controls.name.value || '?'"
          [photo]="group().controls.photo.value"
          [size]="72"
        />
        <div>
          <label class="btn btn--ghost btn--sm">
            📷 {{ group().controls.photo.value ? 'Trocar foto' : 'Adicionar foto' }}
            <input type="file" accept="image/*" class="sr-only" (change)="pickPhoto($event)" />
          </label>
          @if (group().controls.photo.value) {
            <button
              type="button"
              class="btn btn--text btn--sm"
              (click)="group().controls.photo.setValue(null)"
            >
              Remover
            </button>
          }
          <small class="hint">JPG ou PNG, até 5 MB.</small>
          @if (photoError()) {
            <small class="field__error">{{ photoError() }}</small>
          }
        </div>
      </div>

      <label class="field">
        <span class="field__label">Nome completo</span>
        <input
          formControlName="name"
          autocomplete="name"
          placeholder="Maria da Silva"
          [attr.aria-invalid]="!!err(group().controls.name)"
        />
        <small class="field__error">{{ err(group().controls.name) }}</small>
      </label>

      <div class="grid-2">
        <label class="field">
          <span class="field__label">CPF</span>
          <input
            formControlName="cpf"
            appMask="cpf"
            maxlength="14"
            placeholder="000.000.000-00"
            autocomplete="off"
            [attr.aria-invalid]="!!err(group().controls.cpf)"
          />
          <small class="field__error">{{ err(group().controls.cpf) }}</small>
        </label>

        <label class="field">
          <span class="field__label">Data de nascimento</span>
          <input
            type="date"
            formControlName="birthDate"
            autocomplete="bday"
            [max]="maxBirth"
            [attr.aria-invalid]="!!err(group().controls.birthDate)"
          />
          <small class="field__error">{{ err(group().controls.birthDate) }}</small>
        </label>
      </div>

      <label class="field">
        <span class="field__label">Celular</span>
        <input
          type="tel"
          formControlName="phone"
          appMask="phone"
          maxlength="15"
          autocomplete="tel-national"
          placeholder="(11) 91234-5678"
          [attr.aria-invalid]="!!err(group().controls.phone)"
        />
        <small class="field__error">{{ err(group().controls.phone) }}</small>
      </label>
    </fieldset>
  `,
})
export class ProfileFields {
  readonly group = input.required<ProfileGroup>();
  protected readonly photoError = signal('');
  private readonly cdr = inject(ChangeDetectorRef);
  protected readonly err = errorMessage;
  protected readonly maxBirth = (() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 18);
    return todayIso(d);
  })();

  protected async pickPhoto(event: Event): Promise<void> {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    inputEl.value = '';
    if (!file) return;
    this.photoError.set('');
    try {
      this.group().controls.photo.setValue(await fileToAvatar(file));
      this.cdr.markForCheck();
    } catch (e) {
      this.photoError.set(e instanceof Error ? e.message : 'Falha ao carregar a imagem.');
    }
  }
}
