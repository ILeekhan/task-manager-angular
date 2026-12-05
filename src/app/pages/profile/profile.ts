import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  FormControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, Channel } from '../../core/auth.service';
import { ageFrom, formatPhone, maskCpf } from '../../core/br';
import { fileToAvatar } from '../../core/image';
import { ToastService } from '../../core/toast.service';
import {
  errorMessage,
  matchValidator,
  phoneValidator,
  strongPasswordValidator,
} from '../../core/validators';
import { AppHeader } from '../../shared/app-header';
import { Avatar } from '../../shared/avatar';
import { MaskDirective } from '../../shared/mask.directive';
import { PasswordMeter } from '../../shared/password-meter';

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule, AppHeader, Avatar, MaskDirective, PasswordMeter],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './profile.html',
})
export class ProfilePage {
  protected readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);

  protected readonly user = this.auth.currentUser;
  protected readonly err = errorMessage;
  protected readonly maskCpf = maskCpf;
  protected readonly age = computed(() => ageFrom(this.user()?.birthDate ?? ''));
  protected readonly birth = computed(
    () => this.user()?.birthDate.split('-').reverse().join('/') ?? '',
  );
  protected readonly hasPassword = computed(() => (this.user(), this.auth.hasPassword()));

  protected readonly info = this.fb.group({
    name: [
      this.user()?.name ?? '',
      [Validators.required, Validators.minLength(3), Validators.maxLength(80)],
    ],
    phone: [formatPhone(this.user()?.phone ?? ''), [Validators.required, phoneValidator]],
    photo: new FormControl<string | null>(this.user()?.photo ?? null),
  });
  protected readonly security = this.fb.group({
    twoFactor: [this.user()?.twoFactor ?? true],
    channel: this.fb.control<Channel>(this.user()?.twoFactorChannel ?? 'email'),
  });
  protected readonly pw = this.fb.group(
    {
      current: [''],
      password: ['', [Validators.required, strongPasswordValidator]],
      confirm: ['', Validators.required],
    },
    { validators: matchValidator('password', 'confirm') },
  );
  protected readonly newPw = toSignal(this.pw.controls.password.valueChanges, { initialValue: '' });
  protected readonly deletePw = this.fb.control('');
  protected readonly confirmDelete = signal(false);
  protected readonly photoError = signal('');
  protected readonly busy = signal(false);

  protected async pickPhoto(event: Event): Promise<void> {
    const el = event.target as HTMLInputElement;
    const file = el.files?.[0];
    el.value = '';
    if (!file) return;
    this.photoError.set('');
    try {
      this.info.controls.photo.setValue(await fileToAvatar(file));
      this.info.markAsDirty();
      this.cdr.markForCheck();
    } catch (e) {
      this.photoError.set(e instanceof Error ? e.message : 'Falha ao carregar a imagem.');
    }
  }

  protected saveInfo(): void {
    if (this.info.invalid) {
      this.info.markAllAsTouched();
      return;
    }
    const r = this.auth.updateProfile(this.info.getRawValue());
    if (r.status === 'ok') {
      this.toast.success('Perfil atualizado!');
      this.info.markAsPristine();
    } else if (r.status === 'error') this.toast.error(r.message);
  }

  protected saveSecurity(): void {
    const { twoFactor, channel } = this.security.getRawValue();
    const r = this.auth.setTwoFactor(twoFactor, channel);
    if (r.status === 'ok') {
      this.toast.success(
        twoFactor ? 'Verificação em 2 etapas ativada.' : 'Verificação em 2 etapas desativada.',
      );
      this.security.markAsPristine();
    }
  }

  protected async changePassword(): Promise<void> {
    if (this.pw.invalid || (this.hasPassword() && !this.pw.controls.current.value)) {
      this.pw.markAllAsTouched();
      if (this.pw.hasError('mismatch')) this.toast.error('As senhas não coincidem.');
      return;
    }
    this.busy.set(true);
    const { current, password } = this.pw.getRawValue();
    const r = await this.auth.changePassword(current, password);
    this.busy.set(false);
    if (r.status === 'ok') {
      this.toast.success(this.hasPassword() ? 'Senha alterada!' : 'Senha criada!');
      this.pw.reset();
    } else if (r.status === 'error') this.toast.error(r.message);
  }

  protected async deleteAccount(): Promise<void> {
    this.busy.set(true);
    const r = await this.auth.deleteAccount(this.deletePw.value);
    this.busy.set(false);
    if (r.status === 'ok') {
      this.toast.info('Conta excluída. Seus dados foram apagados deste navegador.');
      void this.router.navigate(['/login']);
    } else if (r.status === 'error') this.toast.error(r.message);
  }
}
