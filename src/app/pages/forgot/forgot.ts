import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import {
  emailValidator,
  errorMessage,
  matchValidator,
  strongPasswordValidator,
} from '../../core/validators';
import { AuthShell } from '../../shared/auth-shell';
import { PasswordMeter } from '../../shared/password-meter';

@Component({
  selector: 'app-forgot',
  imports: [ReactiveFormsModule, RouterLink, AuthShell, PasswordMeter],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './forgot.html',
})
export class ForgotPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(NonNullableFormBuilder);

  /** Etapa 2 (nova senha) liberada somente após confirmar o código. */
  protected readonly canReset = computed(() => {
    const c = this.auth.challenge();
    return c?.purpose === 'reset' && !!c.verified;
  });

  protected readonly emailForm = this.fb.group({
    email: ['', [Validators.required, emailValidator]],
  });
  protected readonly email = this.emailForm.controls.email;
  protected readonly pwForm = this.fb.group(
    {
      password: ['', [Validators.required, strongPasswordValidator]],
      confirm: ['', Validators.required],
    },
    { validators: matchValidator('password', 'confirm') },
  );
  protected readonly password = toSignal(this.pwForm.controls.password.valueChanges, {
    initialValue: '',
  });
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly err = errorMessage;

  protected async send(): Promise<void> {
    if (this.email.invalid) {
      this.email.markAsTouched();
      return;
    }
    this.loading.set(true);
    const r = await this.auth.requestPasswordReset(this.email.value);
    this.loading.set(false);
    if (this.auth.challenge()) void this.router.navigate(['/verificar']);
    else if (r.status === 'challenge') {
      this.toast.info('Se o e-mail estiver cadastrado, você receberá um código.');
    }
  }

  protected async save(): Promise<void> {
    this.error.set('');
    if (this.pwForm.invalid) {
      this.pwForm.markAllAsTouched();
      if (this.pwForm.hasError('mismatch')) this.error.set('As senhas não coincidem.');
      return;
    }
    this.loading.set(true);
    const r = await this.auth.resetPassword(this.pwForm.controls.password.value);
    this.loading.set(false);
    if (r.status === 'ok') {
      this.toast.success('Senha redefinida! Entre com a nova senha.');
      void this.router.navigate(['/login']);
    } else if (r.status === 'error') this.error.set(r.message);
  }
}
