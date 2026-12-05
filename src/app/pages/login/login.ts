import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthResult, AuthService } from '../../core/auth.service';
import { emailValidator, errorMessage } from '../../core/validators';
import { AuthShell } from '../../shared/auth-shell';
import { SocialButtons } from '../../shared/social-buttons';

/** Só aceita caminhos internos para evitar redirecionamento aberto. */
export function safeReturnUrl(url: string | undefined | null): string {
  return url && url.startsWith('/') && !url.startsWith('//') ? url : '/tarefas';
}

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, AuthShell, SocialButtons],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.html',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly voltar = input<string>();

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, emailValidator]],
    password: ['', Validators.required],
    remember: [true],
  });
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly showPassword = signal(false);
  protected readonly err = errorMessage;

  protected async submit(): Promise<void> {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    const { email, password, remember } = this.form.getRawValue();
    const result = await this.auth.login(email, password, remember);
    this.loading.set(false);
    this.handle(result);
  }

  private handle(r: AuthResult): void {
    const back = safeReturnUrl(this.voltar());
    if (r.status === 'ok') void this.router.navigateByUrl(back);
    else if (r.status === 'challenge')
      void this.router.navigate(['/verificar'], { queryParams: { voltar: back } });
    else if (r.status === 'error') this.error.set(r.message);
  }
}
