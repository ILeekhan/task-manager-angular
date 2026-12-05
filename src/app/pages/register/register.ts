import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService, Channel } from '../../core/auth.service';
import {
  emailValidator,
  errorMessage,
  matchValidator,
  strongPasswordValidator,
} from '../../core/validators';
import { AuthShell } from '../../shared/auth-shell';
import { PasswordMeter } from '../../shared/password-meter';
import { buildProfileGroup, ProfileFields } from '../../shared/profile-fields';
import { SocialButtons } from '../../shared/social-buttons';

@Component({
  selector: 'app-register',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AuthShell,
    ProfileFields,
    PasswordMeter,
    SocialButtons,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './register.html',
})
export class RegisterPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly form = this.fb.group({
    profile: buildProfileGroup(this.fb),
    access: this.fb.group(
      {
        email: ['', [Validators.required, emailValidator, Validators.maxLength(120)]],
        password: ['', [Validators.required, strongPasswordValidator]],
        confirm: ['', Validators.required],
      },
      { validators: matchValidator('password', 'confirm') },
    ),
    twoFactor: [true],
    twoFactorChannel: this.fb.control<Channel>('email'),
    terms: [false, Validators.requiredTrue],
  });

  protected readonly password = toSignal(this.form.controls.access.controls.password.valueChanges, {
    initialValue: '',
  });
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly showPassword = signal(false);
  protected readonly err = errorMessage;

  protected async submit(): Promise<void> {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Revise os campos destacados.');
      queueMicrotask(() =>
        (document.querySelector('[aria-invalid="true"]') as HTMLElement | null)?.focus(),
      );
      return;
    }
    const v = this.form.getRawValue();
    this.loading.set(true);
    const r = await this.auth.register({
      ...v.profile,
      email: v.access.email,
      password: v.access.password,
      twoFactor: v.twoFactor,
      twoFactorChannel: v.twoFactorChannel,
    });
    this.loading.set(false);
    if (r.status === 'challenge') void this.router.navigate(['/verificar']);
    else if (r.status === 'error') this.error.set(r.message);
  }
}
